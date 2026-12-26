import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { BAU, COM_GEMA, NAIPES, POCOES, SETE_VENENOSO, VENENOS, type Veneno } from './content';

// Vazas com masmorra (mecânica de Shock! Knights & Poisons). Carta = 'naipe_valor'; 'x' = oculta.
export const RODADAS = 5;
export type Etapa = 'jogando' | 'bau' | 'fimRodada' | 'fim';
export type Status = 'dentro' | 'saiu' | 'choque';
export interface Jogada { p: string; c: string; oculta: boolean; gemas: number }
export interface CriptaState {
  maos: Record<string, string[]>;
  masmorra: string[];
  trunfo: string;
  bau: string[];
  bauDescarte: string[];
  /** Última carta do baú aberta nesta vaza. */
  aberta: string | null;
  abertas: number;
  /** Vaza atual (ou a última, fechada, até alguém jogar de novo). */
  vaza: Jogada[];
  fechada: boolean;
  vencedorVaza: string | null;
  status: Record<string, Status>;
  /** Venenos do baú que atingiram cada um na rodada. */
  doBau: Record<string, Veneno[]>;
  /** Setes venenosos na frente de cada um (sem antídoto). */
  setes: Record<string, string[]>;
  /** Antídotos ainda não usados. */
  pocoes: Record<string, number>;
  /** Gemas em cima do saco (perdidas num choque). */
  solto: Record<string, number>;
  /** Gemas guardadas: é o placar. */
  cofre: Record<string, number>;
  rodada: number;
  lider: string;
  /** Último a vencer uma vaza: abre a próxima rodada. */
  ultimo: string | null;
  etapa: Etapa;
}

type Embaralhar = <T>(a: T[]) => T[];
type Ctxt = { G: CriptaState; ctx: Ctx; playerID: string; random: { Shuffle: Embaralhar }; events: { endTurn: (a?: { next: string }) => void } };

export const naipeDe = (c: string) => c.split('_')[0];
export const valorDe = (c: string) => Number(c.split('_')[1]);
export const temGema = (c: string) => COM_GEMA.includes(valorDe(c));
export const cartasPorMao = (n: number) => (n === 5 ? 8 : 9);
export const baralho = (n: number) => {
  const valores = Array.from({ length: 11 }, (_, i) => i + 1).filter((v) => !(n === 3 && (v === 1 || v === 11)) && !(n === 4 && v === 11));
  return NAIPES.flatMap((s) => valores.map((v) => `${s}_${v}`));
};

export const venenosDe = (G: CriptaState, p: string): Record<Veneno, number> =>
  Object.fromEntries(VENENOS.map((v) => [v, G.doBau[p].filter((x) => x === v).length + G.setes[p].filter((c) => SETE_VENENOSO[c] === v).length])) as Record<Veneno, number>;

const emJogo = (G: CriptaState, ctx: Ctx) => ctx.playOrder.filter((p) => G.status[p] === 'dentro');
const seguinte = (ctx: Ctx, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.numPlayers];
const seguinteDentro = (G: CriptaState, ctx: Ctx, p: string) => {
  let q = p;
  for (let i = 0; i < ctx.numPlayers; i++) { q = seguinte(ctx, q); if (G.status[q] === 'dentro') return q; }
  return p;
};

/** Cartas que `p` pode jogar agora. Quem está fora joga virada, qualquer carta. */
export function jogaveis(G: CriptaState, p: string): string[] {
  const mao = G.maos[p] ?? [];
  if (G.status[p] !== 'dentro' || G.fechada) return mao;
  const primeira = G.vaza.find((j) => !j.oculta);
  if (!primeira) return mao;
  const mesmo = mao.filter((c) => naipeDe(c) === naipeDe(primeira.c));
  return mesmo.length ? mesmo : mao;
}

export function vencedorDe(vaza: Jogada[], trunfo: string): string {
  const abertas = vaza.filter((j) => !j.oculta);
  const trunfos = abertas.filter((j) => naipeDe(j.c) === naipeDe(trunfo));
  const disputa = trunfos.length ? trunfos : abertas.filter((j) => naipeDe(j.c) === naipeDe(abertas[0].c));
  return disputa.reduce((m, j) => (valorDe(j.c) > valorDe(m.c) ? j : m)).p;
}

