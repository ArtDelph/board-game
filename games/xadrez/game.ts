import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { aplicar, fim, inicial, legais, type Estado } from './regras';

// Jogador '0' = brancas, '1' = pretas.
export const XadrezGame: Game<Estado> = {
  name: meta.id,
  minPlayers: 2,
  maxPlayers: 2,
  setup: () => inicial(),
  turn: { minMoves: 1, maxMoves: 1 },
  moves: {
    mover: ({ G }, de: number, para: number, promo?: 'Q' | 'R' | 'B' | 'N') => {
      const m = legais(G).find((l) => l.de === de && l.para === para && (!l.promo || l.promo === (promo ?? 'Q')));
      return m ? aplicar(G, m) : INVALID_MOVE;
    },
  },
  endIf: ({ G }) => {
    const f = fim(G);
    if (!f) return;
    return f.tipo === 'mate' ? { winner: f.vencedor === 'w' ? '0' : '1', motivo: f.tipo } : { draw: true, motivo: f.tipo };
  },
};
