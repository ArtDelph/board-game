import type { Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { livre } from '../festa';
import { meta } from './meta';

/** 0 = Azul (Zenko), 1 = Laranja (Yako). */
export type Cla = 0 | 1;
export const CLAS = ['Azul', 'Laranja'];
export type Tipo = 'num' | 'branca' | 'preta' | 'katana';
/** `cor` e `valor` só nos números; especiais têm cor null e valor 0. */
export interface Carta { id: number; tipo: Tipo; cor: Cla | null; valor: number }
export type Ficha = 'troca' | 'oculta' | 'olhar' | 'parar' | 'mais3';
export const FICHAS: Ficha[] = ['troca', 'oculta', 'olhar', 'parar', 'mais3'];
export const NOME_FICHA: Record<Ficha, string> = { troca: 'Inverter cores', oculta: 'Carta escondida', olhar: 'Olhar o descarte', parar: 'Ninguém anda', mais3: '+3' };
export const META_TRILHA = 13;
export const RODADAS_PARA_VENCER = 2;
export const TETO_VAZAS = 400;

export interface NaMesa {
  p: string;
  /** null só na visão dos outros, quando a carta está escondida. */
  carta: Carta | null;
  ficha: Ficha | null;
  /** Lado escolhido no +3. */
  lado: Cla | null;
  oculta: boolean;
  destruida: boolean;
}
export interface Vaza { cartas: NaMesa[]; totais: [number, number]; vencedor: Cla | null; passos: number; invertida: boolean }

export interface NoveCaudasState {
  /** troca: todos passam 1 carta ao parceiro; jogo: vez de `vez`; ficha: o clã `pendente` escolhe uma ficha. */
  fase: 'troca' | 'jogo' | 'ficha';
  vez: string;
  lider: string;
  maos: Record<string, Carta[]>;
  monte: Carta[];
  descarte: Carta[];
  mesa: NaMesa[];
  /** Carta já separada por quem trocou. */
  troca: Record<string, Carta>;
  trilha: [number, number];
  rodadas: [number, number];
  /** Ficha que cada clã guarda (no máximo 1) e quem está com ela. */
  fichas: [{ tipo: Ficha; dono: string } | null, { tipo: Ficha; dono: string } | null];
  /** Fichas gastas nesta rodada. */
  usadas: Ficha[];
  /** A próxima pessoa tem de jogar número desta cor, se tiver. */
  obrigado: Cla | null;
  pendente: Cla | null;
  ultima: Vaza | null;
  /** Cartas da última vaza ainda no descarte (a ficha "olhar" pega uma). */
  recuperaveis: Carta[];
  rodada: number;
  vazas: number;
  fim: { cla: Cla } | null;
}

export const claDe = (p: string): Cla => (Number(p) % 2) as Cla;
export const porVaza = (n: number) => (n === 2 ? 2 : 1);
export const maoInicial = (n: number) => (n === 6 ? 5 : 6);
export const parceiroDe = (p: string, n: number) => String((Number(p) + 2) % n);

export function baralho(n: number): Carta[] {
  const qtd = n === 6 ? [4, 3, 2, 1, 1, 1] : [3, 2, 1, 1, 1, 1];
  const cartas: Omit<Carta, 'id'>[] = [];
  for (const cor of [0, 1] as Cla[]) qtd.forEach((q, i) => { for (let k = 0; k < q; k++) cartas.push({ tipo: 'num', cor, valor: i + 1 }); });
  for (const tipo of ['branca', 'preta', 'katana'] as Tipo[]) for (let k = 0; k < 2; k++) cartas.push({ tipo, cor: null, valor: 0 });
  return cartas.map((c, id) => ({ id, ...c }));
}

/** A ficha que `p` pode usar agora (ou null). */
export const fichaDe = (G: NoveCaudasState, p: string): Ficha | null => (G.fichas[claDe(p)]?.dono === p ? G.fichas[claDe(p)]!.tipo : null);
/** Cartas da mão que podem ser jogadas (respeita a obrigação de cor). */
export function jogaveis(G: NoveCaudasState, p: string): Carta[] {
  const mao = G.maos[p];
  if (G.obrigado === null) return mao;
  const daCor = mao.filter((c) => c.tipo === 'num' && c.cor === G.obrigado);
  return daCor.length ? daCor : mao;
}
/** Posições da mesa que uma katana jogada por `p` pode destruir. */
export const alvosKatana = (G: Pick<NoveCaudasState, 'mesa'>, p: string): number[] =>
  G.mesa.flatMap((m, i) => (m.p !== p && !m.oculta && !m.destruida && m.carta?.tipo === 'num' ? [i] : []));
/** A ficha pode acompanhar esta carta? */
export function fichaServe(G: NoveCaudasState, ficha: Ficha, carta: Carta) {
  if (ficha === 'oculta') return carta.tipo !== 'katana' && carta.tipo !== 'preta';
  if (ficha === 'olhar') return G.recuperaveis.length > 0;
  return true;
}
export const fichasLivres = (G: NoveCaudasState) => FICHAS.filter((f) => !G.usadas.includes(f) && !G.fichas.some((x) => x?.tipo === f));

type Embaralhar = <T>(a: T[]) => T[];

/** Recolhe tudo, embaralha, distribui e abre a troca (menos com 2). */
function distribuir(G: NoveCaudasState, ids: string[], embaralhar: Embaralhar) {
  const monte = embaralhar(baralho(ids.length));
  for (const p of ids) G.maos[p] = monte.splice(0, maoInicial(ids.length));
  G.monte = monte;
  G.descarte = [];
  G.mesa = [];
  G.troca = {};
  G.obrigado = null;
  G.recuperaveis = [];
  G.fase = ids.length === 2 ? 'jogo' : 'troca';
  G.vez = G.lider;
}

function novaRodada(G: NoveCaudasState, ids: string[], embaralhar: Embaralhar, vencedor: Cla) {
  G.rodada++;
  G.trilha = [0, 0];
  G.usadas = [];
  G.ultima = null;
  G.lider = embaralhar(ids.filter((p) => claDe(p) === vencedor))[0];
  distribuir(G, ids, embaralhar);
}

/** Depois da vaza (e da escolha de ficha): nova rodada ou próxima vaza. */
function seguir(G: NoveCaudasState, ids: string[], embaralhar: Embaralhar) {
  const v = G.trilha.findIndex((x) => x >= META_TRILHA);
  if (v >= 0) return novaRodada(G, ids, embaralhar, v as Cla);
  const n = ids.length;
  G.lider = String((Number(G.lider) + 1) % n);
  G.vez = G.lider;
  G.fase = 'jogo';
  if (n === 2) for (let k = 0; k < 2; k++) for (const p of ids) { const c = G.monte.pop(); if (c) G.maos[p].push(c); }
  if (ids.some((p) => G.maos[p].length < porVaza(n))) {
    distribuir(G, ids, embaralhar);
  }
}

export function apurar(mesa: NaMesa[]): Pick<Vaza, 'totais' | 'invertida'> {
  let totais: [number, number] = [0, 0];
  let inversoes = 0;
  for (const m of mesa) {
    if (m.ficha === 'troca') inversoes++;
    if (m.ficha === 'mais3' && m.lado !== null) totais[m.lado] += 3;
    if (!m.carta || m.destruida) continue;
    if (m.carta.tipo === 'branca') inversoes++;
    if (m.carta.tipo === 'num') totais[m.carta.cor!] += m.carta.valor;
  }
  const invertida = inversoes % 2 === 1;
  if (invertida) totais = [totais[1], totais[0]];
  return { totais, invertida };
}

function resolver(G: NoveCaudasState, ids: string[], embaralhar: Embaralhar) {
  const { totais, invertida } = apurar(G.mesa);
  const vencedor: Cla | null = totais[0] === totais[1] ? null : totais[0] > totais[1] ? 0 : 1;
  const parou = G.mesa.some((m) => m.ficha === 'parar');
  const passos = vencedor === null || parou ? 0 : Math.abs(totais[0] - totais[1]);
  G.ultima = { cartas: G.mesa.map((m) => ({ ...m, oculta: false })), totais, vencedor, passos, invertida };
  G.descarte.push(...G.mesa.map((m) => m.carta!));
  G.recuperaveis = G.ultima.cartas.map((m) => m.carta!);
  G.mesa = [];
  G.obrigado = null;
  G.vazas++;
  if (vencedor !== null) G.trilha[vencedor] = Math.min(META_TRILHA, G.trilha[vencedor] + passos);
  if (vencedor !== null && G.trilha[vencedor] >= META_TRILHA) {
    G.rodadas[vencedor]++;
    if (G.rodadas[vencedor] >= RODADAS_PARA_VENCER) { G.fim = { cla: vencedor }; return; }
  }
  // Trava de segurança: vazas empatadas sem fim.
  if (G.vazas >= TETO_VAZAS) { G.fim = { cla: (G.rodadas[1] * 100 + G.trilha[1] > G.rodadas[0] * 100 + G.trilha[0] ? 1 : 0) }; return; }
  const perdedor = vencedor === null ? null : ((1 - vencedor) as Cla);
  if (passos >= 4 && perdedor !== null && !G.fichas[perdedor] && fichasLivres(G).length) {
    G.pendente = perdedor;
    G.fase = 'ficha';
    G.vez = ids.find((p) => claDe(p) === perdedor)!;
    return;
  }
  seguir(G, ids, embaralhar);
}

export interface Extras { ficha?: boolean; lado?: Cla; alvo?: number; pegar?: number }
type C = { G: NoveCaudasState; ctx: { playOrder: string[] }; playerID: string; random: { Shuffle: Embaralhar } };

export const NoveCaudasGame: Game<NoveCaudasState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const G: NoveCaudasState = {
      fase: 'jogo', vez: '0', lider: random.Shuffle([...ctx.playOrder])[0], maos: {}, monte: [], descarte: [], mesa: [], troca: {},
      trilha: [0, 0], rodadas: [0, 0], fichas: [null, null], usadas: [], obrigado: null, pendente: null, ultima: null, recuperaveis: [], rodada: 1, vazas: 0, fim: null,
    };
    distribuir(G, ctx.playOrder, (a) => random.Shuffle(a));
    return G;
  },
  // Todos ficam ativos: a troca é simultânea e a vez é conferida em cada jogada.
  turn: { activePlayers: ActivePlayers.ALL },
  moves: {
    trocar: livre(({ G, ctx, playerID }: C, id: unknown) => {
      if (G.fim || G.fase !== 'troca' || G.troca[playerID]) return INVALID_MOVE;
      const carta = G.maos[playerID].find((c) => c.id === id);
      if (!carta) return INVALID_MOVE;
      G.troca[playerID] = carta;
      G.maos[playerID] = G.maos[playerID].filter((c) => c.id !== id);
      const ids = ctx.playOrder;
      if (ids.some((p) => !G.troca[p])) return;
      for (const p of ids) G.maos[parceiroDe(p, ids.length)].push(G.troca[p]);
      G.troca = {};
      G.fase = 'jogo';
      G.vez = G.lider;
    }, true),
    jogar: livre(({ G, ctx, playerID: p, random }: C, id: unknown, extras?: unknown) => {
      if (G.fim || G.fase !== 'jogo' || G.vez !== p) return INVALID_MOVE;
      const x = (extras && typeof extras === 'object' ? extras : {}) as Extras;
      const carta = jogaveis(G, p).find((c) => c.id === id);
      if (!carta) return INVALID_MOVE;
      const ficha = x.ficha ? fichaDe(G, p) : null;
      if (x.ficha && (!ficha || !fichaServe(G, ficha, carta))) return INVALID_MOVE;
      if (ficha === 'mais3' && x.lado !== 0 && x.lado !== 1) return INVALID_MOVE;
      const alvos = carta.tipo === 'katana' ? alvosKatana(G, p) : [];
      if (alvos.length && !alvos.includes(x.alvo as number)) return INVALID_MOVE;
      const volta = ficha === 'olhar' ? G.recuperaveis.find((c) => c.id === x.pegar) : undefined;
      if (ficha === 'olhar' && !volta) return INVALID_MOVE;

      G.maos[p] = G.maos[p].filter((c) => c.id !== id);
      if (volta) {
        G.descarte = G.descarte.filter((c) => c.id !== volta.id);
        G.maos[p].push(volta);
        G.recuperaveis = G.recuperaveis.filter((c) => c.id !== volta.id);
      }
      if (ficha) {
        G.usadas.push(ficha);
        G.fichas[claDe(p)] = null;
      }
      if (alvos.length) G.mesa[x.alvo as number].destruida = true;
      G.mesa.push({ p, carta, ficha, lado: ficha === 'mais3' ? x.lado! : null, oculta: ficha === 'oculta', destruida: false });
      G.obrigado = carta.tipo === 'preta' ? claDe(p) : null;
      const n = ctx.playOrder.length;
      if (G.mesa.length >= n * porVaza(n)) return resolver(G, ctx.playOrder, (a) => random.Shuffle(a));
      G.vez = String((Number(p) + 1) % n);
    }, true),
    escolherFicha: livre(({ G, ctx, playerID, random }: C, tipo: unknown, dono: unknown) => {
      if (G.fim || G.fase !== 'ficha' || claDe(playerID) !== G.pendente) return INVALID_MOVE;
      if (!fichasLivres(G).includes(tipo as Ficha) || typeof dono !== 'string' || !ctx.playOrder.includes(dono) || claDe(dono) !== G.pendente) return INVALID_MOVE;
      G.fichas[G.pendente!] = { tipo: tipo as Ficha, dono };
      G.pendente = null;
      seguir(G, ctx.playOrder, (a) => random.Shuffle(a));
    }),
  },
  endIf: ({ G, ctx }) => {
    if (!G.fim) return;
    const vencedores = ctx.playOrder.filter((p) => claDe(p) === G.fim!.cla);
    return { winner: vencedores[0], vencedores, time: G.fim.cla };
  },
  playerView: ({ G, playerID }) => {
    const costas = (): Carta => ({ id: -1, tipo: 'num', cor: null, valor: 0 });
    return {
      ...G,
      maos: Object.fromEntries(Object.entries(G.maos).map(([p, cs]) => [p, p === playerID ? cs : cs.map(costas)])),
      monte: G.monte.map(costas),
      descarte: G.descarte.map(costas),
      troca: Object.fromEntries(Object.entries(G.troca).map(([p, c]) => [p, p === playerID ? c : costas()])),
      mesa: G.mesa.map((m) => (m.oculta && m.p !== playerID ? { ...m, carta: null } : m)),
    };
  },
};
