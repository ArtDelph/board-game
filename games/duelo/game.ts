import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { CARTAS, DESCOBERTAS, FORMATOS, MARAVILHAS, carta, descoberta, maravilha, type Cor, type Guilda, type Rec } from './cartas';
import { meta } from './meta';

export const CAPITAL = 9;
export const MAX_MARAVILHAS = 7;
/** Quem escolhe cada maravilha no sorteio. */
export const ORDEM_SORTEIO = ['0', '1', '1', '0', '1', '0', '0', '1'];

export interface Lugar { id: string | null; fila: number; col: number; aberta: boolean; tirada: boolean }
export interface Cidade { moedas: number; cartas: string[]; maravilhas: { id: string; feita: boolean }[]; fichas: string[] }
export type Pendente = { tipo: 'ficha' | 'biblioteca' | 'destruir' | 'reviver'; opcoes: string[] };
export interface DueloState {
  fase: 'sorteio' | 'jogo' | 'inicio';
  era: 1 | 2 | 3;
  mesa: Lugar[];
  oferta: string[];
  reserva: string[];
  cidades: Record<string, Cidade>;
  /** Descobertas à vista no tabuleiro e as que ficaram na caixa. */
  fichas: string[];
  fora: string[];
  descarte: string[];
  /** Positivo: o peão avança sobre a cidade do jogador '1'. */
  militar: number;
  /** Multas militares já cobradas (posições +3, +6, -3, -6). */
  multas: number[];
  pendentes: Pendente[];
  /** Ganhou jogada extra nesta vez. */
  denovo: boolean;
  ultima: { p: string; texto: string } | null;
  fim: { vencedor: string | null; motivo: 'militar' | 'ciencia' | 'pontos'; pontos?: Record<string, Placar> } | null;
}
export const rival = (p: string) => (p === '0' ? '1' : '0');

export const livre = (mesa: Lugar[], i: number) => {
  const x = mesa[i];
  return !x.tirada && !mesa.some((y) => !y.tirada && y.fila === x.fila + 1 && Math.abs(y.col - x.col) === 1);
};
export const conta = (j: Cidade, cor: Cor) => j.cartas.filter((id) => carta[id].cor === cor).length;
export const feitas = (j: Cidade) => j.maravilhas.filter((m) => m.feita).length;
export const tem = (j: Cidade, ficha: string) => j.fichas.includes(ficha);

/** Unidades fixas de cada recurso (todas as cartas). */
export function producao(j: Cidade): Record<Rec, number> {
  const r: Record<Rec, number> = { M: 0, P: 0, B: 0, S: 0, T: 0 };
  for (const id of j.cartas) for (const u of carta[id].prod ?? '') r[u as Rec]++;
  return r;
}
/** Preço de compra de uma unidade: só as cartas marrons e cinzas do rival encarecem. */
export function preco(G: DueloState, p: string, r: Rec) {
  if (G.cidades[p].cartas.some((id) => carta[id].barato?.includes(r))) return 1;
  return 2 + producao(G.cidades[rival(p)])[r];
}
/** Moedas gastas comprando o que falta para `custo`, com `desconto` unidades perdoadas. */
export function comercio(G: DueloState, p: string, custo: string, desconto = 0): number {
  const j = G.cidades[p], tenho = producao(j);
  const falta: Rec[] = [];
  for (const u of custo as Iterable<Rec>) { if (tenho[u] > 0) tenho[u]--; else falta.push(u); }
  const fontes = [
    ...j.cartas.flatMap((id) => carta[id].escolha ?? []),
    ...j.maravilhas.flatMap((m) => (m.feita && maravilha[m.id].escolha) || []),
    ...Array<string>(desconto).fill('MPBST'),
  ];
  const menor = (i: number, resto: Rec[]): number => {
    if (i === fontes.length || !resto.length) return resto.reduce((s, r) => s + preco(G, p, r), 0);
    let m = menor(i + 1, resto);
    for (const u of new Set(resto)) {
      if (!fontes[i].includes(u)) continue;
      const k = resto.indexOf(u);
      m = Math.min(m, menor(i + 1, [...resto.slice(0, k), ...resto.slice(k + 1)]));
    }
    return m;
  };
  return menor(0, falta);
}
export interface Custo { total: number; troca: number; elo: boolean }
export function custoCarta(G: DueloState, p: string, id: string): Custo {
  const c = carta[id], j = G.cidades[p];
  if (c.elo && j.cartas.includes(c.elo)) return { total: 0, troca: 0, elo: true };
  const troca = comercio(G, p, c.custo, c.cor === 'azul' && tem(j, 'alvenaria') ? 2 : 0);
  return { total: c.moedas + troca, troca, elo: false };
}
export function custoMaravilha(G: DueloState, p: string, id: string): Custo {
  const troca = comercio(G, p, maravilha[id].custo, tem(G.cidades[p], 'arquitetura') ? 2 : 0);
  return { total: troca, troca, elo: false };
}
export const valorDescarte = (j: Cidade) => 2 + conta(j, 'amarela');

