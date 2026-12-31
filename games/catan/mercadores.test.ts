import { describe, expect, it } from 'vitest';
import { cena } from '../_teste/util';
import { CatanGame, lerConfig } from './game';
import { geoDe, type Estado } from './estado';
import * as MB from './mercadores';
import * as R from './regras';

const mesa = (setup: Record<string, unknown>, ajuste?: (G: Estado) => void) =>
  cena(CatanGame, 3, (G: Estado) => { G.fase = 'acao'; G.inicio = null; G.p1 = '0'; G.turno = 5; ajuste?.(G); }, setup);
const tb = (cenario: string) => ({ expansao: 'mercadores', cenario });

describe('mercadores e barbaros', () => {
  it('config: meta por cenario, capitao soma 1, 5-6 cai no base', () => {
    expect(lerConfig(tb('caravanas'), 4).meta).toBe(12);
    expect(lerConfig({ ...tb('rios'), portosFortes: true }, 3).meta).toBe(11);
    expect(lerConfig(tb('pesca'), 5).expansao).toBe('base');
  });

  it('caravanas: construir abre votacao, o lance poe o camelo e so entao a vez passa', () => {
    let v = -1;
    const c = mesa(tb('caravanas'), (G) => {
      const g = geoDe(G);
      const e = 0;
      G.pa[e] = { p: '0', k: 'estrada' };
      v = g.arestas[e].a;
      G.pv[v] = { p: '0', k: 'vila' };
      G.jog['0'].res = { trigo: 2, ferro: 3, la: 1 };
      G.jog['1'].res = { la: 1 };
    });
    expect(c.j('0', 'construir', 'cidade', v)).toBe(true);
    expect(c.j('0', 'passar')).toBe(true);
    expect(c.G.fase).toBe('voto');
    expect(c.ctx.currentPlayer).toBe('0');
    const [a, b] = [...MB.vagasCamelo(c.G).keys()];
    expect(c.j('1', 'votar', {}, a)).toBe(false); // fora da ordem
    expect(c.j('0', 'votar', {}, a)).toBe(true);
    expect(c.j('1', 'votar', { la: 1 }, b)).toBe(true);
    expect(c.j('2', 'votar', {}, a)).toBe(true);
    expect(c.G.camelos![b]).toBeDefined();
    expect(c.G.fase).toBe('encerrar');
    expect(c.ctx.currentPlayer).toBe('0');
    expect(c.j('0', 'passar')).toBe(true);
    expect(c.ctx.currentPlayer).toBe('1');
  });

  it('pesca: gastar peixe tira a onca e paga sem troco; a botina sobe a meta', () => {
    const c = mesa(tb('pesca'), (G) => {
      G.onca = 0;
      G.peixes!.maos['0'] = [3, 2];
    });
    expect(c.j('0', 'usarPeixe', 'onca', [0])).toBe(true);
    expect(c.G.onca).toBe(-1);
    expect(c.G.peixes!.maos['0']).toEqual([2]);
    expect(c.j('0', 'usarPeixe', 'carta', [0])).toBe(false);
    const G: Estado = structuredClone(c.G);
    G.bota = '1';
    expect(MB.metaDe(G, '1')).toBe(11);
  });

  it('rios: ponte so no local proprio, rende 3 moedas e nao aceita estrada', () => {
    let e = -1;
    const c = mesa(tb('rios'), (G) => {
      e = G.pontes![0];
      G.pv[geoDe(G).arestas[e].a] = { p: '0', k: 'vila' };
      G.jog['0'].res = { barro: 3, madeira: 2 };
    });
    expect(R.podeEstrada(c.G, '0', e)).toBe(false);
    expect(c.j('0', 'ponte', e)).toBe(true);
    expect(c.G.moedas!['0']).toBe(3);
    expect(MB.pontosExtra(c.G, '0')).toBe(1);
    expect(MB.pontosExtra(c.G, '1')).toBe(-2);
  });

  it('capitao dos portos: 3 pontos em porto valem 2', () => {
    const c = mesa({ portosFortes: true });
    const G: Estado = structuredClone(c.G);
    const g = geoDe(G);
    G.pv[g.arestas[G.portos[0].e].a] = { p: '0', k: 'cidade' };
    MB.atualizarMestre(G);
    expect(G.mestre).toBeNull();
    G.pv[g.arestas[G.portos[1].e].a] = { p: '0', k: 'vila' };
    MB.atualizarMestre(G);
    expect(G.mestre).toBe('0');
    expect(MB.pontosExtra(G, '0')).toBe(2);
  });
});
