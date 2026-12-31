import { describe, expect, it } from 'vitest';
import { cena, malformados } from '../_teste/util';
import { CatanGame, lerConfig } from './game';
import { geoDe, type Estado } from './estado';
import * as EX from './exploradores';

const setup = { expansao: 'exploradores', cenario: 'completo', portosFortes: true, amigavel: true };
const mesa = (ajuste: (G: Estado) => void) => cena(CatanGame, 3, (G: Estado) => { G.fase = 'movimento'; G.inicio = null; G.p1 = '0'; G.turno = 5; ajuste(G); }, setup);
const navio = (e: number, carga: EX.Peca[], p = '0') => ({ id: p === '0' ? 1 : 2, p, e, carga, mov: 4, moveu: false, veloz: false, tentou: false, pagou: false });

describe('exploradores e piratas', () => {
  it('config: metas; variantes nao se aplicam; 5-6 cai no base', () => {
    expect(lerConfig(setup, 4)).toEqual({ mapa: 'sorteado', expansao: 'exploradores', cenario: 'completo', meta: 17 });
    expect(lerConfig(setup, 5).expansao).toBe('base');
  });

  it('jogadas do jogo base sao recusadas, e argumentos tortos nao derrubam', () => {
    const c = mesa(() => {});
    expect(c.j('0', 'passar')).toBe(false);
    expect(malformados(CatanGame, 3, 'ep-mal', setup)).toEqual([]);
  });

  it('fichas de covil: 6, com o 3 e o 5 que o manual mostra', () => {
    const x = mesa(() => {}).G.ex!;
    expect([...x.fichasCovil, ...(Object.values(x.covis) as { n: number }[]).map((c) => c.n)].sort()).toEqual([3, 4, 5, 6, 8, 9]);
    expect(EX.FICHAS_COVIL).toContain(5);
  });

  it('covil: 3 tripulantes tomam o garimpo no fim do movimento', () => {
    let h = -1;
    const c = mesa((G) => {
      h = Number(Object.keys(G.ex!.oculto).find((k) => G.ex!.oculto[Number(k)] === 'ouro'));
      G.tiles[h].t = 'ouro';
      G.ex!.covis[h] = { n: 8, trip: { '1': 1 }, tomado: false };
      const e = geoDe(G).hexes[h].e[0];
      G.ex!.navios.push(navio(e, ['tripulante', 'tripulante']));
      G.ex!.estoque['0'].tripulante = 7;
      G.ex!.estoque['1'].tripulante = 8;
    });
    expect(c.j('0', 'exAtacar', 1, h)).toBe(true);
    expect(c.j('0', 'exPassar')).toBe(true);
    expect(c.G.ex!.covis[h].tomado).toBe(true);
    expect(c.G.ex!.ouro['0']).toBe(4);
    expect(EX.pontosMissao(c.G, '0') + EX.pontosMissao(c.G, '1')).toBeGreaterThanOrEqual(3);
  });

  it('covil que completa a meta vence antes de passar a vez', () => {
    let h = -1;
    const arma = (vilas: number) => mesa((G) => {
      h = Number(Object.keys(G.ex!.oculto).find((k) => G.ex!.oculto[Number(k)] === 'ouro'));
      G.tiles[h].t = 'ouro';
      G.ex!.covis[h] = { n: 8, trip: { '0': 3 }, tomado: false };
      G.ex!.navios.push(navio(geoDe(G).hexes[h].e[0], []));
      for (let v = 0; v < vilas; v++) G.pv[100 + v] = { p: '0', k: 'vila' };
    });
    const c = arma(15);
    expect(c.j('0', 'exPassar')).toBe(true);
    expect(c.G.vencedor).toBe('0');
    expect(c.ctx.currentPlayer).toBe('0');
  });

  it('recolhe o tripulante que ficou no covil tomado', () => {
    let h = -1;
    const c = mesa((G) => {
      h = Number(Object.keys(G.ex!.oculto).find((k) => G.ex!.oculto[Number(k)] === 'ouro'));
      G.tiles[h].t = 'ouro';
      G.ex!.covis[h] = { n: 8, trip: { '0': 2 }, tomado: true };
      G.ex!.navios.push(navio(geoDe(G).hexes[h].e[0], []));
    });
    expect(c.j('0', 'exRecolher', 1, h)).toBe(true);
    expect(c.G.ex!.covis[h].trip['0']).toBe(1);
    expect(c.G.ex!.navios[0].carga).toEqual(['tripulante']);
  });

  it('Conselho: entregar peixe anda na trilha e da o bonus ao lider', () => {
    const c = mesa((G) => {
      const e = geoDe(G).hexes[G.ex!.conselho].e[0];
      G.ex!.navios.push(navio(e, ['peixe']));
    });
    expect(c.j('0', 'exEntregar', 1)).toBe(true);
    expect(EX.pontosMissao(c.G, '0')).toBe(2);
  });

  it('pirata alheio cobra 1 ouro para sair de perto', () => {
    const c = mesa((G) => {
      const h = EX.locaisPirata(G).find((x) => G.tiles[x].t === 'mar')!;
      G.pirata = h;
      G.ex!.pirata = '1';
      G.ex!.navios.push(navio(geoDe(G).hexes[h].e.find((e) => EX.arestaNavio(G, e))!, []));
      G.ex!.ouro['0'] = 0;
    });
    expect(EX.destinos(c.G, c.G.ex!.navios[0]).size).toBe(0);
  });
});
