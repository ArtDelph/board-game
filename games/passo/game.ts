import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Feira de abacaxis: pague uma ficha para passar o abacaxi adiante ou fique com ele. Vence o menor total.
export const MENOR = 3, MAIOR = 35, RETIRADAS = 9;
export const fichasIniciais = (n: number) => (n >= 7 ? 7 : n === 6 ? 9 : 11);
export interface PassoState {
  /** Secreto: o playerView entrega vazio. */
  monte: number[];
  /** Cartas ainda no monte. */
  resta: number;
  /** Carta virada (null = acabou). */
  carta: number | null;
  naCarta: number;
  cartas: Record<string, number[]>;
  /** null = fichas de outra pessoa, escondidas até o fim. */
  fichas: Record<string, number | null>;
  ultima: { p: string; pegou: number | null; fichas: number } | null;
}

/** Cartas que valem pontos: numa sequência, só a menor. */
export const contam = (cartas: number[]) => cartas.filter((c) => !cartas.includes(c - 1));
export const somaCartas = (cartas: number[]) => contam(cartas).reduce((a, b) => a + b, 0);
export const total = (cartas: number[], fichas: number) => somaCartas(cartas) - fichas;
export function menores(G: PassoState) {
  const t = Object.keys(G.cartas).map((p) => [p, total(G.cartas[p], G.fichas[p]!)] as const);
  const min = Math.min(...t.map((x) => x[1]));
  return t.filter((x) => x[1] === min).map((x) => x[0]);
}

type C = { G: PassoState; ctx: Ctx; events: { endTurn: () => void } };

export const PassoGame: Game<PassoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const monte = random.Shuffle(Array.from({ length: MAIOR - MENOR + 1 }, (_, i) => MENOR + i)).slice(RETIRADAS);
    const carta = monte.pop()!;
    return {
      monte, resta: monte.length, carta, naCarta: 0, ultima: null,
      cartas: Object.fromEntries(ctx.playOrder.map((p) => [p, [] as number[]])),
      fichas: Object.fromEntries(ctx.playOrder.map((p) => [p, fichasIniciais(ctx.numPlayers)])),
    };
  },
  moves: {
    pagar: {
      client: false,
      move: ({ G, ctx, events }: C) => {
        const p = ctx.currentPlayer;
        if (G.carta === null || !G.fichas[p]) return INVALID_MOVE;
        G.fichas[p]! -= 1;
        G.naCarta += 1;
        G.ultima = { p, pegou: null, fichas: 0 };
        events.endTurn();
      },
    },
    pegar: {
      client: false,
      move: ({ G, ctx }: C) => {
        const p = ctx.currentPlayer;
        if (G.carta === null) return INVALID_MOVE;
        G.cartas[p] = [...G.cartas[p], G.carta].sort((a, b) => a - b);
        G.fichas[p]! += G.naCarta;
        G.ultima = { p, pegou: G.carta, fichas: G.naCarta };
        G.naCarta = 0;
        G.carta = G.monte.pop() ?? null;
        G.resta = G.monte.length;
      },
    },
  },
  playerView: ({ G, ctx, playerID }) => ({
    ...G,
    monte: [],
    fichas: ctx.gameover ? G.fichas : Object.fromEntries(Object.entries(G.fichas).map(([p, v]) => [p, p === playerID ? v : null])),
  }),
  endIf: ({ G }) => (G.carta === null ? { vencedores: menores(G) } : undefined),
};
