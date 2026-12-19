import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Fonte: dixit_pnp_rules_en.pdf. Cartas = numeros 1..TOTAL_CARTAS (assets/dixit/NN.jpeg).
export const TOTAL_CARTAS = 36;
const MAO = 6;

export type Etapa = 'pista' | 'escolher' | 'votar' | 'resultado';
export interface Mesa { carta: number; dono: string | null }
export interface DixitState {
  maos: Record<string, number[]>;
  baralho: number[];
  descarte: number[];
  etapa: Etapa;
  narrador: string;
  pista: string;
  /** Carta jogada por jogador na rodada (null no playerView para os outros). */
  jogadas: Record<string, number | null>;
  mesa: Mesa[];
  /** votante -> indice na mesa. */
  votos: Record<string, number>;
  pontos: Record<string, number>;
  /** Pontos ganhos na ultima rodada (para o resultado). */
  ganhos: Record<string, number>;
  /** Rodadas jogadas; fim quando todos foram narrador 2 vezes. */
  rodada: number;
  terminou: boolean;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: () => void; setActivePlayers: (a: { value: Record<string, string> }) => void };
type Ctxt = { G: DixitState; ctx: Ctx; playerID: string; random: Random; events: Events };

const outros = (ctx: Ctx, narr: string) => ctx.playOrder.filter((p) => p !== narr);
const stages = (ps: string[], s: string) => Object.fromEntries(ps.map((p) => [p, s]));

function comprar(G: DixitState, n: number, random: Random): number[] {
  const out: number[] = [];
  while (out.length < n) {
    if (!G.baralho.length) {
      if (!G.descarte.length) break;
      G.baralho = random.Shuffle(G.descarte);
      G.descarte = [];
    }
    out.push(G.baralho.pop()!);
  }
  return out;
}

function pontuar(G: DixitState, ctx: Ctx) {
  const outs = outros(ctx, G.narrador);
  const idxN = G.mesa.findIndex((m) => m.dono === G.narrador);
  const acertos = outs.filter((p) => G.votos[p] === idxN);
  const ganhos: Record<string, number> = Object.fromEntries(ctx.playOrder.map((p) => [p, 0]));
  if (acertos.length === 0 || acertos.length === outs.length) {
    for (const p of outs) ganhos[p] += 2;
  } else {
    ganhos[G.narrador] += 3;
    for (const p of acertos) ganhos[p] += 3;
  }
  for (const p of outs) ganhos[p] += outs.filter((q) => G.mesa[G.votos[q]]?.dono === p).length; // bonus
  for (const p of ctx.playOrder) G.pontos[p] += ganhos[p];
  G.ganhos = ganhos;
}

const dizerPista = ({ G, ctx, playerID, events }: Ctxt, carta: number, pista: string) => {
  const texto = String(pista ?? '').trim().slice(0, 80);
  if (G.etapa !== 'pista' || playerID !== G.narrador || !G.maos[playerID].includes(carta) || !texto) return INVALID_MOVE;
  G.maos[playerID] = G.maos[playerID].filter((c) => c !== carta);
  G.jogadas[playerID] = carta;
  G.pista = texto;
  G.etapa = 'escolher';
  events.setActivePlayers({ value: stages(outros(ctx, G.narrador), 'escolher') });
};

const escolherCarta = ({ G, ctx, playerID, random, events }: Ctxt, carta: number) => {
  if (G.etapa !== 'escolher' || playerID === G.narrador || G.jogadas[playerID] != null || !G.maos[playerID].includes(carta)) return INVALID_MOVE;
  G.maos[playerID] = G.maos[playerID].filter((c) => c !== carta);
  G.jogadas[playerID] = carta;
  if (ctx.playOrder.every((p) => G.jogadas[p] != null)) {
    G.mesa = random.Shuffle(ctx.playOrder.map((p) => ({ carta: G.jogadas[p]!, dono: p })));
    G.etapa = 'votar';
    events.setActivePlayers({ value: stages(outros(ctx, G.narrador), 'votar') });
  }
};

const votar = ({ G, ctx, playerID, events }: Ctxt, idx: number) => {
  if (G.etapa !== 'votar' || playerID === G.narrador || G.votos[playerID] != null) return INVALID_MOVE;
  if (!Number.isInteger(idx) || !G.mesa[idx] || G.mesa[idx].dono === playerID) return INVALID_MOVE; // nao pode votar na propria
  G.votos[playerID] = idx;
  if (outros(ctx, G.narrador).every((p) => G.votos[p] != null)) {
    pontuar(G, ctx);
    G.etapa = 'resultado';
    events.setActivePlayers({ value: stages(ctx.playOrder, 'resultado') });
  }
};

const proxima = ({ G, ctx, random, events }: Ctxt) => {
  if (G.etapa !== 'resultado') return INVALID_MOVE;
  G.descarte.push(...G.mesa.map((m) => m.carta));
  G.rodada += 1;
  if (G.rodada >= ctx.numPlayers * 2) { G.terminou = true; return; }
  for (const p of ctx.playOrder) G.maos[p].push(...comprar(G, MAO - G.maos[p].length, random));
  events.endTurn();
};

export const DixitGame: Game<DixitState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }) => {
    const baralho = random.Shuffle(Array.from({ length: TOTAL_CARTAS }, (_, i) => i + 1));
    const maos: Record<string, number[]> = {};
    const pontos: Record<string, number> = {};
    for (const p of ctx.playOrder) { maos[p] = baralho.splice(0, MAO); pontos[p] = 0; }
    return {
      maos, baralho, descarte: [], etapa: 'pista', narrador: ctx.playOrder[0], pista: '',
      jogadas: {}, mesa: [], votos: {}, pontos, ganhos: {}, rodada: 0, terminou: false,
    };
  },

  turn: {
    onBegin: ({ G, ctx, events }) => {
      G.narrador = ctx.currentPlayer;
      G.etapa = 'pista';
      G.pista = '';
      G.jogadas = {};
      G.mesa = [];
      G.votos = {};
      G.ganhos = {};
      events.setActivePlayers({ value: { [ctx.currentPlayer]: 'pista' } });
    },
    stages: {
      pista: { moves: { dizerPista: dizerPista as any } },
      escolher: { moves: { escolherCarta: escolherCarta as any } },
      votar: { moves: { votar: votar as any } },
      resultado: { moves: { proxima: proxima as any } },
    },
  },

  endIf: ({ G }) => {
    if (!G.terminou) return;
    const max = Math.max(...Object.values(G.pontos));
    const vencedores = Object.keys(G.pontos).filter((p) => G.pontos[p] === max);
    return { winner: vencedores[0], vencedores, pontos: G.pontos };
  },

  // Informacao oculta: maos alheias, baralho, cartas ainda nao reveladas e votos antes do resultado.
  playerView: ({ G, playerID }) => {
    const maos: Record<string, number[]> = {};
    for (const [p, m] of Object.entries(G.maos)) maos[p] = p === playerID ? m : m.map(() => 0);
    const jogadas: Record<string, number | null> = {};
    for (const [p, c] of Object.entries(G.jogadas)) jogadas[p] = p === playerID || G.etapa === 'resultado' ? c : null;
    const revela = G.etapa === 'resultado';
    return {
      ...G,
      maos,
      jogadas,
      baralho: G.baralho.map(() => 0),
      descarte: [],
      mesa: G.mesa.map((m) => (revela ? m : { carta: m.carta, dono: m.dono === playerID ? m.dono : null })),
      votos: revela ? G.votos : playerID && G.votos[playerID] != null ? { [playerID]: G.votos[playerID] } : {},
    };
  },
};
