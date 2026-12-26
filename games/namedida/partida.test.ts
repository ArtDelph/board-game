import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cena } from '../_teste/util';
import { NaMedidaGame, PROPORCAO, erro, meio, nota, type NaMedidaState } from './game';
import { ITENS } from './itens';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

function iniciar(n: number, setup?: unknown) {
  const c = cena(NaMedidaGame, n, undefined, setup);
  expect(c.j('0', 'comecar')).toBe(true);
  return c;
}

describe('na medida', () => {
  it('erro é proporcional e a nota segue as faixas', () => {
    expect(erro(50, 100)).toBe(erro(200, 100));
    expect([1.1, 1.25, 1.6, 1.7].map((f) => nota(100 * f, 100))).toEqual([3, 2, 1, 0]);
    expect(meio([100, 400])).toBeCloseTo(200);
    expect(meio([1, 3, 100])).toBeCloseTo(3);
  });
  it('o par cabe na tela e a resposta cabe na régua', () => {
    for (let i = 0; i < 40; i++) {
      const c = cena(NaMedidaGame, 2, undefined, undefined, `s${i}`);
      c.j('0', 'comecar');
      const G = c.G as NaMedidaState;
      const real = ITENS[G.alvo].cm;
      expect(G.ref).not.toBe(G.alvo);
      expect(erro(real, ITENS[G.ref].cm)).toBeLessThanOrEqual(PROPORCAO);
      expect(real).toBeGreaterThan(G.min);
      expect(real).toBeLessThan(G.max);
    }
  });
  it('duelo esconde os palpites e dá ponto a quem chegou mais perto', () => {
    const c = iniciar(3, { modo: 'duelo', rodadas: 3 });
    const real = ITENS[c.G.alvo].cm;
    expect(c.j('0', 'fechar', c.G.max * 2)).toBe(false);
    expect(c.j('0', 'fechar', real)).toBe(true);
    const v = NaMedidaGame.playerView!({ G: c.G, ctx: c.ctx, playerID: '1' }) as NaMedidaState;
    expect(v.palpites).toEqual({});
    c.j('1', 'fechar', c.G.min);
    c.j('2', 'fechar', c.G.max);
    expect(c.G.fase).toBe('resultado');
    expect(c.G.pontos).toEqual({ '0': 2, '1': 0, '2': 0 });
  });
  it('em equipe vai até o fim com o meio das opiniões', () => {
    const c = iniciar(2, { rodadas: 3 });
    for (let i = 0; i < 3; i++) {
      const real = ITENS[c.G.alvo].cm;
      c.j('0', 'fechar', real);
      c.j('1', 'fechar', real);
      expect(c.G.resposta).toBeCloseTo(real);
      expect(c.j('0', 'proxima')).toBe(true);
    }
    expect(c.G.fase).toBe('fim');
    expect(c.G.total).toBe(9);
  });
});
