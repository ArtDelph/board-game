import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { baralho, inverter, type Carta } from './cartas';

export interface ViraState {
  mao: Record<string, Carta[]>;
  /** Conjunto na mesa por area ("jogador" ou "jogador:1" na segunda area com 2 jogadores). */
  mesa: Record<string, Carta[]>;
  fichas: Record<string, number>;
  /** Primeiro a zerar a mao na rodada (fora ate a proxima). */
  saiu: string | null;
  etapa: 'jogar' | 'fim';
  vez: string;
  /** Area em uso no turno (so muda com 2 jogadores). */
  area: number;
  ganhos: Record<string, number>;
  rodada: number;
  vencedor: string | null;
  log: { n: number; t: string }[];
  seq: number;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: (a?: { next: string }) => void };
type Ctxt = { G: ViraState; ctx: Ctx; playerID: string; random: Random; events: Events };

export const objetivo = (n: number) => (n === 2 ? 2 : 4);
export const chave = (p: string, area: number) => (area ? `${p}:1` : p);
export const donoDe = (k: string) => k.split(':')[0];
export const areas = (ctx: { playOrder: string[] }) => (ctx.playOrder.length === 2 ? ctx.playOrder.flatMap((p) => [p, `${p}:1`]) : ctx.playOrder);

const anotar = (G: ViraState, t: string) => { G.log.push({ n: ++G.seq, t }); if (G.log.length > 30) G.log.shift(); };

/** Outro conjunto do mesmo tamanho (ha no maximo um). */
const rival = (mesa: Record<string, Carta[]>, tamanho: number, fora: string) =>
  Object.keys(mesa).find((k) => k !== fora && mesa[k].length === tamanho);

/** Pode baixar `n` cartas de valor `v` na area k? */
export function podeBaixar(mesa: Record<string, Carta[]>, k: string, v: number, n: number) {
  const r = rival(mesa, n, k);
  return !mesa[k]?.length && n > 0 && (!r || v > mesa[r][0][0]);
}

/** Pode somar uma carta de valor `v` ao conjunto k? */
export function podeSomar(mesa: Record<string, Carta[]>, k: string, v: number) {
  const c = mesa[k];
  if (!c?.length || c[0][0] !== v) return false;
  const r = rival(mesa, c.length + 1, k);
  return !r || v > mesa[r][0][0];
}

/** Conjunto superado: volta virado para o dono (ou e descartado, se ele ja saiu). */
function devolver(G: ViraState, k: string) {
  const p = donoDe(k);
  if (p !== G.saiu) G.mao[p].push(...G.mesa[k].map(inverter));
  anotar(G, p === G.saiu ? `O conjunto de {${p}} foi superado e descartado.` : `O conjunto de {${p}} voltou para a mão, virado.`);
  G.mesa[k] = [];
}

function superar(G: ViraState, k: string) {
  const r = rival(G.mesa, G.mesa[k].length, k);
  if (r) devolver(G, r);
}

function premiar(G: ViraState, ctx: Ctx, p: string, n: number) {
  G.fichas[p] += n;
  G.ganhos[p] = n;
  if (G.fichas[p] >= objetivo(ctx.numPlayers)) G.vencedor = p;
}

/** Comeco de turno: recolhe o conjunto da area antes da acao. */
function iniciar(G: ViraState, p: string, area: number) {
  G.vez = p;
  G.area = area;
  G.mesa[chave(p, area)] = [];
}

/** Confere saida e passa a vez. */
function terminar(G: ViraState, ctx: Ctx, events: Events) {
  const eu = G.vez;
  const dois = ctx.numPlayers === 2;
  if (!G.mao[eu].length) {
    anotar(G, `{${eu}} ficou sem cartas!`);
    if (dois) { premiar(G, ctx, eu, 1); G.etapa = 'fim'; return; }
    if (G.saiu === null) { G.saiu = eu; premiar(G, ctx, eu, 2); }
    else { premiar(G, ctx, eu, 1); G.etapa = 'fim'; return; }
    if (G.vencedor) { G.etapa = 'fim'; return; }
  }
  if (dois && G.area === 0) { iniciar(G, eu, 1); return; }
  let p = eu;
  for (;;) {
    p = ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.numPlayers];
    if (p !== G.saiu) break;
    // Vez de quem ja saiu: o conjunto dele deixa a mesa.
    G.mesa[p] = [];
  }
  iniciar(G, p, 0);
  events.endTurn({ next: p });
}

const vale = (G: ViraState, eu: string) => G.etapa === 'jogar' && eu === G.vez;

