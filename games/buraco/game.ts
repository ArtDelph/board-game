import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Buraco brasileiro: 2 baralhos + 4 curingas (108 cartas). Equipe = jogador % 2 (1x1 ou duplas 0&2 x 1&3).
export type NaipeB = 'club' | 'diamond' | 'heart' | 'spade';
/** v: 1 (A) .. 13 (K); 0 = curinga (joker). id < 0 = carta oculta (playerView). */
export interface Carta { id: number; n: NaipeB | ''; v: number }
export interface Jogo { cartas: Carta[]; tipo: 'seq' | 'trinca'; limpo: boolean; naipe?: NaipeB }
export interface Placar { baixado: number; canastras: number; bate: number; mao: number; morto: number; total: number }
export interface BuracoState {
  maos: Record<string, Carta[]>;
  monte: Carta[];
  lixo: Carta[];
  /** Morto de cada equipe (indice = equipe). */
  mortos: Carta[][];
  mortoTomado: boolean[];
  jogos: Jogo[][];
  /** Pontos acumulados por equipe. */
  pontos: number[];
  etapa: 'comprar' | 'jogar' | 'fimMao';
  /** Carta do lixo que precisa ser usada em jogo neste turno. */
  obrigada: number | null;
  meta: number;
  mao: number;
  bateu: number | null;
  resumo: Placar[] | null;
  log: { p: string; txt: string }[];
}
export interface Analise { ok: boolean; tipo?: 'seq' | 'trinca'; limpo?: boolean; naipe?: NaipeB; ordem?: Carta[] }

export const equipe = (p: string | number) => Number(p) % 2;
export const ehCoringa = (c: Carta) => c.v === 0 || c.v === 2;
export const valorCarta = (c: Carta) => (c.v === 0 ? 50 : c.v === 1 ? 15 : c.v === 2 ? 20 : c.v <= 7 ? 5 : 10);

const posA = (c: Carta, alto: boolean) => (c.v === 1 && alto ? 14 : c.v);

function tentaSeq(cs: Carta[], S: NaipeB, w: Carta | null, alto: boolean): Carta[] | null {
  const nat = cs.filter((c) => c !== w);
  if (nat.length < 2 || nat.some((c) => c.v === 0 || c.n !== S)) return null;
  if (new Set(nat.map((c) => posA(c, alto))).size !== nat.length) return null;
  const ord = [...nat].sort((a, b) => posA(a, alto) - posA(b, alto));
  const min = posA(ord[0], alto);
  const max = posA(ord[ord.length - 1], alto);
  const buracos = max - min + 1 - nat.length;
  if (!w) return buracos === 0 ? ord : null;
  if (buracos > 1) return null;
  if (buracos === 1) {
    const i = ord.findIndex((c, k) => k > 0 && posA(c, alto) - posA(ord[k - 1], alto) === 2);
    ord.splice(i, 0, w);
    return ord;
  }
  if (max < 14) return [...ord, w];
  if (min > 1) return [w, ...ord];
  return null;
}

/** Valida um conjunto de cartas como jogo (sequencia do mesmo naipe ou trinca), max. 1 curinga. */
export function analisar(cs: Carta[]): Analise {
  if (cs.length < 3) return { ok: false };
  const opc: (Carta | null)[] = [null, ...cs.filter(ehCoringa)];
  const naipes = [...new Set(cs.filter((c) => c.v !== 0).map((c) => c.n))] as NaipeB[];
  for (const w of opc) for (const S of naipes) for (const alto of [false, true]) {
    const o = tentaSeq(cs, S, w, alto);
    if (o) return { ok: true, tipo: 'seq', limpo: !w, naipe: S, ordem: o };
  }
  for (const w of opc) {
    const nat = cs.filter((c) => c !== w);
    if (nat.every((c) => c.v !== 0 && c.v === nat[0].v)) return { ok: true, tipo: 'trinca', limpo: !w, ordem: w ? [...nat, w] : nat };
  }
  return { ok: false };
}

export type TipoCanastra = 'real' | 'limpa' | 'suja' | null;
export function tipoCanastra(j: Jogo): TipoCanastra {
  if (j.cartas.length < 7) return null;
  if (j.limpo && j.tipo === 'seq' && j.cartas.length >= 13) return 'real';
  return j.limpo ? 'limpa' : 'suja';
}
const BONUS = { real: 500, limpa: 200, suja: 100 };
const temCanastra = (G: BuracoState, t: number) => G.jogos[t].some((j) => tipoCanastra(j) !== null);

