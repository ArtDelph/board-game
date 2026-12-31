import { describe, expect, it } from 'vitest';
import { TODAS, baralhoDe } from './cartas';
import { prepararMesa } from './game';
import { BONUS, METAS, ligado } from './objetivos';
import { partidaAleatoria } from './simular';
import { sorte } from './teste-apoio';

describe('pacote Europa', () => {
  it('só entra quando ligado', () => {
    expect(baralhoDe({}).some((id) => id.startsWith('e'))).toBe(false);
    expect(baralhoDe({ europa: true })).toHaveLength(TODAS.filter((a) => a.pacote === 'base' || a.pacote === 'europa').length);
    expect(METAS.filter((m) => ligado(m, { europa: true }))).toHaveLength(26);
    expect(BONUS.filter((b) => ligado(b, { europa: true })).length - BONUS.filter((b) => ligado(b, {})).length).toBe(5);
    const G = prepararMesa(['0', '1'], sorte(1));
    expect(G.metasRodada.every((m) => METAS.find((x) => x.id === m)!.pacote === undefined)).toBe(true);
  });
  for (const n of [1, 2, 4]) {
    it(`partidas completas com ${n}`, () => {
      for (let s = 1; s <= 40; s++) expect(partidaAleatoria(n, s * 104729 + n, { europa: true }).fim).toBeTruthy();
    }, 120000);
  }
});
