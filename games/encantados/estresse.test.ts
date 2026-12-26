import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { CARTAS, EncantadosGame, vidaMax, type EncantadosState } from './game';

const candidatos = (G: EncantadosState, ctx: any, p: string, r: Rng): Cand[][] => {
  if (G.fase === 'recuo') return [p === G.clareira ? [['recuar', true], ['recuar', false]] : []];
  if (p !== ctx.currentPlayer) return [];
  if (G.fase === 'rolar') return [r.r() < 0.6 ? [['rolar', G.dados.flatMap((_, i) => (r.r() < 0.4 ? [i] : []))]] : [], [['resolver']], [['rolar']]];
  return [[0, 1, 2].map((i) => ['comprar', i]), r.r() < 0.2 ? [['renovar']] : [], [['passar']]];
};
const TOTAL = Object.values(CARTAS).reduce((s, c) => s + (c.fica ? 1 : 2), 0);

describe('encantados estresse', () => {
  it.each([2, 3, 4, 5, 6])('%i pessoas: termina, cartas se conservam, baralho escondido', (n) => {
    for (const seed of SEMENTES) jogar({
      game: EncantadosGame, n, seed, candidatos,
      // `[[]]` é uma rolagem válida (não segura nenhum dado).
      ilegais: lixo(['rolar', 'comprar', 'recuar'], [], { rolar: '[[]]' }),
      checar: (G: EncantadosState) => {
        expect(G.baralho.length + G.descarte.length + G.mercado.length + Object.values(G.bichos).flatMap((b) => b.poderes).length).toBe(TOTAL);
        for (const b of Object.values(G.bichos)) {
          expect(b.vida).toBeGreaterThanOrEqual(0);
          expect(b.vida).toBeLessThanOrEqual(vidaMax(b));
          expect(b.axe).toBeGreaterThanOrEqual(0);
          expect(b.fama).toBeGreaterThanOrEqual(0);
        }
        if (G.clareira !== null) expect(G.bichos[G.clareira].vida).toBeGreaterThan(0);
      },
      visao: (v: EncantadosState) => { expect(v.baralho).toEqual([]); expect(v.descarte).toEqual([]); },
    });
  });
  it('lixo no começo', () => expect(malformados(EncantadosGame, 4, 's')).toEqual([]));
});