/** Resultado de anexar `novas` ao jogo `j` (null se invalido). */
export function anexo(j: Jogo, novas: Carta[]): Analise | null {
  const an = analisar([...j.cartas, ...novas]);
  if (!an.ok || an.tipo !== j.tipo || (j.tipo === 'seq' && an.naipe !== j.naipe)) return null;
  if (j.cartas.length >= 7 && j.limpo && !an.limpo) return null; // canastra limpa nao recebe curinga
  return an;
}

const NAIPES: NaipeB[] = ['club', 'diamond', 'heart', 'spade'];
function baralho(): Carta[] {
  const d: Carta[] = [];
  let id = 0;
  for (let k = 0; k < 2; k++) for (const n of NAIPES) for (let v = 1; v <= 13; v++) d.push({ id: id++, n, v });
  for (let k = 0; k < 4; k++) d.push({ id: id++, n: '', v: 0 });
  return d;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: () => void };
type Ctxt = { G: BuracoState; ctx: Ctx; playerID: string; random: Random; events: Events };

function distribuir(G: BuracoState, ctx: Ctx, random: Random) {
  const d = random.Shuffle(baralho());
  for (const p of ctx.playOrder) G.maos[p] = d.splice(0, 11);
  G.mortos = [d.splice(0, 11), d.splice(0, 11)];
  G.mortoTomado = [false, false];
  G.lixo = [d.pop()!];
  G.monte = d;
  G.jogos = [[], []];
  G.etapa = 'comprar';
  G.obrigada = null;
  G.bateu = null;
  G.resumo = null;
}

function log(G: BuracoState, p: string, txt: string) {
  G.log.push({ p, txt });
  if (G.log.length > 24) G.log.shift();
}

function terminar(G: BuracoState, ctx: Ctx, bateu: number | null) {
  const res: Placar[] = [0, 1].map((t) => {
    const baixado = G.jogos[t].reduce((s, j) => s + j.cartas.reduce((a, c) => a + valorCarta(c), 0), 0);
    const canastras = G.jogos[t].reduce((s, j) => { const k = tipoCanastra(j); return s + (k ? BONUS[k] : 0); }, 0);
    const mao = ctx.playOrder.filter((p) => equipe(p) === t).reduce((s, p) => s + G.maos[p].reduce((a, c) => a + valorCarta(c), 0), 0);
    const bate = bateu === t ? 100 : 0;
    const morto = G.mortoTomado[t] ? 0 : 100;
    return { baixado, canastras, bate, mao, morto, total: baixado + canastras + bate - mao - morto };
  });
  res.forEach((r, t) => { G.pontos[t] += r.total; });
  G.resumo = res;
  G.bateu = bateu;
  G.etapa = 'fimMao';
}

function pegarMorto(G: BuracoState, p: string) {
  const t = equipe(p);
  G.maos[p] = G.mortos[t];
  G.mortos[t] = [];
  G.mortoTomado[t] = true;
}

/**
 * Existe um jeito de usar a carta obrigada (topo do lixo) e ainda terminar a vez? Sem isso a partida travaria:
 * ela nao pode ser descartada, e baixar pode ser recusado por deixar 0 ou 1 carta sem morto e sem canastra.
 */
