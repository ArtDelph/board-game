import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { lideres, opcao } from '../festa';
import { meta } from './meta';

// Colha frutas nos dados e decida: guardar o balaio ou arriscar mais. Três podres e a colheita se perde.
export const DADOS = 5, LIMITE_PODRES = 3;
/** 0 = podre. */
export const FACES = [0, 1, 1, 1, 2, 3];
export interface BalaioState {
  meta: number;
  pontos: Record<string, number>;
  /** Frutas colhidas na vez, ainda em risco. */
  balaio: number;
  podres: number;
  /** Última rolagem. */
  dados: number[];
  rolagem: number;
  /** Alguém já passou da meta: termina a volta. */
  ultima: boolean;
  /** Quem perdeu o balaio na última jogada. */
  tombo: string | null;
}
type Random = { Die: (faces: number, n: number) => number[] };
type C = { G: BalaioState; ctx: Ctx; random: Random; events: { endTurn: () => void } };

function passar(G: BalaioState, ctx: Ctx, events: C['events']) {
  G.balaio = 0;
  G.podres = 0;
  if (ctx.playOrderPos === ctx.numPlayers - 1 && G.ultima) return true;
  events.endTurn();
  return false;
}

export const BalaioGame: Game<BalaioState & { fim?: boolean }> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }, d?: unknown) => ({
    meta: opcao(d, 'meta', 40, 20, 100), pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
    balaio: 0, podres: 0, dados: [], rolagem: 0, ultima: false, tombo: null,
  }),
  moves: {
    colher: {
      client: false,
      move: ({ G, ctx, random, events }: C & { G: BalaioState & { fim?: boolean } }) => {
        if (G.fim) return INVALID_MOVE;
        G.tombo = null;
        G.dados = random.Die(6, DADOS - G.podres).map((n) => FACES[n - 1]);
        G.rolagem += 1;
        G.podres += G.dados.filter((v) => v === 0).length;
        G.balaio += G.dados.reduce((a, b) => a + b, 0);
        if (G.podres >= LIMITE_PODRES) {
          G.tombo = ctx.currentPlayer;
          if (passar(G, ctx, events)) G.fim = true;
        }
      },
    },
    guardar: ({ G, ctx, events }: C & { G: BalaioState & { fim?: boolean } }) => {
      if (G.fim || !G.balaio) return INVALID_MOVE;
      G.tombo = null;
      G.pontos[ctx.currentPlayer] += G.balaio;
      if (G.pontos[ctx.currentPlayer] >= G.meta) G.ultima = true;
      if (passar(G, ctx, events)) G.fim = true;
    },
  },
  endIf: ({ G }) => (G.fim ? { vencedores: lideres(G.pontos) } : undefined),
};
