import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { ANIMAIS, ESPIRITOS, type Carta, type Contagem, type Hex, type Req } from './cartas';

export type Cor = 'azul' | 'cinza' | 'marrom' | 'verde' | 'amarelo' | 'vermelho';
export type Lado = 'A' | 'B';
export interface Celula { pilha: Cor[]; cubo: string | null }
export interface Ativa { id: string; postos: number }
export interface Jogador {
  tab: Celula[];
  cartas: Ativa[];
  feitas: Ativa[];
  /** Opções de espírito ainda não escolhidas. */
  opcoes: string[];
  espirito: string | null;
  espiritoPosto: boolean;
}
interface Foto { jogador: Jogador; central: Cor[][]; fileira: string[]; mao: Cor[]; pegouPecas: boolean; pegouCarta: boolean }
export interface HarmoniesState {
  lado: Lado;
  saco: Cor[];
  baralho: string[];
  central: Cor[][];
  fileira: string[];
  mao: Cor[];
  pegouPecas: boolean;
  pegouCarta: boolean;
  /** Solo: carta da fileira a descartar no fim do turno. */
  descarte: string | null;
  jogadores: Record<string, Jogador>;
  /** Ações do turno atual, para desfazer. */
  antes: Foto[];
  ultima: boolean;
  log: string[];
  fim: null | { pontos: Record<string, Pontos>; vencedores: string[] };
}

export const PECAS: Record<Cor, number> = { azul: 23, cinza: 23, marrom: 21, verde: 19, amarelo: 19, vermelho: 15 };
export const NOMES: Record<Cor, string> = { azul: 'água', cinza: 'pedra', marrom: 'tronco', verde: 'folha', amarelo: 'campo', vermelho: 'telhado' };
export const MAX_CARTAS = 4;
const COLUNAS: Record<Lado, number[]> = { A: [5, 4, 5, 4, 5], B: [4, 3, 4, 3, 4, 3, 4] };

export interface Casa { col: number; lin: number; q: number; r: number }
/** Hexágonos de topo plano em colunas; as colunas ímpares ficam meio hexágono abaixo. */
export const CASAS: Record<Lado, Casa[]> = Object.fromEntries((['A', 'B'] as const).map((l) => [l,
  COLUNAS[l].flatMap((n, col) => Array.from({ length: n }, (_, lin) => ({ col, lin, q: col, r: lin - (col - (col & 1)) / 2 })))])) as Record<Lado, Casa[]>;

const DIRS: Hex[] = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const indice = (lado: Lado, q: number, r: number) => CASAS[lado].findIndex((c) => c.q === q && c.r === r);
export const vizinhos = (lado: Lado, i: number) =>
  DIRS.map(([q, r]) => indice(lado, CASAS[lado][i].q + q, CASAS[lado][i].r + r)).filter((x) => x >= 0);

const topo = (c: Celula) => c.pilha[c.pilha.length - 1];

export function cabe(cel: Celula, cor: Cor): boolean {
  const { pilha, cubo } = cel;
  if (cubo) return false;
  if (!pilha.length) return true;
  if (cor === 'cinza') return pilha.length < 3 && pilha.every((x) => x === 'cinza');
  if (cor === 'marrom') return pilha.length === 1 && pilha[0] === 'marrom';
  if (cor === 'verde') return pilha.length < 3 && pilha.every((x) => x === 'marrom');
  if (cor === 'vermelho') return pilha.length === 1 && ['marrom', 'cinza', 'vermelho'].includes(pilha[0]);
  return false;
}

export function atende(cel: Celula, req: Req): boolean {
  const t = topo(cel), h = cel.pilha.length;
  if (req === 'a') return t === 'azul';
  if (req === 'c') return t === 'amarelo';
  if (req === 'p') return t === 'vermelho' && h === 2;
  if (h !== Number(req[1])) return false;
  return req[0] === 't' ? t === 'verde' : cel.pilha.every((x) => x === 'cinza');
}

