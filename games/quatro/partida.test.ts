import { describe, expect, it } from 'vitest';
import { cena, malformados } from '../_teste/util';
import { QuatroGame } from './game';

const jogar = (cols: number[]) => {
  const c = cena(QuatroGame, 2);
  for (const col of cols) c.j(c.ctx.currentPlayer, 'soltar', col);
  return c;
};

describe('quatro em linha', () => {
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(QuatroGame, 2, 's')).toEqual([]);
  });
  it('vence na horizontal, vertical e diagonal', () => {
    expect(jogar([0, 0, 1, 1, 2, 2, 3]).ctx.gameover).toEqual({ winner: '0' });
    expect(jogar([0, 1, 0, 1, 0, 1, 0]).ctx.gameover).toEqual({ winner: '0' });
    expect(jogar([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]).ctx.gameover).toEqual({ winner: '0' });
  });
  it('coluna cheia é recusada', () => {
    const c = jogar([0, 0, 0, 0, 0, 0]);
    expect(c.j(c.ctx.currentPlayer, 'soltar', 0)).toBe(false);
  });
});
