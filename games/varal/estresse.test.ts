import { describe, expect, it } from 'vitest';
import { jogar, type Cand } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { BARALHO, CORES, VALORES } from './cartas';
import { DICAS, VaralGame, pontosDe, type VaralState } from './game';

const candidatos = (G: VaralState, ctx: any, p: string): Cand[][] => [[
  ...G.maos[p].flatMap((_, i) => [['pendurar', i], ['descartar', i]]),
  ...ctx.playOrder.flatMap((q: string) => [...CORES.map((c) => ['dica', q, 'cor', c]), ...VALORES.map((v) => ['dica', q, 'valor', v])]),
]];
const todas = BARALHO.map((c) => c.cor + c.valor).sort();

describe('varal estresse', () => {
  it.each([2, 3, 4, 5])('%i pessoas: as 50 cartas se conservam e nada vaza', (n) => {
    for (const seed of SEMENTES) jogar({
      game: VaralGame, n, seed, candidatos,
      ilegais: lixo(['dica', 'pendurar', 'descartar']),
      checar: (G: VaralState) => {
        const vistas = [...G.monte.map((i) => BARALHO[i]), ...G.descarte, ...Object.values(G.maos).flat(),
          ...CORES.flatMap((cor) => VALORES.slice(0, G.varal[cor]).map((valor) => ({ cor, valor })))];
        expect(vistas.map((c) => `${c.cor}${c.valor}`).sort()).toEqual(todas);
        expect(G.dicas).toBeGreaterThanOrEqual(0);
        expect(G.dicas).toBeLessThanOrEqual(DICAS);
        expect(pontosDe(G)).toBeLessThanOrEqual(25);
      },
      visao: (v: VaralState, G: VaralState, p) => {
        expect(v.monte.every((c) => c === -1)).toBe(true);
        for (const [q, m] of Object.entries(v.maos)) if (p === null || p === q) expect(m.every((c) => c.cor === null && c.valor === null)).toBe(true);
        expect(v.descarte).toEqual(G.descarte);
      },
    });
  });
});
