import { describe, expect, it } from 'vitest';
import { jogar } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { NA_MAO, QuitutesGame, RODADAS, type QuitutesState } from './game';

describe('quitutes estresse', () => {
  it.each([2, 3, 4, 5])('%i pessoas: cartas se conservam, nada vaza', (n) => {
    for (const seed of SEMENTES) {
      const r = jogar({
        game: QuitutesGame, n, seed,
        candidatos: (G: QuitutesState, _ctx, p, rr) => [G.escolhas[p] === undefined || rr.r() < 0.2 ? G.maos[p].map((c) => ['escolher', c]) : []],
        ilegais: lixo(['escolher']),
        checar: (G: QuitutesState, ctx) => {
          if (ctx.gameover) return;
          const todas = [...Object.values(G.maos).flat(), ...Object.values(G.mesas).flat()];
          expect(todas).toHaveLength(n * NA_MAO[n]);
          expect(new Set(todas).size).toBe(todas.length);
        },
        visao: (v: QuitutesState, G: QuitutesState, p) => {
          for (const [q, mao] of Object.entries(v.maos)) if (q !== p) expect(mao).toEqual(G.maos[q].map(() => -1));
          for (const [q, c] of Object.entries(v.escolhas)) if (q !== p) expect(c).toBe(-1);
        },
      });
      expect(r.G.resumo.rodada).toBe(RODADAS);
    }
  });
});