export function temSaida(jogos: Jogo[], mao: Carta[], obrigada: number, mortoTomado: boolean): boolean {
  const pequena = mao.length <= 7;
  const conjuntos: Carta[][] = [];
  if (pequena) {
    for (let b = 1; b < 1 << mao.length; b++) conjuntos.push(mao.filter((_, i) => b & (1 << i)));
  } else {
    // Mao grande: ate 3 cartas bastam para usar o topo, e sobra carta de folga para descartar.
    const topo = mao.find((c) => c.id === obrigada)!;
    const r = mao.filter((c) => c.id !== obrigada);
    conjuntos.push([topo]);
    for (let a = 0; a < r.length; a++) { conjuntos.push([topo, r[a]]); for (let b = a + 1; b < r.length; b++) conjuntos.push([topo, r[a], r[b]]); }
  }
  const depois: [Jogo[], Carta[]][] = [];
  for (const cs of conjuntos) {
    const novos: Jogo[][] = [];
    const an = analisar(cs);
    if (an.ok) novos.push([...jogos, { cartas: an.ordem!, tipo: an.tipo!, limpo: !!an.limpo, naipe: an.naipe }]);
    jogos.forEach((j, i) => { const x = anexo(j, cs); if (x) novos.push(jogos.map((y, k) => (k === i ? { ...j, cartas: x.ordem!, limpo: !!x.limpo } : y))); });
    if (!novos.length) continue;
    const resto = mao.filter((c) => !cs.includes(c));
    for (const js of novos) {
      if (resto.length <= 1 && mortoTomado && !js.some((j) => tipoCanastra(j))) continue;
      if (resto.length === mao.length || !resto.some((c) => c.id === obrigada)) return true;
      if (pequena) depois.push([js, resto]);
    }
  }
  return depois.some(([js, r]) => temSaida(js, r, obrigada, mortoTomado));
}
/** A carta obrigada ainda esta na mao e ficou sem uso possivel? */
function preso(G: BuracoState, p: string): boolean {
  if (G.obrigada === null || !G.maos[p].some((c) => c.id === G.obrigada)) return false;
  const { jogos, mao } = JSON.parse(JSON.stringify({ jogos: G.jogos[equipe(p)], mao: G.maos[p] })) as { jogos: Jogo[]; mao: Carta[] };
  return !temSaida(jogos, mao, G.obrigada, G.mortoTomado[equipe(p)]);
}
/** A vez permite pegar o lixo: o topo serve com a mao atual e da para terminar a jogada. */
export function podePegarLixo(G: BuracoState, p: string): boolean {
  const topo = G.lixo[G.lixo.length - 1];
  if (G.etapa !== 'comprar' || !topo || !podeUsar(G, p, topo)) return false;
  return !preso({ ...G, maos: { ...G.maos, [p]: [...G.maos[p], ...G.lixo] }, obrigada: topo.id }, p);
}

/** Apos baixar/anexar: trata mao vazia (morto/bater) e impede ficar sem carta para descartar. */
function fechar(G: BuracoState, ctx: Ctx, p: string): typeof INVALID_MOVE | undefined {
  const t = equipe(p);
  const h = G.maos[p].length;
  if (h === 0) {
    if (!G.mortoTomado[t]) pegarMorto(G, p);
    else if (temCanastra(G, t)) terminar(G, ctx, t);
    else return INVALID_MOVE;
    return;
  }
  if (h === 1 && G.mortoTomado[t] && !temCanastra(G, t)) return INVALID_MOVE;
  if (preso(G, p)) return INVALID_MOVE;
}

function tirar(mao: Carta[], ids: number[]): Carta[] | null {
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length) return null;
  const cs = ids.map((i) => mao.find((c) => c.id === i));
  return cs.every(Boolean) ? (cs as Carta[]) : null;
}
const remover = (mao: Carta[], ids: number[]) => { for (const i of ids) mao.splice(mao.findIndex((c) => c.id === i), 1); };

/** O topo do lixo pode ser usado agora (anexado ou em jogo novo com 2 cartas da mao)? */
function podeUsar(G: BuracoState, p: string, topo: Carta): boolean {
  if (G.jogos[equipe(p)].some((j) => anexo(j, [topo]))) return true;
  const m = G.maos[p];
  for (let a = 0; a < m.length; a++) for (let b = a + 1; b < m.length; b++) if (analisar([topo, m[a], m[b]]).ok) return true;
  return false;
}

const comprar = ({ G, ctx, playerID }: Ctxt) => {
  if (G.etapa !== 'comprar') return INVALID_MOVE;
  if (G.monte.length === 0) { terminar(G, ctx, null); return; }
  G.maos[playerID].push(G.monte.pop()!);
  G.etapa = 'jogar';
};

const pegarLixo = ({ G, playerID }: Ctxt) => {
  if (!podePegarLixo(G, playerID)) return INVALID_MOVE;
  const topo = G.lixo[G.lixo.length - 1];
  G.maos[playerID].push(...G.lixo);
  G.lixo = [];
  G.obrigada = topo.id;
  G.etapa = 'jogar';
  log(G, playerID, 'pegou o lixo');
};

