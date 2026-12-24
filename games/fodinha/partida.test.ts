import { describe, it, expect } from 'vitest';
import { FodinhaGame } from './game';
import { jogar, malformados, semRepetir, type Partida } from '../_teste/util';

const base = (n: number, seed: string, vidas: number): Partida => ({
  game: FodinhaGame, n, seed, setup: { vidas }, limite: 20000,
  candidatos: (G, _c, p) => [[
    ...Array.from({ length: G.n + 1 }, (_, i) => ['apostar', i]),
    ...((G.maos[p] ?? []) as string[]).map((c) => ['jogar', c]),
  ], [['continuar']]],
  checar: (G) => {
    const todas = [...Object.values<any>(G.maos).flat(), ...(G.fechada ? [] : G.vaza.map((j: any) => j.c)), G.vira];
    expect(semRepetir(todas)).toBe(true);
    for (const v of Object.values<number>(G.vidas)) expect(v).toBeGreaterThanOrEqual(0);
  },
  visao: (v, G, p) => {
    for (const q of Object.keys(v.maos)) {
      const escondida = G.maos[q].length === 0 || v.maos[q].every((c: string) => c === 'x');
      if (G.n !== 1 && q !== p) expect(escondida).toBe(true);
      if (G.n === 1 && (q === p || p === null)) expect(escondida).toBe(true);
    }
  },
  ilegais: (G, ctx) => [[ctx.currentPlayer, 'apostar', G.n + 1], [ctx.currentPlayer, 'apostar', -1]],
});

describe('fodinha: partidas inteiras', () => {
  for (const n of [2, 3, 5, 8]) for (const vidas of [1, 5]) it(`${n} jogadores vidas=${vidas}`, () => {
    for (let k = 0; k < 5; k++) {
      const { ctx } = jogar(base(n, `fod-${k}`, vidas));
      expect(ctx.gameover.winner !== undefined || ctx.gameover.draw).toBe(true);
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(FodinhaGame, 4, 's')).toEqual([]));
});