function chocar(G: CriptaState, p: string) {
  if (G.status[p] !== 'dentro' || !Object.values(venenosDe(G, p)).some((n) => n >= 2)) return;
  G.status[p] = 'choque';
  G.solto[p] = 0;
}

/** Cada antídoto cobre um sete, de preferência do veneno que mais pesa. */
function usarPocoes(G: CriptaState, p: string) {
  while (G.pocoes[p] > 0 && G.setes[p].length) {
    const total = venenosDe(G, p);
    const pior = G.setes[p].reduce((m, c) => (total[SETE_VENENOSO[c]] > total[SETE_VENENOSO[m]] ? c : m));
    G.setes[p].splice(G.setes[p].indexOf(pior), 1);
    G.pocoes[p] -= 1;
  }
}

function abrirRodada(G: CriptaState, ctx: Ctx, embaralhar: Embaralhar) {
  const naMao = new Set(ctx.playOrder.flatMap((p) => G.maos[p] ?? []));
  const monte = embaralhar(baralho(ctx.numPlayers).filter((c) => !naMao.has(c)));
  for (const p of ctx.playOrder) {
    G.maos[p] = [...(G.maos[p] ?? []), ...monte.splice(0, cartasPorMao(ctx.numPlayers) - (G.maos[p]?.length ?? 0))];
    G.status[p] = 'dentro';
    G.doBau[p] = [];
    G.setes[p] = [];
    G.pocoes[p] = 0;
    G.solto[p] = 0;
  }
  G.trunfo = monte.shift()!;
  G.masmorra = monte;
  G.bau = embaralhar([...BAU]);
  G.bauDescarte = [];
  G.aberta = null;
  G.abertas = 0;
  G.vaza = [];
  G.fechada = false;
  G.vencedorVaza = null;
  G.etapa = 'jogando';
}

function fecharRodada(G: CriptaState, ctx: Ctx) {
  for (const p of emJogo(G, ctx)) { G.cofre[p] += G.solto[p]; G.solto[p] = 0; }
  G.lider = G.ultimo ?? G.lider;
  G.etapa = G.rodada >= RODADAS ? 'fim' : 'fimRodada';
}

/** Depois da vaza (e do baú): acaba a rodada ou passa a liderança. */
function seguirJogo(G: CriptaState, ctx: Ctx, events: Ctxt['events']) {
  const v = G.vencedorVaza!;
  G.lider = G.status[v] === 'dentro' ? v : seguinteDentro(G, ctx, v);
  const semCartas = ctx.playOrder.every((p) => G.maos[p].length === 0);
  G.etapa = 'jogando';
  if (semCartas || emJogo(G, ctx).length <= 1) {
    fecharRodada(G, ctx);
  }
  events.endTurn({ next: G.lider });
}

const sair = ({ G, ctx, playerID, events }: Ctxt) => {
  if (G.etapa !== 'jogando' || playerID !== ctx.currentPlayer || G.status[playerID] !== 'dentro') return INVALID_MOVE;
  if (G.fechada) { G.vaza = []; G.fechada = false; G.vencedorVaza = null; G.aberta = null; }
  G.status[playerID] = 'saiu';
  G.cofre[playerID] += G.solto[playerID];
  G.solto[playerID] = 0;
  // Vaza ainda sem carta aberta: quem saiu era o líder.
  if (!G.vaza.some((j) => !j.oculta)) {
    if (emJogo(G, ctx).length <= 1) { fecharRodada(G, ctx); return; }
    G.lider = seguinteDentro(G, ctx, playerID);
    events.endTurn({ next: G.lider });
  }
};

