import { describe, it, expect } from 'vitest';
import { PoquerGame } from './game';
import { jogar, malformados, mesa, semRepetir, rng, ativos, type Partida } from '../_teste/util';

const base = (n: number, seed: string, fichas: number, maosPorNivel: number): Partida => ({
  game: PoquerGame, n, seed, setup: { fichas, maosPorNivel }, limite: 20000,
  candidatos: (G, _c, p, r) => {
    const teto = (G.ap[p] ?? 0) + (G.fichas[p] ?? 0);
    const alvo = G.atual + G.minRaise + r.int(Math.max(1, G.atual + 100));
    return [r.r() < 0.7 ? [['passar'], ['pagar']] : [['apostar', Math.min(alvo, teto)], ['allin'], ['desistir']],
      [['passar'], ['pagar'], ['apostar', teto], ['allin'], ['desistir']], [['continuar']]];
  },
  checar: (G) => {
    const naMesa = G.etapa === 'apostas' ? Object.values<number>(G.total).reduce((a, b) => a + b, 0) : 0;
    expect(Object.values<number>(G.fichas).reduce((a, b) => a + b, 0) + naMesa).toBe(n * fichas);
    expect(Math.min(...Object.values<number>(G.fichas))).toBeGreaterThanOrEqual(0);
    expect(semRepetir([...Object.values<any>(G.maos).flat(), ...G.comunitarias, ...G.baralho])).toBe(true);
    expect(G.comunitarias.length).toBeLessThanOrEqual(5);
  },
  visao: (v, G, p) => {
    for (const q of Object.keys(v.maos)) if (q !== p && !G.revelar.includes(q)) expect(v.maos[q].every((c: string) => c === 'x')).toBe(true);
    expect(v.baralho).toEqual([]);
  },
  ilegais: (G, ctx) => [[ctx.currentPlayer, 'apostar', -5], [ctx.currentPlayer, 'apostar', 10_000_000], [String((Number(ctx.currentPlayer) + 1) % n), 'desistir']],
});

describe('poquer: partidas inteiras', () => {
  for (const n of [2, 3, 6, 8]) for (const [fichas, niv] of [[200, 1], [1000, 5]]) it(`${n} jogadores fichas=${fichas}`, () => {
    for (let k = 0; k < 4; k++) {
      const { G, ctx } = jogar(base(n, `poq-${k}`, fichas, niv));
      expect(G.fichas[ctx.gameover.winner]).toBe(n * fichas);
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(PoquerGame, 4, 's')).toEqual([]));
});
