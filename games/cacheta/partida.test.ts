import { describe, it, expect } from 'vitest';
import { CachetaGame } from './game';
import { candidatosRummy, jogar, malformados, type Partida } from '../_teste/util';

const base = (n: number, seed: string, curinga: string): Partida => ({
  game: CachetaGame, n, seed, setup: { curinga }, limite: 20000,
  candidatos: (G, _c, p, r) => candidatosRummy(G, p, r),
  checar: (G) => {
    const todas = [...Object.values<any>(G.maos).flat(), ...G.monte, ...G.descarte, ...(G.vira ? [G.vira] : [])];
    expect(todas.length).toBe((52 + (curinga === 'joker' ? 2 : 0)) * (n >= 5 ? 2 : 1));
  },
  visao: (v, G, p) => {
    if (!G.vencedor) for (const q of Object.keys(v.maos)) if (q !== p) expect(v.maos[q].every((c: string) => c === 'x')).toBe(true);
    expect(v.monte.every((c: string) => c === 'x')).toBe(true);
  },
  ilegais: (_G, ctx) => [[ctx.currentPlayer, 'descartar', 'x'], [ctx.currentPlayer, 'bater', 'x']],
});

describe('cacheta: partidas inteiras', () => {
  for (const n of [2, 4, 6]) for (const curinga of ['nenhum', 'joker', 'vira']) it(`${n} jogadores curinga=${curinga}`, () => {
    for (let k = 0; k < 3; k++) {
      const { ctx, G } = jogar(base(n, `cac-${k}`, curinga));
      expect(ctx.gameover.winner).toBe(G.vencedor);
      expect(G.maos[G.vencedor!]).toHaveLength(9);
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(CachetaGame, 4, 's')).toEqual([]));
});