const baixar = ({ G, ctx, playerID: eu, events }: Ctxt, indices: number[]) => {
  if (!vale(G, eu) || !Array.isArray(indices) || new Set(indices).size !== indices.length) return INVALID_MOVE;
  const cartas = indices.map((i) => G.mao[eu][i]);
  if (!cartas.length || cartas.some((c) => !c || c[0] !== cartas[0][0])) return INVALID_MOVE;
  const k = chave(eu, G.area);
  if (!podeBaixar(G.mesa, k, cartas[0][0], cartas.length)) return INVALID_MOVE;
  G.mao[eu] = G.mao[eu].filter((_, i) => !indices.includes(i));
  G.mesa[k] = cartas;
  anotar(G, `{${eu}} baixou ${cartas.length}× ${cartas[0][0]}.`);
  superar(G, k);
  terminar(G, ctx, events);
};

const somar = ({ G, ctx, playerID: eu, events }: Ctxt, indice: number, k: string) => {
  if (!vale(G, eu) || !G.mesa[k] || donoDe(k) === eu) return INVALID_MOVE;
  const c = G.mao[eu][indice];
  if (!c || !podeSomar(G.mesa, k, c[0])) return INVALID_MOVE;
  G.mao[eu].splice(indice, 1);
  G.mesa[k].push(c);
  anotar(G, `{${eu}} somou um ${c[0]} ao conjunto de {${donoDe(k)}}.`);
  superar(G, k);
  terminar(G, ctx, events);
};

const pegar = ({ G, ctx, playerID: eu, events }: Ctxt, k: string) => {
  if (!vale(G, eu) || typeof k !== 'string' || donoDe(k) === eu || !G.mesa[k]?.length) return INVALID_MOVE;
  G.mao[eu].push(...G.mesa[k].map(inverter));
  anotar(G, `{${eu}} pegou o conjunto de {${donoDe(k)}}.`);
  G.mesa[k] = [];
  terminar(G, ctx, events);
};

const virarMao = ({ G, ctx, playerID: eu, events }: Ctxt) => {
  if (!vale(G, eu)) return INVALID_MOVE;
  G.mao[eu] = G.mao[eu].map(inverter);
  anotar(G, `{${eu}} virou a mão.`);
  terminar(G, ctx, events);
};

function novaRodada(G: ViraState, ctx: Ctx, random: Random) {
  const n = ctx.numPlayers;
  const monte = random.Shuffle(baralho(n)).map((c) => (random.Shuffle([0, 1])[0] ? inverter(c) : c));
  // A carta da estrela mantem o 1/5 sem importar o lado sorteado.
  for (const p of ctx.playOrder) G.mao[p] = [];
  monte.forEach((c, i) => G.mao[ctx.playOrder[i % n]].push(c));
  G.mesa = Object.fromEntries(areas(ctx).map((k) => [k, []]));
  G.saiu = null;
  G.ganhos = {};
  G.etapa = 'jogar';
  G.rodada += 1;
  const p = ctx.playOrder.find((j) => G.mao[j].some((c) => c[2] === 1)) ?? ctx.playOrder[0];
  anotar(G, `Rodada ${G.rodada}: {${p}} tem a estrela e começa.`);
  // Com 2 jogadores quem comeca joga um unico turno, na segunda area.
  iniciar(G, p, n === 2 ? 1 : 0);
}

const continuar = ({ G, ctx, playerID, random, events }: Ctxt) => {
  if (G.etapa !== 'fim' || G.vencedor || playerID !== G.vez) return INVALID_MOVE;
  novaRodada(G, ctx, random);
  events.endTurn({ next: G.vez });
};

const oculta: Carta = [0, 0, 0];

export const ViraViraGame: Game<ViraState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  setup: ({ ctx, random }) => {
    const G: ViraState = { mao: {}, mesa: {}, fichas: {}, saiu: null, etapa: 'jogar', vez: ctx.playOrder[0], area: 0, ganhos: {}, rodada: 0, vencedor: null, log: [], seq: 0 };
    for (const p of ctx.playOrder) G.fichas[p] = 0;
    novaRodada(G, ctx, random as Random);
    return G;
  },
  turn: {
    // O primeiro turno e de quem tem a estrela.
    order: { first: ({ G, ctx }: any) => ctx.playOrder.indexOf(G.vez), next: ({ ctx }: any) => (ctx.playOrderPos + 1) % ctx.numPlayers },
  },
  moves: {
    baixar: { move: baixar as any, client: false },
    somar: { move: somar as any, client: false },
    pegar: { move: pegar as any, client: false },
    virarMao: { move: virarMao as any, client: false },
    continuar: { move: continuar as any, client: false },
  },
  endIf: ({ G }) => (G.vencedor ? { winner: G.vencedor, vencedores: [G.vencedor], pontos: G.fichas } : undefined),
  playerView: ({ G, playerID }) => {
    const mao: Record<string, Carta[]> = {};
    for (const p of Object.keys(G.mao)) mao[p] = p === playerID ? G.mao[p] : G.mao[p].map(() => oculta);
    return { ...G, mao };
  },
};