export function simbolos(j: Cidade): number[] {
  return [...j.cartas.map((id) => carta[id].simb), ...j.fichas.map((f) => descoberta[f].simb)].filter((x): x is number => !!x);
}

const daGuilda = (j: Cidade, g: Guilda) => g === 'brutos' ? conta(j, 'marrom') + conta(j, 'cinza') : g === 'maravilhas' ? feitas(j) : g === 'moedas' ? Math.floor(j.moedas / 3) : conta(j, g);
const maiorGuilda = (G: DueloState, g: Guilda) => Math.max(daGuilda(G.cidades['0'], g), daGuilda(G.cidades['1'], g));

export interface Placar { militar: number; azul: number; verde: number; amarela: number; roxa: number; maravilhas: number; fichas: number; moedas: number; total: number }
export function placar(G: DueloState, p: string): Placar {
  const j = G.cidades[p];
  const lado = p === '0' ? G.militar : -G.militar;
  const militar = lado <= 0 ? 0 : lado <= 2 ? 2 : lado <= 5 ? 5 : 10;
  const por = (cor: Cor) => j.cartas.reduce((s, id) => s + (carta[id].cor === cor ? carta[id].pts ?? 0 : 0), 0);
  const roxa = j.cartas.reduce((s, id) => {
    const g = carta[id].guilda;
    return s + (g ? maiorGuilda(G, g) * (g === 'maravilhas' ? 2 : 1) : 0);
  }, 0);
  const mar = j.maravilhas.reduce((s, m) => s + (m.feita ? maravilha[m.id].pts ?? 0 : 0), 0);
  const fichas = j.fichas.reduce((s, f) => s + (descoberta[f].pts ?? 0), 0) + (tem(j, 'matematica') ? 3 * j.fichas.length : 0);
  const r = { militar, azul: por('azul'), verde: por('verde'), amarela: por('amarela'), roxa, maravilhas: mar, fichas, moedas: Math.floor(j.moedas / 3) };
  return { ...r, total: Object.values(r).reduce((a, b) => a + b, 0) };
}

type Embaralhar = <T>(a: T[]) => T[];

function montarEra(G: DueloState, era: 1 | 2 | 3, embaralhar: Embaralhar) {
  G.era = era;
  let baralho = embaralhar(CARTAS.filter((c) => c.era === era && c.cor !== 'roxa').map((c) => c.id)).slice(3);
  if (era === 3) baralho = embaralhar([...baralho, ...embaralhar(CARTAS.filter((c) => c.cor === 'roxa').map((c) => c.id)).slice(0, 3)]);
  let i = 0;
  G.mesa = FORMATOS[era].flatMap((cols, fila) => cols.map((col) => ({ id: baralho[i++], fila, col, aberta: fila % 2 === 0, tirada: false })));
  abrir(G);
}
const abrir = (G: DueloState) => G.mesa.forEach((x, i) => { if (!x.tirada && livre(G.mesa, i)) x.aberta = true; });

function moedas(j: Cidade, n: number) { j.moedas = Math.max(0, j.moedas + n); }

function marchar(G: DueloState, p: string, escudos: number) {
  const dir = p === '0' ? 1 : -1;
  for (let k = 0; k < escudos && !G.fim; k++) {
    G.militar = Math.max(-CAPITAL, Math.min(CAPITAL, G.militar + dir));
    const a = Math.abs(G.militar), sinal = Math.sign(G.militar);
    const marca = a >= 6 ? 6 * sinal : a >= 3 ? 3 * sinal : 0;
    if (marca && !G.multas.includes(marca)) {
      G.multas.push(marca);
      moedas(G.cidades[sinal > 0 ? '1' : '0'], a >= 6 ? -5 : -2);
    }
    if (a >= CAPITAL) G.fim = { vencedor: sinal > 0 ? '0' : '1', motivo: 'militar' };
  }
}

/** Confere a ciência depois de ganhar o símbolo `s`. */
function ciencia(G: DueloState, p: string, s: number) {
  const meus = simbolos(G.cidades[p]);
  if (new Set(meus).size >= 6) { G.fim = { vencedor: p, motivo: 'ciencia' }; return; }
  if (meus.filter((x) => x === s).length === 2 && G.fichas.length) G.pendentes.push({ tipo: 'ficha', opcoes: [] });
}

function ganharFicha(G: DueloState, p: string, id: string) {
  const d = descoberta[id], j = G.cidades[p];
  j.fichas.push(id);
  if (d.ganha) moedas(j, d.ganha);
  if (d.simb) ciencia(G, p, d.simb);
}

