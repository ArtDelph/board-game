import { describe, it, expect } from 'vitest';
import { PifeGame } from './game';
import { candidatosRummy, jogar, malformados, type Partida } from '../_teste/util';

const base = (n: number, seed: string, curinga: string, alvo: number): Partida => ({
  game: PifeGame, n, seed, setup: { curinga, alvo }, limite: 40000,
  candidatos: (G, _c, p, r) => candidatosRummy(G, p, r),
  checar: (G) => expect([...Object.values<any>(G.maos).flat(), ...G.monte, ...G.descarte]).toHaveLength(curinga === 'nenhum' ? 52 : 54),
  visao: (v, G, p) => {
    if (G.fase !== 'fimMao') for (const q of Object.keys(v.maos)) if (q !== p) expect(v.maos[q].every((c: string) => c === 'x')).toBe(true);
    expect(v.monte.every((c: string) => c === 'x')).toBe(true);
  },
  ilegais: (_G, ctx) => [[ctx.currentPlayer, 'descartar', 'x'], [ctx.currentPlayer, 'bater', 'x']],
});

describe('pife: partidas inteiras', () => {
  for (const n of [2, 3, 4]) for (const curinga of ['nenhum', 'joker', 'joker2']) it(`${n} jogadores curinga=${curinga}`, () => {
    for (let k = 0; k < 2; k++) {
      const alvo = k ? 100 : 20;
      const { G, ctx } = jogar(base(n, `pife-${k}`, curinga, alvo));
      expect(Math.max(...Object.values<number>(G.pontos))).toBeGreaterThanOrEqual(alvo);
      expect(G.pontos[ctx.gameover.winner]).toBe(Math.min(...Object.values<number>(G.pontos)));
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(PifeGame, 4, 's')).toEqual([]));
});
