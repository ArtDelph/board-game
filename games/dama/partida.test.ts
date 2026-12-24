import { describe, it, expect } from 'vitest';
import { DamaGame } from './game';
import { legais } from './regras';
import { jogar, malformados, type Partida } from '../_teste/util';

const base = (seed: string): Partida => ({
  game: DamaGame, n: 2, seed, limite: 3000,
  candidatos: (G, ctx, p) => [p === ctx.currentPlayer ? legais(G).map((l) => ['mover', l.de, l.caminho[l.caminho.length - 1]]) : []],
  checar: (G) => {
    for (const c of ['w', 'b']) expect(G.tab.filter((x: string | null) => x?.toLowerCase() === c).length).toBeLessThanOrEqual(12);
    G.tab.forEach((x: string | null, i: number) => { if (x) expect(((i >> 3) + (i & 7)) % 2).toBe(1); });
  },
  ilegais: (G, ctx) => {
    const adv = G.tab.findIndex((x: string | null) => x && x.toLowerCase() !== G.vez);
    return [[ctx.currentPlayer, 'mover', 0, 0], [ctx.currentPlayer, 'mover', adv, (adv + 9) % 64]];
  },
});

describe('dama: partidas inteiras', () => {
  it('40 partidas aleatorias terminam', () => {
    for (let k = 0; k < 40; k++) {
      const { ctx } = jogar(base(`dama-${k}`));
      expect(ctx.gameover.draw || ctx.gameover.winner !== undefined).toBe(true);
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(DamaGame, 2, 's')).toEqual([]));
});
