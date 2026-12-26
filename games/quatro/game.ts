import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

export const COLUNAS = 7, LINHAS = 6;
export interface QuatroState {
  /** Linha 0 é a de cima; '' = vazio. */
  casas: string[];
  ultima: number | null;
  /** Casas que formaram a linha vencedora. */
  linha: number[];
}

/** Casas em linha (4 ou mais) que passam por `i`, ou []. */
export function linhaDe(casas: string[], i: number): number[] {
  const dono = casas[i];
  if (!dono) return [];
  const l0 = Math.floor(i / COLUNAS), c0 = i % COLUNAS;
  for (const [dl, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const seq = [i];
    for (const s of [1, -1]) {
      for (let k = 1; ; k++) {
        const l = l0 + dl * k * s, c = c0 + dc * k * s;
        if (l < 0 || l >= LINHAS || c < 0 || c >= COLUNAS || casas[l * COLUNAS + c] !== dono) break;
        seq.push(l * COLUNAS + c);
      }
    }
    if (seq.length >= 4) return seq;
  }
  return [];
}

export const QuatroGame: Game<QuatroState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: () => ({ casas: Array(COLUNAS * LINHAS).fill(''), ultima: null, linha: [] }),
  turn: { minMoves: 1, maxMoves: 1 },
  moves: {
    soltar: ({ G, ctx }, col: unknown) => {
      if (!Number.isInteger(col) || (col as number) < 0 || (col as number) >= COLUNAS) return INVALID_MOVE;
      let l = LINHAS - 1;
      while (l >= 0 && G.casas[l * COLUNAS + (col as number)]) l--;
      if (l < 0) return INVALID_MOVE;
      const i = l * COLUNAS + (col as number);
      G.casas[i] = ctx.currentPlayer;
      G.ultima = i;
      G.linha = linhaDe(G.casas, i);
    },
  },
  endIf: ({ G, ctx }) => {
    if (G.linha.length) return { winner: G.casas[G.linha[0]] ?? ctx.currentPlayer };
    return G.casas.every(Boolean) ? { draw: true } : undefined;
  },
};