const jogar = ({ G, ctx, playerID, events }: Ctxt, carta: string) => {
  if (G.etapa !== 'jogando' || !jogaveis(G, playerID).includes(carta)) return INVALID_MOVE;
  if (G.fechada) { G.vaza = []; G.fechada = false; G.vencedorVaza = null; G.aberta = null; }
  const oculta = G.status[playerID] !== 'dentro';
  G.maos[playerID].splice(G.maos[playerID].indexOf(carta), 1);
  G.vaza.push({ p: playerID, c: carta, oculta, gemas: oculta ? (ctx.numPlayers === 3 ? 2 : 1) : temGema(carta) ? 1 : 0 });
  if (G.vaza.length < ctx.numPlayers) { events.endTurn({ next: seguinte(ctx, playerID) }); return; }

  const v = vencedorDe(G.vaza, G.trunfo);
  G.fechada = true;
  G.vencedorVaza = v;
  G.ultimo = v;
  G.abertas = 0;
  G.solto[v] += G.vaza.reduce((s, j) => s + j.gemas, 0);
  for (const j of G.vaza) {
    if (j.oculta) continue;
    if (j.c in SETE_VENENOSO) G.setes[v].push(j.c);
    if (POCOES.includes(j.c)) G.pocoes[v] += 1;
  }
  usarPocoes(G, v);
  chocar(G, v);
  if (G.status[v] !== 'dentro') { seguirJogo(G, ctx, events); return; }
  G.etapa = 'bau';
  events.endTurn({ next: v });
};

const abrir = ({ G, ctx, playerID, random, events }: Ctxt) => {
  if (G.etapa !== 'bau' || playerID !== G.vencedorVaza || G.abertas >= 3) return INVALID_MOVE;
  // O manual não diz o que fazer se o baú acabar: reembaralhamos o descarte.
  if (!G.bau.length) { G.bau = random.Shuffle(G.bauDescarte); G.bauDescarte = []; }
  const carta = G.bau.shift();
  if (!carta) return INVALID_MOVE;
  G.aberta = carta;
  G.abertas += 1;
  const [tipo, a, b] = carta.split(':');
  if (tipo === 'g') {
    for (const p of emJogo(G, ctx)) G.solto[p] += Number(p === playerID ? a : b);
    G.bauDescarte.push(carta);
  } else {
    // O veneno do baú fica na mesa até o fim da rodada.
    G.solto[playerID] += 1;
    for (const p of emJogo(G, ctx)) { G.doBau[p].push(a as Veneno); chocar(G, p); }
  }
  if (G.status[playerID] !== 'dentro' || G.abertas >= 3) seguirJogo(G, ctx, events);
};

const parar = ({ G, ctx, playerID, events }: Ctxt) => {
  if (G.etapa !== 'bau' || playerID !== G.vencedorVaza || G.abertas < 1) return INVALID_MOVE;
  seguirJogo(G, ctx, events);
};

const continuar = ({ G, ctx, random, events }: Ctxt) => {
  if (G.etapa !== 'fimRodada') return INVALID_MOVE;
  G.rodada += 1;
  abrirRodada(G, ctx, random.Shuffle);
  events.endTurn({ next: G.lider });
};

export const CriptaGame: Game<CriptaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }) => {
    const zero = () => Object.fromEntries(ctx.playOrder.map((p) => [p, 0]));
    const G = {
      maos: {}, status: {}, doBau: {}, setes: {}, pocoes: {}, solto: zero(), cofre: zero(), rodada: 1, ultimo: null,
      // Manual: começa quem tem mais alergias; no online, sorteio.
      lider: random!.Shuffle([...ctx.playOrder])[0],
    } as unknown as CriptaState;
    abrirRodada(G, ctx, random!.Shuffle);
    return G;
  },

  // redact: a carta jogada virada não pode aparecer no histórico dos outros.
  moves: { jogar: { move: jogar as any, redact: true }, sair: sair as any, abrir: { move: abrir as any, client: false }, parar: parar as any, continuar: { move: continuar as any, client: false } },

  turn: { order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(G.lider), next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers } },

  endIf: ({ G, ctx }) => {
    if (G.etapa !== 'fim') return;
    const max = Math.max(...ctx.playOrder.map((p) => G.cofre[p]));
    const vencedores = ctx.playOrder.filter((p) => G.cofre[p] === max);
    return { winner: vencedores[0], vencedores, total: G.cofre };
  },

  playerView: ({ G, ctx, playerID }) => ({
    ...G,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, cs]) => [p, p === playerID ? cs : cs.map(() => 'x')])),
    masmorra: G.masmorra.map(() => 'x'),
    bau: G.bau.map(() => 'x'),
    vaza: G.vaza.map((j) => (j.oculta && j.p !== playerID ? { ...j, c: 'x' } : j)),
    cofre: ctx.gameover ? G.cofre : Object.fromEntries(Object.entries(G.cofre).map(([p, v]) => [p, p === playerID ? v : -1])),
  }),
};
