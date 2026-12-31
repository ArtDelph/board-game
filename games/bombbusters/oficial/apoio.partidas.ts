import { describe, expect, it } from 'vitest';
import { partida } from './apoio';
import { OFICIAIS } from './dados';

/** Uma fatia das missões, para os arquivos rodarem em paralelo. */
export function partidas(fatia: number, de: number) {
  describe(`campanha oficial: partidas ${fatia + 1}/${de}`, () => {
    for (const o of OFICIAIS.filter((_, k) => k % de === fatia)) {
      it(`missão ${o.n}: termina sem travar nem vazar e dá para vencer`, () => {
        let vitorias = 0;
        for (let n = o.min ?? 2; n <= 5; n++) {
          for (let s = 0; s < 12; s++) {
            if (partida(o.n, n, `p${o.n}-${s}`, s < 10 ? 1 : 0.6).G.fim.venceu) vitorias++;
          }
        }
        expect(vitorias).toBeGreaterThan(0);
      });
    }
  });
}