/** Casas onde o animal da carta pode entrar agora, em qualquer das 6 rotações. */
export function alvos(lado: Lado, tab: Celula[], carta: Carta): number[] {
  return CASAS[lado].flatMap((casa, i) => {
    if (tab[i].cubo || !atende(tab[i], carta.padrao[0].req)) return [];
    for (let rot = 0; rot < 6; rot++) {
      const ok = carta.padrao.every(({ h, req }) => {
        let [q, r] = h;
        for (let k = 0; k < rot; k++) [q, r] = [-r, q + r];
        const j = indice(lado, casa.q + q, casa.r + r);
        return j >= 0 && atende(tab[j], req);
      });
      if (ok) return [i];
    }
    return [];
  });
}

export const cartaDe = (id: string): Carta => ANIMAIS.find((c) => c.id === id) ?? ESPIRITOS.find((c) => c.id === id)!;

/** Grupos de casas vizinhas que passam no filtro. */
function grupos(lado: Lado, ok: (i: number) => boolean): number[][] {
  const visto = new Set<number>(), saida: number[][] = [];
  CASAS[lado].forEach((_, i) => {
    if (visto.has(i) || !ok(i)) return;
    visto.add(i);
    const g = [i];
    for (let k = 0; k < g.length; k++) for (const v of vizinhos(lado, g[k])) if (!visto.has(v) && ok(v)) { visto.add(v); g.push(v); }
    saida.push(g);
  });
  return saida;
}

/** Peças no maior "caminho mais curto" entre duas pontas do mesmo rio. */
function rio(lado: Lado, g: number[]): number {
  const dentro = new Set(g);
  return Math.max(...g.map((de) => {
    const dist = new Map([[de, 1]]), fila = [de];
    for (let k = 0; k < fila.length; k++) for (const v of vizinhos(lado, fila[k]))
      if (dentro.has(v) && !dist.has(v)) { dist.set(v, dist.get(fila[k])! + 1); fila.push(v); }
    return Math.max(...dist.values());
  }));
}
export const pontosRio = (n: number) => (n > 6 ? 15 + 4 * (n - 6) : [0, 0, 2, 5, 8, 11, 15][n]);
const ALTURA = [0, 1, 3, 7];

export interface Pontos { arvores: number; montanhas: number; campos: number; predios: number; agua: number; animais: number; espirito: number; cubos: number; total: number }

export function pontuar(lado: Lado, j: Jogador): Pontos {
  const { tab } = j;
  const c: Contagem = { arvores: [], montanhas: [], predios: 0, prediosValidos: 0, agua: 0, campos: [], grupos: [] };
  let montanhas = 0;
  tab.forEach((cel, i) => {
    const t = topo(cel), h = cel.pilha.length;
    if (t === 'verde') c.arvores.push(h);
    if (t === 'azul') c.agua++;
    if (t === 'cinza') {
      c.montanhas.push(h);
      if (vizinhos(lado, i).some((v) => topo(tab[v]) === 'cinza')) montanhas += ALTURA[h];
    }
    if (t === 'vermelho' && h === 2) {
      c.predios++;
      if (new Set(vizinhos(lado, i).map((v) => topo(tab[v])).filter(Boolean)).size >= 3) c.prediosValidos++;
    }
  });
  c.campos = grupos(lado, (i) => topo(tab[i]) === 'amarelo').map((g) => g.length);
  c.grupos = grupos(lado, (i) => tab[i].pilha.length > 0).map((g) => g.length);
  const arvores = c.arvores.reduce((s, h) => s + ALTURA[h], 0);
  const campos = 5 * c.campos.filter((n) => n >= 2).length;
  const predios = 5 * c.prediosValidos;
  const agua = lado === 'A'
    ? pontosRio(Math.max(0, ...grupos(lado, (i) => topo(tab[i]) === 'azul').map((g) => rio(lado, g))))
    : 5 * grupos(lado, (i) => topo(tab[i]) !== 'azul').length;
  const animais = [...j.cartas, ...j.feitas].reduce((s, a) => s + (a.postos ? cartaDe(a.id).pontos[a.postos - 1] : 0), 0);
  const espirito = j.espirito && j.espiritoPosto ? ESPIRITOS.find((e) => e.id === j.espirito)!.vale(c) : 0;
  const cubos = tab.filter((x) => x.cubo).length;
  return { arvores, montanhas, campos, predios, agua, animais, espirito, cubos, total: arvores + montanhas + campos + predios + agua + animais + espirito };
}

