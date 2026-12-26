import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { BILHETES, LIVRE, ROTAS } from './mapa';
import { LIVRES, POR_COR, ViacaoGame, coresPara, podeOcupar, type ViacaoState } from './game';

const candidatos = (G: ViacaoState, _ctx: any, p: string, r: Rng): Cand[][] => {
  const of = G.ofertas[p];
  if (of.length) return [[['ficar', [0, 1]], ['ficar', of.map((_, i) => i)], ...(G.inicio ? [] : [['ficar', [0]]])]];
  if (G.inicio) return [];
  const ocupar = ROTAS.flatMap((_, i) => (podeOcupar(G, p, i) ? coresPara(G.maos[p], i).map((c) => ['ocupar', i, c]) : []));
  const comprar = [-1, 0, 1, 2, 3].map((i) => ['comprar', i]);
  return [r.r() < 0.5 ? ocupar : [], comprar, ocupar, r.r() < 0.5 ? [['pedirBilhetes']] : [], [['passar']], [['pedirBilhetes']]];
};

describe('viacao estresse', () => {
  it.each([2, 3, 4, 5])('%i pessoas: cartas e bilhetes se conservam, nada vaza', (n) => {
    for (const seed of SEMENTES.slice(0, 4)) jogar({
      game: ViacaoGame, n, seed, candidatos,
      ilegais: lixo(['ficar', 'comprar', 'ocupar']),
      checar: (G: ViacaoState, ctx) => {
        const cartas = [...G.monte, ...G.descarte, ...G.vitrine, ...Object.values(G.maos).flat()];
        expect(cartas).toHaveLength(6 * POR_COR + LIVRES);
        expect(cartas.filter((c) => c === LIVRE)).toHaveLength(LIVRES);
        const bil = [...G.monteBilhetes, ...Object.values(G.bilhetes).flat(), ...Object.values(G.ofertas).flat()];
        expect([...bil].sort((a, b) => a - b)).toEqual(BILHETES.map((_, i) => i));
        for (const p of ctx.playOrder) expect(G.pecas[p]).toBeGreaterThanOrEqual(0);
      },
      visao: (v: ViacaoState, G: ViacaoState, p) => {
        expect([...v.monte, ...v.monteBilhetes].every((c) => c === -1)).toBe(true);
        for (const campo of ['maos', 'bilhetes', 'ofertas'] as const)
          for (const [q, l] of Object.entries(v[campo])) if (q !== p) expect(l).toEqual(G[campo][q].map(() => -1));
      },
    });
  });
  it('lixo no começo', () => expect(malformados(ViacaoGame, 3, 's')).toEqual([]));
});