/** Aplica a carta já paga. */
function construir(G: DueloState, p: string, id: string) {
  const c = carta[id], j = G.cidades[p];
  j.cartas.push(id);
  if (c.ganha) moedas(j, c.ganha);
  if (c.por) moedas(j, c.por.n * (c.por.o === 'maravilha' ? feitas(j) : conta(j, c.por.o)));
  if (c.guilda && c.guilda !== 'maravilhas' && c.guilda !== 'moedas') moedas(j, maiorGuilda(G, c.guilda));
  if (c.esc) marchar(G, p, c.esc + (tem(j, 'estrategia') ? 1 : 0));
  if (c.simb && !G.fim) ciencia(G, p, c.simb);
}

function erguer(G: DueloState, p: string, id: string, embaralhar: Embaralhar) {
  const m = maravilha[id], j = G.cidades[p], r = G.cidades[rival(p)];
  j.maravilhas.find((x) => x.id === id)!.feita = true;
  if (m.ganha) moedas(j, m.ganha);
  if (m.perdaRival) moedas(r, -m.perdaRival);
  if (m.denovo || tem(j, 'teologia')) G.denovo = true;
  if (m.esc) marchar(G, p, m.esc);
  if (m.destroi) {
    const opcoes = r.cartas.filter((x) => carta[x].cor === m.destroi);
    if (opcoes.length) G.pendentes.push({ tipo: 'destruir', opcoes });
  }
  if (m.reviver && G.descarte.length) G.pendentes.push({ tipo: 'reviver', opcoes: [] });
  if (m.biblioteca && G.fora.length) G.pendentes.push({ tipo: 'biblioteca', opcoes: embaralhar([...G.fora]).slice(0, 3) });
  // Só 7 maravilhas na partida: a última sai.
  if (feitas(G.cidades['0']) + feitas(G.cidades['1']) >= MAX_MARAVILHAS) for (const x of Object.values(G.cidades)) x.maravilhas = x.maravilhas.filter((y) => y.feita);
}

export function opcoesPendentes(G: DueloState): string[] {
  const x = G.pendentes[0];
  if (!x) return [];
  return x.tipo === 'ficha' ? G.fichas : x.tipo === 'reviver' ? G.descarte : x.opcoes;
}

interface Turno { events: { endTurn: (a?: { next: string }) => void }; random: { Shuffle: Embaralhar } }

/** Fim da jogada (depois das escolhas): mesma pessoa, a outra, nova era ou contagem. */
function fechar(G: DueloState, p: string, { events, random }: Turno) {
  if (G.fim) return;
  while (G.pendentes.length && !opcoesPendentes(G).length) G.pendentes.shift();
  if (G.pendentes.length) return;
  abrir(G);
  if (G.mesa.every((x) => x.tirada)) {
    G.denovo = false;
    if (G.era === 3) {
      const pts = { '0': placar(G, '0'), '1': placar(G, '1') };
      const nota = (q: '0' | '1') => pts[q].total * 1000 + pts[q].azul;
      const vencedor = nota('0') === nota('1') ? null : nota('0') > nota('1') ? '0' : '1';
      G.fim = { vencedor, motivo: 'pontos', pontos: pts };
      return;
    }
    // Quem está mais fraco no confronto escolhe; no meio, quem jogou por último.
    const escolhe = G.militar > 0 ? '1' : G.militar < 0 ? '0' : p;
    montarEra(G, (G.era + 1) as 2 | 3, random.Shuffle);
    G.fase = 'inicio';
    if (escolhe !== p) events.endTurn({ next: escolhe });
    return;
  }
  const repete = G.denovo;
  G.denovo = false;
  if (!repete) events.endTurn({ next: rival(p) });
}

export type Acao = 'construir' | 'descartar' | 'maravilha';

