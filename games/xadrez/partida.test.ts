import { describe, it, expect } from 'vitest';
import { XadrezGame } from './game';
import { legais } from './regras';
import { jogar, malformados, type Partida } from '../_teste/util';

const base = (seed: string): Partida => ({
  game: XadrezGame, n: 2, seed, limite: 6000,
  candidatos: (G, ctx, p) => [p === ctx.currentPlayer ? legais(G).map((l) => ['mover', l.de, l.para, l.promo]) : []],
  checar: (G) => {
    expect(G.tab.filter((x: string | null) => x === 'wK')).toHaveLength(1);
    expect(G.tab.filter((x: string | null) => x === 'bK')).toHaveLength(1);
    expect(G.tab.filter(Boolean).length).toBeLessThanOrEqual(32);
  },
  // mover casa vazia/parada e peca do adversario nunca e legal
  ilegais: (G, ctx) => {
    const adv = G.tab.findIndex((x: string | null) => x && x[0] !== G.vez);
    return [[ctx.currentPlayer, 'mover', 0, 0], [ctx.currentPlayer, 'mover', adv, (adv + 8) % 64]];
  },
});

describe('xadrez: partidas inteiras', () => {
  it('20 partidas aleatorias terminam em mate ou empate', () => {
    for (let k = 0; k < 20; k++) {
      const { ctx } = jogar(base(`xad-${k}`));
      expect(ctx.gameover.motivo).toBeDefined();
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(XadrezGame, 2, 's')).toEqual([]));
});
