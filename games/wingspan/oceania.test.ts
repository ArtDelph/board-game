import { describe, expect, it } from 'vitest';
import { baralhoDe } from './cartas';
import { FILEIRA_OC, TURNOS, turnosDaRodada } from './motor';
import { bonus } from './objetivos';
import { prepararMesa } from './game';
import { partidaAleatoria } from './simular';
import { sorte } from './teste-apoio';

describe('pacote Oceania', () => {
  it('aves só entram quando ligado; quem não voa conta como grande e como miúda', () => {
    expect(baralhoDe({}).some((id) => id.startsWith('o'))).toBe(false);
    expect(baralhoDe({ oceania: true }).some((id) => id === 'o1')).toBe(true);
    expect(bonus('asas').serve!({ env: 0 } as never)).toBe(true);
    expect(bonus('miudos').serve!({ env: 0 } as never)).toBe(true);
  });
  it('tabuleiro novo e meta vazia', () => {
    expect(FILEIRA_OC.f.map((c) => c.n)).toEqual([1, 2, 2, 2, 3, 4]);
    expect(FILEIRA_OC.c.map((c) => c.n)).toEqual([1, 2, 2, 2, 3, 4]);
    const G = prepararMesa(['0', '1'], sorte(2), { oceania: true });
    G.metasRodada = ['semmeta', 'aves', 'trios', 'postas'];
    G.rodada = 1;
    expect(turnosDaRodada(G)).toBe(TURNOS[1] + 1);
  });
  for (const n of [1, 2, 5]) {
    it(`partidas completas com ${n}`, () => {
      for (let s = 1; s <= 40; s++) expect(partidaAleatoria(n, s * 1299709 + n, { oceania: true, europa: s % 2 === 0 }).fim).toBeTruthy();
    }, 120000);
  }
});
