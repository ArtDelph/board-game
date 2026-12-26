import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { CARTAS, EncantadosGame, META_FAMA, vidaMax } from './game';

describe('encantados', () => {
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(EncantadosGame, 3, 's')).toEqual([]);
  });

  it('partidas de 2 a 6 chegam ao fim sem quebrar invariantes', () => {
    for (let n = 2; n <= 6; n++) for (const seed of ['a', 'b', 'c']) {
      const r = jogar({
        game: EncantadosGame, n, seed,
        candidatos: (G, _ctx, _p, rng): Cand[][] => {
          if (G.fase === 'recuo') return [[['recuar', rng.r() < 0.5]]];
          if (G.fase === 'comprar') return [G.mercado.map((_: string, i: number) => ['comprar', i]), [['passar'], ['renovar']]];
          return [[['rolar', [0].filter(() => G.rolagens)], ['resolver']], [['rolar']]];
        },
        checar: (G, ctx) => {
          for (const b of Object.values<any>(G.bichos)) {
            expect(b.vida >= 0 && b.vida <= vidaMax(b)).toBe(true);
            expect(b.axe >= 0 && b.fama >= 0).toBe(true);
          }
          if (G.clareira) expect(G.bichos[G.clareira].vida).toBeGreaterThan(0);
          expect(G.bichos[ctx.currentPlayer].vida).toBeGreaterThan(0);
        },
      });
      expect(r.ctx.gameover.vencedores.length).toBe(1);
    }
  });

  it('atacado na Clareira decide; se recuar, o atacante entra', () => {
    const c = cena(EncantadosGame, 3, (G) => { G.clareira = '1'; G.rolagens = 1; G.dados = ['garra', 'garra', 'axe', 'axe', 'erva']; });
    expect(c.j('0', 'resolver')).toBe(true);
    expect(c.G.bichos['1'].vida).toBe(10);
    expect(c.j('0', 'passar')).toBe(false);
    expect(c.j('2', 'recuar', true)).toBe(false);
    expect(c.j('1', 'recuar', true)).toBe(true);
    expect(c.G.clareira).toBe('0');
    expect(c.G.bichos['0'].fama).toBe(1);
    expect(c.j('0', 'passar')).toBe(true);
    expect(c.ctx.currentPlayer).toBe('1');
  });

  it('eliminado é pulado e o atacante toma a vaga', () => {
    const c = cena(EncantadosGame, 3, (G) => { G.clareira = '1'; G.bichos['1'].vida = 1; G.rolagens = 1; G.dados = ['garra', 'axe', 'axe', 'axe', 'axe']; });
    c.j('0', 'resolver');
    expect(c.G.clareira).toBe('0');
    c.j('0', 'passar');
    expect(c.ctx.currentPlayer).toBe('2');
  });

  it('cordel dá a vitória ao bater a meta', () => {
    const c = cena(EncantadosGame, 2, (G) => { G.fase = 'comprar'; G.mercado = ['cordel']; G.bichos['0'] = { vida: 12, fama: META_FAMA - 3, axe: CARTAS.cordel.custo, poderes: [] }; });
    expect(c.j('0', 'comprar', 0)).toBe(true);
    expect(c.ctx.gameover.vencedores).toEqual(['0']);
  });
});
