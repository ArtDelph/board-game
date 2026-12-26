import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, mesa } from '../_teste/util';
import { contam, fichasIniciais, PassoGame, total } from './game';

describe('passo', () => {
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(PassoGame, 3, 's')).toEqual([]);
  });

  it('só a menor carta de cada sequência conta', () => {
    expect(contam([3, 4, 5, 10, 34, 35])).toEqual([3, 10, 34]);
    expect(total([20, 21, 22, 30], 7)).toBe(43);
  });

  it('pagar passa a vez; sem fichas tem de pegar; quem pega continua', () => {
    const c = cena(PassoGame, 3, (G) => { G.fichas['1'] = 0; });
    const carta = c.G.carta;
    expect(c.j('0', 'pagar')).toBe(true);
    expect(c.ctx.currentPlayer).toBe('1');
    expect(c.j('1', 'pagar')).toBe(false);
    expect(c.j('1', 'pegar')).toBe(true);
    expect(c.G.cartas['1']).toEqual([carta]);
    expect(c.G.fichas['1']).toBe(1);
    expect(c.ctx.currentPlayer).toBe('1');
  });

  it('esconde o monte e as fichas alheias', () => {
    const m = mesa(PassoGame, 3, 'v');
    for (const p of ['0', null]) {
      const v = m.vista(m.inicial, p);
      expect(v.monte).toEqual([]);
      expect(v.resta).toBe(23);
      expect(v.fichas).toEqual({ '0': p === '0' ? 11 : null, '1': null, '2': null });
    }
  });

  it.each([3, 5, 6, 7])('partida completa com %i jogadores', (n) => {
    const fim = jogar({
      game: PassoGame, n, seed: `p${n}`,
      candidatos: (_G, _ctx, _p, r) => (r.r() < 0.8 ? [[['pagar']], [['pegar']]] : [[['pegar']]]),
      checar: (G) => expect(Object.values(G.fichas as Record<string, number>).reduce((a, b) => a + b, G.naCarta)).toBe(n * fichasIniciais(n)),
      visao: (v, _G, p, ctx) => {
        expect(v.monte).toEqual([]);
        if (!ctx.gameover) for (const q of ctx.playOrder) if (q !== p) expect(v.fichas[q]).toBeNull();
      },
    });
    expect(Object.values(fim.G.cartas).flat()).toHaveLength(24);
    expect(fim.ctx.gameover.vencedores.length).toBeGreaterThan(0);
  });
});
