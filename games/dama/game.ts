import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { aplicar, fim, inicial, legais, type Estado, type Lance } from './regras';

// Jogador '0' = brancas, '1' = pretas.
export const DamaGame: Game<Estado> = {
  name: meta.id,
  minPlayers: 2,
  maxPlayers: 2,
  setup: () => inicial(),
  turn: { minMoves: 1, maxMoves: 1 },
  moves: {
    // `caminho` (casas de pouso) e obrigatorio quando ha trajetos que capturam pecas diferentes.
    mover: ({ G }, de: number, para: number, caminho?: number[]) => {
      let ms = legais(G).filter((l) => l.de === de && l.caminho[l.caminho.length - 1] === para);
      if (caminho !== undefined) ms = ms.filter((l) => String(l.caminho) === String(caminho));
      const m = ms[0];
      const capturadas = (l: Lance) => String([...l.capt].sort((a, b) => a - b));
      return m && ms.every((l) => capturadas(l) === capturadas(m)) ? aplicar(G, m) : INVALID_MOVE;
    },
  },
  endIf: ({ G }) => {
    const f = fim(G);
    if (!f) return;
    return f.tipo === 'vitoria' ? { winner: f.vencedor === 'w' ? '0' : '1' } : { draw: true };
  },
};
