import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { TOTAL, valorDe } from './cartas';
import { AbissalGame, MAO, type AbissalState } from './game';

const candidatos = (G: AbissalState, _ctx: any, p: string, r: Rng): Cand[][] => {
  if (G.fase === 'comprar') {
    const desc = [0, 1, 2, 3, 4].map((i) => ['comprar', i]);
    return r.r() < 0.75 ? [[['comprar', -1]]] : [desc, [['comprar', -1]]];
  }
  const camadas = [G.maos[p].map((id) => ['jogar', id]), G.maos[p].map((id) => ['descartar', id])];
  return r.r() < 0.6 ? camadas : [camadas[1]];
};

describe('abissal estresse', () => {
  it('cartas se conservam, rotas só sobem, nada vaza', () => {
    for (const seed of SEMENTES) jogar({
      game: AbissalGame, n: 2, seed, candidatos,
      ilegais: lixo(['jogar', 'descartar', 'comprar']),
      checar: (G: AbissalState, ctx) => {
        const todas = [...G.monte, ...Object.values(G.maos).flat(), ...Object.values(G.rotas).flat(2), ...G.descartes.flat()];
        expect(todas.sort((a, b) => a - b)).toEqual(Array.from({ length: TOTAL }, (_, i) => i));
        for (const p of ctx.playOrder) {
          if (!G.fim) expect(G.maos[p].length).toBe(G.fase === 'comprar' && p === ctx.currentPlayer ? MAO - 1 : MAO);
          for (const r of G.rotas[p]) r.slice(1).forEach((id, i) => expect(valorDe(id) > valorDe(r[i]) || valorDe(id) + valorDe(r[i]) === 0).toBe(true));
        }
      },
      visao: (v: AbissalState, G: AbissalState, p) => {
        expect(v.monte).toEqual(G.monte.map(() => -1));
        for (const q of ['0', '1']) expect(v.maos[q]).toEqual(q === p ? G.maos[q] : G.maos[q].map(() => -1));
      },
    });
  });
  it('lixo no começo', () => expect(malformados(AbissalGame, 2, 's')).toEqual([]));
});