const baixar = ({ G, ctx, playerID }: Ctxt, ids: number[]) => {
  if (G.etapa !== 'jogar') return INVALID_MOVE;
  const cs = tirar(G.maos[playerID], ids);
  const an = cs && analisar(cs);
  if (!an || !an.ok) return INVALID_MOVE;
  remover(G.maos[playerID], ids);
  G.jogos[equipe(playerID)].push({ cartas: an.ordem!, tipo: an.tipo!, limpo: !!an.limpo, naipe: an.naipe });
  log(G, playerID, `baixou ${an.ordem!.length} cartas`);
  return fechar(G, ctx, playerID);
};

const anexar = ({ G, ctx, playerID }: Ctxt, idx: number, ids: number[]) => {
  if (G.etapa !== 'jogar') return INVALID_MOVE;
  const j = G.jogos[equipe(playerID)][idx];
  const cs = j && ids.length > 0 ? tirar(G.maos[playerID], ids) : null;
  const an = cs && anexo(j, cs);
  if (!an) return INVALID_MOVE;
  remover(G.maos[playerID], ids);
  j.cartas = an.ordem!;
  j.limpo = !!an.limpo;
  log(G, playerID, `juntou ${ids.length} carta(s) a um jogo`);
  return fechar(G, ctx, playerID);
};

const descartar = ({ G, ctx, playerID, events }: Ctxt, id: number) => {
  if (G.etapa !== 'jogar') return INVALID_MOVE;
  const mao = G.maos[playerID];
  const c = mao.find((x) => x.id === id);
  const t = equipe(playerID);
  if (!c || (G.obrigada !== null && mao.some((x) => x.id === G.obrigada))) return INVALID_MOVE;
  if (mao.length === 1 && G.mortoTomado[t] && !temCanastra(G, t)) return INVALID_MOVE;
  remover(mao, [id]);
  G.lixo.push(c);
  G.obrigada = null;
  if (mao.length === 0) {
    if (!G.mortoTomado[t]) pegarMorto(G, playerID);
    else { log(G, playerID, 'bateu'); terminar(G, ctx, t); return; }
  }
  G.etapa = 'comprar';
  events.endTurn();
};

const proximaMao = ({ G, ctx, random, events }: Ctxt) => {
  if (G.etapa !== 'fimMao') return INVALID_MOVE;
  G.mao += 1;
  G.log = [];
  distribuir(G, ctx, random);
  events.endTurn();
};

const oculta = (n: number, base: number): Carta[] => Array.from({ length: n }, (_, i) => ({ id: -(base + i + 1), n: '', v: -1 }));

export const BuracoGame: Game<BuracoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { meta?: number }) => {
    const m = Number(setupData?.meta);
    const G: BuracoState = {
      maos: {}, monte: [], lixo: [], mortos: [[], []], mortoTomado: [false, false], jogos: [[], []], pontos: [0, 0],
      etapa: 'comprar', obrigada: null, meta: Number.isInteger(m) && m >= 500 && m <= 10000 ? m : 3000, mao: 1,
      bateu: null, resumo: null, log: [],
    };
    distribuir(G, ctx, random as Random);
    return G;
  },

  moves: { comprar: comprar as any, pegarLixo: pegarLixo as any, baixar: baixar as any, anexar: anexar as any, descartar: descartar as any, proximaMao: proximaMao as any },

  endIf: ({ G, ctx }) => {
    if (G.etapa !== 'fimMao') return;
    const [a, b] = G.pontos;
    if (Math.max(a, b) < G.meta || a === b) return;
    const t = a > b ? 0 : 1;
    const vencedores = ctx.playOrder.filter((p) => equipe(p) === t);
    return { winner: vencedores[0], vencedores, pontos: G.pontos };
  },

  // Informacao oculta: maos alheias, monte e mortos viram cartas ocultas (id negativo).
  playerView: ({ G, playerID }) => {
    let k = 0;
    const maos: Record<string, Carta[]> = {};
    for (const p of Object.keys(G.maos)) { maos[p] = p === playerID ? G.maos[p] : oculta(G.maos[p].length, (k += 1000)); }
    return { ...G, maos, monte: oculta(G.monte.length, 50000), mortos: G.mortos.map((m, i) => oculta(m.length, 60000 + i * 100)) };
  },
};
