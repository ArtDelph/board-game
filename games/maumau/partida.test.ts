import { describe, it, expect } from 'vitest';
import { MauMauGame, jogavel } from './game';
import { jogar, malformados, type Cand, type Partida } from '../_teste/util';

const base = (n: number, seed: string, maumau: boolean): Partida => ({
  game: MauMauGame, n, seed, setup: { maumau }, limite: 20000,
  candidatos: (G, _c, p, r) => {
    const naipes = ['club', 'heart', 'spade', 'diamond'];
    const joga: Cand[] = (G.maos[p] as string[]).filter((c) => jogavel(G, c)).map((c) => ['jogar', c, naipes[r.int(4)], r.r() < 0.8]);
    return [joga, [['comprar'], ['passar']]];
  },
  checar: (G) => {
    const todas = [...Object.values<any>(G.maos).flat(), ...G.monte, ...G.descarte];
    expect(todas).toHaveLength(52);
    expect(new Set(todas).size).toBe(52);
  },
  visao: (v, _G, p) => {
    for (const q of Object.keys(v.maos)) if (q !== p) expect(v.maos[q].every((c: string) => c === 'x')).toBe(true);
    expect(v.monte.every((c: string) => c === 'x')).toBe(true);
  },
  ilegais: (_G, ctx) => [[ctx.currentPlayer, 'jogar', 'x']],
});

describe('mau-mau: partidas inteiras', () => {
  for (const n of [2, 3, 6]) for (const mm of [true, false]) it(`${n} jogadores maumau=${mm}`, () => {
    for (let k = 0; k < 6; k++) {
      const { G, ctx } = jogar(base(n, `mm-${k}`, mm));
      expect(G.maos[ctx.gameover.winner]).toHaveLength(0);
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(MauMauGame, 4, 's')).toEqual([]));
});
