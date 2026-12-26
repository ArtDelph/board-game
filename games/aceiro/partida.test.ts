import { describe, expect, it } from 'vitest';
import { cena } from '../_teste/util';
import { BRASILIA, CIDADES, ESTRADAS, ponto } from './mapa';
import { AceiroGame, FOCOS, SURTOS, queimar, type AceiroState } from './game';

const limpo = (G: AceiroState) => { G.focos = CIDADES.map(() => [0, 0, 0, 0]); G.reserva = [FOCOS, FOCOS, FOCOS, FOCOS]; };

describe('aceiro', () => {
  it('nenhuma estrada cruza outra', () => {
    const lado = (a: number, b: number, c: number) => {
      const p = ponto(a), q = ponto(b), r = ponto(c);
      return Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    };
    const ruins = ESTRADAS.flatMap(([a, b], i) => ESTRADAS.slice(i + 1).filter(([c, d]) =>
      ![c, d].includes(a) && ![c, d].includes(b) && lado(a, b, c) !== lado(a, b, d) && lado(c, d, a) !== lado(c, d, b)));
    expect(ruins).toEqual([]);
  });
  it('conter a última frente vence', () => {
    const c = cena(AceiroGame, 2, (G: AceiroState) => { G.contidas = [false, true, true, true]; G.papeis['0'] = 0; G.onde['0'] = BRASILIA; G.maos['0'] = [0, 1, 2, 4]; });
    expect(c.j('0', 'conter', 0)).toBe(true);
    expect(c.ctx.gameover).toMatchObject({ vitoria: true, vencedores: ['0', '1'] });
  });
  it('o 4º foco alastra em cadeia, uma vez por cidade', () => {
    const c = cena(AceiroGame, 2, (G: AceiroState) => { limpo(G); G.focos[0][0] = 3; G.focos[1][0] = 3; G.reserva[0] = FOCOS - 6; });
    const G = structuredClone(c.G) as AceiroState;
    queimar(G, 0, 0, 1);
    expect(G.surtos).toBe(2);
    expect(G.focos[4][0]).toBe(2);
    expect(G.focos[0][0]).toBe(3);
    G.surtos = SURTOS - 1;
    queimar(G, 0, 0, 1);
    expect(G.fim?.vitoria).toBe(false);
  });
  it('sem cartas para comprar, o grupo perde', () => {
    const c = cena(AceiroGame, 2, (G: AceiroState) => { G.baralho = [1]; });
    expect(c.j('0', 'encerrar')).toBe(true);
    expect(c.ctx.gameover).toMatchObject({ vitoria: false });
  });
});
