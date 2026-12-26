import { describe, expect, it } from 'vitest';
import { cena, malformados } from '../_teste/util';
import { BalaioGame, LIMITE_PODRES } from './game';

describe('balaio', () => {
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(BalaioGame, 3, 's', { meta: 'x' })).toEqual([]);
  });

  it('não guarda balaio vazio', () => {
    expect(cena(BalaioGame, 2).j('0', 'guardar')).toBe(false);
  });

  it('partida chega ao fim e todos jogam o mesmo número de vezes', () => {
    const c = cena(BalaioGame, 3, undefined, { meta: 20 });
    const vezes: Record<string, number> = { '0': 0, '1': 0, '2': 0 };
    let turno = 0;
    for (let k = 0; k < 500 && !c.ctx.gameover; k++) {
      const p = c.ctx.currentPlayer;
      if (c.ctx.turn !== turno) { turno = c.ctx.turn; vezes[p] += 1; }
      if (c.G.balaio >= 6) c.j(p, 'guardar'); else c.j(p, 'colher');
      expect(c.G.podres).toBeLessThan(LIMITE_PODRES);
    }
    expect(c.ctx.gameover.vencedores.length).toBeGreaterThan(0);
    expect(new Set(Object.values(vezes)).size).toBe(1);
  });
});