export const DueloGame: Game<DueloState> = {
  name: meta.id,
  minPlayers: 2,
  maxPlayers: 2,
  disableUndo: true,
  setup: ({ random }) => {
    const todas = random.Shuffle(MARAVILHAS.map((m) => m.id));
    const fichas = random.Shuffle(DESCOBERTAS.map((d) => d.id));
    const cidade = (): Cidade => ({ moedas: 7, cartas: [], maravilhas: [], fichas: [] });
    return {
      fase: 'sorteio', era: 1, mesa: [], oferta: todas.slice(0, 4), reserva: todas.slice(4, 8), cidades: { '0': cidade(), '1': cidade() },
      fichas: fichas.slice(0, 5), fora: fichas.slice(5), descarte: [], militar: 0, multas: [], pendentes: [], denovo: false, ultima: null, fim: null,
    };
  },
  turn: { order: { first: () => 0, next: ({ ctx }) => (ctx.playOrderPos + 1) % 2 } },
  moves: {
    escolherMaravilha: {
      client: false,
      move: ({ G, ctx, events, random }, id: unknown) => {
        if (G.fase !== 'sorteio' || typeof id !== 'string' || !G.oferta.includes(id)) return INVALID_MOVE;
        const pegar = (q: string, m: string) => { G.cidades[q].maravilhas.push({ id: m, feita: false }); G.oferta = G.oferta.filter((x) => x !== m); };
        const total = () => G.cidades['0'].maravilhas.length + G.cidades['1'].maravilhas.length;
        pegar(ctx.currentPlayer, id);
        if (G.oferta.length === 1) pegar(ORDEM_SORTEIO[total()], G.oferta[0]);
        if (!G.oferta.length && G.reserva.length) { G.oferta = G.reserva; G.reserva = []; }
        if (!G.oferta.length) {
          G.fase = 'jogo';
          montarEra(G, 1, random.Shuffle);
        }
        const prox = G.fase === 'jogo' ? '0' : ORDEM_SORTEIO[total()];
        if (prox !== ctx.currentPlayer) events.endTurn({ next: prox });
      },
    },
    comecar: {
      client: false,
      move: ({ G, ctx, events }, quem: unknown) => {
        if (G.fase !== 'inicio' || (quem !== '0' && quem !== '1')) return INVALID_MOVE;
        G.fase = 'jogo';
        if (quem !== ctx.currentPlayer) events.endTurn({ next: quem });
      },
    },
    jogar: {
      client: false,
      move: ({ G, ctx, events, random }, i: unknown, acao: unknown, qual?: unknown) => {
        if (G.fase !== 'jogo' || G.pendentes.length || !Number.isInteger(i)) return INVALID_MOVE;
        const lugar = G.mesa[i as number];
        if (!lugar || !livre(G.mesa, i as number)) return INVALID_MOVE;
        const p = ctx.currentPlayer, j = G.cidades[p], id = lugar.id!;
        let custo: Custo | null = null, texto: string;
        if (acao === 'descartar') {
          texto = `descartou ${carta[id].nome}`;
        } else if (acao === 'construir') {
          custo = custoCarta(G, p, id);
          texto = `construiu ${carta[id].nome}`;
        } else if (acao === 'maravilha' && j.maravilhas.some((m) => m.id === qual && !m.feita)) {
          custo = custoMaravilha(G, p, qual as string);
          texto = `ergueu ${maravilha[qual as string].nome}`;
        } else return INVALID_MOVE;
        if (custo && custo.total > j.moedas) return INVALID_MOVE;

        lugar.tirada = true;
        if (custo) {
          moedas(j, -custo.total);
          if (custo.troca && tem(G.cidades[rival(p)], 'economia')) moedas(G.cidades[rival(p)], custo.troca);
          if (custo.elo && tem(j, 'urbanismo')) moedas(j, 4);
        }
        G.ultima = { p, texto };
        if (acao === 'descartar') { moedas(j, valorDescarte(j)); G.descarte.push(id); }
        else if (acao === 'construir') construir(G, p, id);
        else erguer(G, p, qual as string, random.Shuffle);
        fechar(G, p, { events, random });
      },
    },
    escolher: {
      client: false,
      move: ({ G, ctx, events, random }, id: unknown) => {
        const x = G.pendentes[0];
        if (!x || typeof id !== 'string' || !opcoesPendentes(G).includes(id)) return INVALID_MOVE;
        const p = ctx.currentPlayer;
        G.pendentes.shift();
        if (x.tipo === 'ficha') { G.fichas = G.fichas.filter((f) => f !== id); ganharFicha(G, p, id); }
        else if (x.tipo === 'biblioteca') { G.fora = G.fora.filter((f) => f !== id); ganharFicha(G, p, id); }
        else if (x.tipo === 'destruir') {
          const r = G.cidades[rival(p)];
          r.cartas = r.cartas.filter((c) => c !== id);
          G.descarte.push(id);
        } else { G.descarte = G.descarte.filter((c) => c !== id); construir(G, p, id); }
        fechar(G, p, { events, random });
      },
    },
  },
  endIf: ({ G }) => {
    if (!G.fim) return;
    const v = G.fim.vencedor;
    return v === null ? { draw: true } : { winner: v, vencedores: [v] };
  },
  // Cartas viradas para baixo não vão para o navegador; a biblioteca só é vista por quem escolhe.
  playerView: ({ G, ctx, playerID }) => ({
    ...G,
    mesa: G.mesa.map((x) => (x.aberta || x.tirada ? x : { ...x, id: null })),
    reserva: G.reserva.map(() => '?'),
    fora: G.fora.map(() => '?'),
    pendentes: G.pendentes.map((x) => (x.tipo === 'biblioteca' && playerID !== ctx.currentPlayer ? { ...x, opcoes: [] } : x)),
  }),
};
