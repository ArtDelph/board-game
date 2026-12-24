import { describe, it, expect } from 'vitest';
import { LivreGame, CORES_FICHA, type LivreState } from './game';
import { jogar, malformados, type Cand, type Partida } from '../_teste/util';

// Sem fim: so confere as acoes (400 aleatorias por mesa).
const base = (n: number, seed: string, curingas: boolean): Partida => {
  let passos = 0;
  return {
    game: LivreGame, n, seed, setup: { curingas }, limite: 1000,
    parar: () => passos++ >= 400,
    candidatos: (G: LivreState, ctx, p, r) => {
      const mao = G.maos[p];
      const id = () => G.pecas[r.int(G.pecas.length || 1)]?.id ?? 0;
      const c: Cand[] = [['comprar'], ['distribuir', 1 + r.int(3)], ['virarMonte', r.r() < 0.5], ['embaralhar'],
        ['baixar', mao[r.int(mao.length || 1)], r.r() < 0.5], ['devolver', mao[r.int(mao.length || 1)]], ['virar', id()], ['pegar', id()], ['aoMonte', id()],
        ['mover', id(), r.int(1200), r.int(1200)], ['ficha', CORES_FICHA[r.int(4)]], ['dado'], ['rolar', id()], ['remover', id()],
        ['pontuar', ctx.playOrder[r.int(n)], r.r() < 0.5 ? 1 : -1]];
      if (r.r() < 0.02) c.push(['recolher']);
      return [r.mistura(c).slice(0, 1), c];
    },
    checar: (G: LivreState) => {
      const cartas = [...G.monte, ...Object.values(G.maos).flat(), ...G.pecas.filter((x) => x.tipo === 'carta').map((x) => x.carta!)];
      expect(cartas).toHaveLength(curingas ? 54 : 52);
      expect(new Set(cartas).size).toBe(cartas.length);
      for (const x of G.pecas) if (x.tipo === 'carta') expect(x.x).toBeGreaterThanOrEqual(0);
      expect(new Set(G.pecas.map((x) => x.id)).size).toBe(G.pecas.length);
    },
    visao: (v: LivreState, _G, p) => {
      expect(v.monte.every((c) => c === 'x')).toBe(true);
      for (const q of Object.keys(v.maos)) if (q !== p) expect(v.maos[q].every((c) => c === 'x')).toBe(true);
      for (const x of v.pecas) if (x.tipo === 'carta' && x.virada) expect(x.carta).toBe('x');
    },
    ilegais: (_G, ctx) => [[ctx.playOrder[0], 'baixar', 'x', false], [ctx.playOrder[0], 'mover', -1, 0, 0], [ctx.playOrder[0], 'pontuar', 'toString', 1], [ctx.playOrder[0], 'distribuir', 999]],
  };
};

describe('modo livre: acoes', () => {
  for (const n of [1, 4, 8]) for (const curingas of [false, true]) it(`${n} jogadores curingas=${curingas}`, () => {
    expect(jogar(base(n, 'livre', curingas)).passos).toBe(400);
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(LivreGame, 4, 's')).toEqual([]));
});
