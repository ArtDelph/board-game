import { describe, expect, it } from 'vitest';
import { maiorGrupo } from './asia';
import { baralhoDe } from './cartas';
import { partidaAleatoria } from './simular';

describe('pacote Asia (cartas)', () => {
  it('aves só entram quando ligado', () => {
    expect(baralhoDe({}).some((id) => id.startsWith('a'))).toBe(false);
    expect(baralhoDe({ asia: true }).filter((id) => id.startsWith('a'))).toHaveLength(18);
  });
  it('maior grupo conta só vizinhas ligadas', () => {
    const v = (ave: string) => ({ ave, ovos: 0, guardada: 0, sob: 0 });
    // a3 e a13 não são estrela: solo (s) e plataforma (p)
    const j = { mapa: { f: [v('a3'), v('a13'), v('a1')], c: [v('a2')], a: [] } } as never;
    expect(maiorGrupo(j, 's').sort()).toEqual(['a2', 'a3']);
  });
  for (const n of [1, 3]) {
    it(`partidas com todos os pacotes, ${n} jogador(es)`, () => {
      for (let s = 1; s <= 40; s++) expect(partidaAleatoria(n, s * 15485863 + n, { asia: true, europa: true, oceania: true }).fim).toBeTruthy();
    }, 120000);
  }
});