/** Cartas que contam no limite de 4 (o espírito conta até receber o cubo). */
export const emUso = (j: Jogador) => j.cartas.length + (j.espirito && !j.espiritoPosto ? 1 : 0);

const anotar = (G: HarmoniesState, t: string) => { G.log.push(t); if (G.log.length > 30) G.log.shift(); };
const tirar = (saco: Cor[]) => saco.splice(-3, 3);
const copiar = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const fotografar = (G: HarmoniesState, p: string) => {
  G.antes.push(copiar({ jogador: G.jogadores[p], central: G.central, fileira: G.fileira, mao: G.mao, pegouPecas: G.pegouPecas, pegouCarta: G.pegouCarta }));
};
/** Precisa escolher o espírito antes de qualquer outra coisa. */
const travado = (G: HarmoniesState, p: string) => !!G.fim || G.jogadores[p].opcoes.length > 0;

export const HarmoniesGame: Game<HarmoniesState, Record<string, unknown>, { lado?: Lado; espiritos?: boolean }> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, opc) => {
    const saco = random.Shuffle((Object.keys(PECAS) as Cor[]).flatMap((c) => Array<Cor>(PECAS[c]).fill(c)));
    const baralho = random.Shuffle(ANIMAIS.map((c) => c.id));
    const solo = ctx.numPlayers === 1;
    const espiritos = opc?.espiritos ? random.Shuffle(ESPIRITOS.map((e) => e.id)) : [];
    const lado: Lado = opc?.lado === 'B' ? 'B' : 'A';
    const central = Array.from({ length: solo ? 3 : 5 }, () => tirar(saco));
    const fileira = baralho.splice(0, solo ? 3 : 5);
    const jogadores = Object.fromEntries(ctx.playOrder.map((p) => [p, {
      tab: CASAS[lado].map(() => ({ pilha: [], cubo: null })),
      cartas: [], feitas: [], opcoes: espiritos.splice(0, 2), espirito: null, espiritoPosto: false,
    } as Jogador]));
    return { lado, saco, baralho, central, fileira, mao: [], pegouPecas: false, pegouCarta: false, descarte: null, jogadores, antes: [], ultima: false, log: [], fim: null };
  },
  moves: {
    escolherEspirito: ({ G, ctx }, id: unknown) => {
      const j = G.jogadores[ctx.currentPlayer];
      if (G.fim || typeof id !== 'string' || !j.opcoes.includes(id)) return INVALID_MOVE;
      j.espirito = id;
      j.opcoes = [];
    },
    pegarPecas: ({ G, ctx }, i: unknown) => {
      const p = ctx.currentPlayer, grupo = G.central[i as number];
      if (travado(G, p) || G.pegouPecas || !grupo?.length) return INVALID_MOVE;
      fotografar(G, p);
      G.mao = [...grupo];
      G.central[i as number] = [];
      G.pegouPecas = true;
    },
    colocar: ({ G, ctx }, k: unknown, casa: unknown) => {
      const p = ctx.currentPlayer, cor = G.mao[k as number], cel = G.jogadores[p].tab[casa as number];
      if (travado(G, p) || !cor || !cel || !cabe(cel, cor)) return INVALID_MOVE;
      fotografar(G, p);
      cel.pilha.push(cor);
      G.mao.splice(k as number, 1);
    },
    pegarCarta: ({ G, ctx }, id: unknown) => {
      const p = ctx.currentPlayer, j = G.jogadores[p], i = G.fileira.indexOf(id as string);
      if (travado(G, p) || G.pegouCarta || i < 0 || emUso(j) >= MAX_CARTAS) return INVALID_MOVE;
      fotografar(G, p);
      G.fileira.splice(i, 1);
      j.cartas.push({ id: id as string, postos: 0 });
      G.pegouCarta = true;
      G.descarte = null;
    },
    porAnimal: ({ G, ctx }, id: unknown, casa: unknown) => {
      const p = ctx.currentPlayer, j = G.jogadores[p];
      if (travado(G, p)) return INVALID_MOVE;
      const doEspirito = j.espirito === id && !j.espiritoPosto;
      const ativa = j.cartas.find((a) => a.id === id);
      if ((!doEspirito && !ativa) || !alvos(G.lado, j.tab, cartaDe(id as string)).includes(casa as number)) return INVALID_MOVE;
      fotografar(G, p);
      j.tab[casa as number].cubo = id as string;
      if (doEspirito) j.espiritoPosto = true;
      else if (++ativa!.postos === cartaDe(ativa!.id).pontos.length) {
        j.cartas.splice(j.cartas.indexOf(ativa!), 1);
        j.feitas.push(ativa!);
      }
    },
    desfazer: ({ G, ctx }) => {
      const f = G.antes.pop();
      if (G.fim || !f) return INVALID_MOVE;
      const { jogador, ...resto } = f;
      G.jogadores[ctx.currentPlayer] = jogador;
      Object.assign(G, resto);
    },
    /** Só no solo, se não pegou carta: marca uma da fileira para trocar. */
    descartarCarta: ({ G, ctx }, id: unknown) => {
      if (travado(G, ctx.currentPlayer) || ctx.numPlayers !== 1 || G.pegouCarta || !G.fileira.includes(id as string)) return INVALID_MOVE;
      G.descarte = G.descarte === id ? null : (id as string);
    },
    encerrar: {
      // O saco e o baralho só existem no servidor.
      client: false,
      move: ({ G, ctx, events }) => {
        const p = ctx.currentPlayer, j = G.jogadores[p];
        if (travado(G, p) || !G.pegouPecas || G.mao.some((cor) => j.tab.some((c) => cabe(c, cor)))) return INVALID_MOVE;
        const solo = ctx.numPlayers === 1;
        if (solo) G.central = G.central.map(() => []);
        let acabou = false;
        G.central = G.central.map((g) => {
          if (g.length) return g;
          const novo = tirar(G.saco);
          if (novo.length < 3) acabou = true;
          return novo;
        });
        if (G.descarte) G.fileira.splice(G.fileira.indexOf(G.descarte), 1);
        G.fileira.push(...G.baralho.splice(0, (solo ? 3 : 5) - G.fileira.length));
        const vazias = j.tab.filter((c) => !c.pilha.length).length;
        if ((acabou || vazias <= 2) && !G.ultima) { G.ultima = true; anotar(G, 'Última rodada!'); }
        Object.assign(G, { mao: [], pegouPecas: false, pegouCarta: false, descarte: null, antes: [] });
        // A rodada termina quando o último da ordem joga.
        if (G.ultima && ctx.playOrderPos === ctx.numPlayers - 1) {
          const pontos = Object.fromEntries(ctx.playOrder.map((x) => [x, pontuar(G.lado, G.jogadores[x])]));
          const melhor = Math.max(...ctx.playOrder.map((x) => pontos[x].total * 100 + pontos[x].cubos));
          G.fim = { pontos, vencedores: solo ? [] : ctx.playOrder.filter((x) => pontos[x].total * 100 + pontos[x].cubos === melhor) };
          return;
        }
        events.endTurn();
      },
    },
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    saco: G.saco.map(() => 'azul' as Cor),
    baralho: G.baralho.map(() => ''),
    jogadores: Object.fromEntries(Object.entries(G.jogadores).map(([p, j]) => [p, p === playerID ? j : { ...j, opcoes: j.opcoes.map(() => '') }])),
    antes: G.antes.map((f) => ({ ...f, jogador: { ...f.jogador, opcoes: [] } })),
  }),
  endIf: ({ G }) => G.fim ?? undefined,
};
