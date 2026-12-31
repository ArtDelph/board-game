import { describe, expect, it } from 'vitest';
import { cena, malformados } from '../_teste/util';
import { CatanGame } from './game';
import { geoDe, type Estado } from './estado';
import * as R from './regras';

const setup = (cenario: string) => ({ expansao: 'mar', cenario });

describe('navegadores: entrada', () => {
  it('argumentos malformados nao quebram', () => {
    expect(malformados(CatanGame, 3, 'lixo', setup('neblina'))).toEqual([]);
  });
});

describe('navegadores: regras', () => {
  const mesa = () => cena(CatanGame, 3, (G: Estado) => { G.fase = 'acao'; G.inicio = null; G.p1 = '0'; G.turno = 3; }, setup('arquipelago'));

  /** Vila no litoral e a aresta de mar ao lado. */
  function litoral(G: Estado) {
    const g = geoDe(G);
    for (const v of R.vilasPossiveis(G, '0', true)) {
      const e = g.verts[v].arestas.find((x) => R.arestaDeMar(G, x) && !R.juntoAoPirata(G, x));
      if (e !== undefined) return { v, e };
    }
    throw new Error('sem litoral');
  }

  it('navio liga a vila; estrada e navio so se emendam numa construcao', () => {
    const G: Estado = structuredClone(mesa().G);
    const { v, e } = litoral(G);
    G.pv[v] = { p: '0', k: 'vila' };
    expect(R.podeNavio(G, '0', e)).toBe(true);
    G.pa[e] = { p: '0', k: 'navio' };
    const g = geoDe(G);
    const w = g.arestas[e].a === v ? g.arestas[e].b : g.arestas[e].a;
    const terra = g.verts[w].arestas.find((x) => x !== e && R.arestaDeTerra(G, x));
    if (terra !== undefined) expect(R.liga(G, '0', terra, 'estrada')).toBe(false);
  });

  it('navio recem-feito nao move; na vez seguinte move um so', () => {
    const c = mesa();
    const G: Estado = c.G;
    const { v, e } = litoral(G);
    G.pv[v] = { p: '0', k: 'vila' };
    G.pa[e] = { p: '0', k: 'navio' };
    G.novos = [e];
    expect(R.naviosMoveis(G, '0')).toEqual([]);
    G.novos = [];
    expect(R.naviosMoveis(G, '0')).toEqual([e]);
    expect(R.destinosDoNavio(G, '0', e)).not.toContain(e);
  });

  it('pirata bloqueia e rouba de quem tem navio', () => {
    const c = mesa();
    const G: Estado = c.G;
    const { e } = litoral(G);
    const mar = geoDe(G).arestas[e].hexes.find((h) => G.tiles[h].t === 'mar')!;
    G.pa[e] = { p: '1', k: 'navio' };
    G.jog['1'].res = { la: 1 };
    G.fase = 'onca';
    G.volta = 'acao';
    const p = c.ctx.currentPlayer;
    if (p === '1') return;
    expect(c.j(p, 'moverOnca', mar)).toBe(false);
    expect(c.j(p, 'moverOnca', mar, '1')).toBe(true);
    expect(c.G.pirata).toBe(mar);
    expect(c.G.jog[p].res.la).toBe(1);
    expect(R.juntoAoPirata(c.G, e)).toBe(true);
  });

  it('garimpo: quem produz escolhe; ilha nova vale bonus', () => {
    const c = mesa();
    const G: Estado = structuredClone(c.G);
    const h = G.tiles.findIndex((t) => t.t === 'serra');
    G.tiles[h].t = 'ouro';
    G.tiles[h].n = 4;
    G.tiles.forEach((t, i) => i !== h && t.n === 4 && (t.n = 0));
    G.pv[geoDe(G).hexes[h].v[0]] = { p: '0', k: 'cidade' };
    G.fase = 'acao';
    R.producao(G, 4);
    expect(G.fase).toBe('ouro');
    expect(G.ouro['0']).toBe(2);
    G.premios['0'] = [1];
    expect(R.pontos(G, '0')).toBe(4);
  });
});
