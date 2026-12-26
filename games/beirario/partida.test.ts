import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { BeiraRioGame, CHAPEUS, encaixa, fronteira, regiao, valor, xy, type BeiraRioState, type Tab } from './game';
import { PECAS, borda, idx } from './pecas';

const p = (cod: string, r = 0) => ({ t: idx(cod), r });
const montar = (tab: Tab, atual: string, extra?: Partial<BeiraRioState>) =>
  cena(BeiraRioGame, 2, (G: BeiraRioState) => { Object.assign(G, { tab, atual: idx(atual), monte: [idx('e02'), idx('e02')], ...extra }); });

describe('beirario', () => {
  it('conjunto: 72 peças, sem lado repetido numa peça', () => {
    expect(PECAS.reduce((s, x) => s + x.qtd, 0)).toBe(72);
    for (const x of PECAS) {
      const l = x.trechos.flatMap((s) => s.lados);
      expect(new Set(l).size).toBe(l.length);
    }
  });
  it('encaixe: bordas iguais, giro e vizinho obrigatório', () => {
    const tab = { '0,0': p('r02') };
    expect(borda(idx('r02'), 1, 1)).toBe('r');
    expect(encaixa(tab, '0,1', idx('r0'), 0)).toBe(true);
    expect(encaixa(tab, '0,1', idx('r0'), 2)).toBe(false);
    expect(encaixa(tab, '1,0', idx('r0'), 3)).toBe(false);
    expect(encaixa(tab, '5,5', idx('r0'), 0)).toBe(false);
    expect(encaixa(tab, '0,0', idx('r0'), 0)).toBe(false);
  });
  it('rio fecha entre duas nascentes e pontua', () => {
    const c = montar({ '0,0': p('r0', 2), '0,1': p('r02*') }, 'r0', { marcas: [{ casa: '0,0', seg: 0, p: '1' }], reserva: { '0': 6, '1': 5 } });
    expect(c.j('0', 'jogar', 0, 2, 0, 0)).toBe(false); // região já tem chapéu
    expect(c.j('0', 'jogar', 0, 2, 0, null)).toBe(true);
    expect(c.G.pontos['1']).toBe(7);
    expect(c.G.reserva['1']).toBe(6);
    expect(c.G.marcas).toEqual([]);
  });
  it('vila: empate paga os dois; coreto conta', () => {
    const tab: Tab = { '0,0': p('v0', 1), '2,0': p('v0', 3) };
    // duas metades separadas que a faixa leste-oeste une
    const c = montar(tab, 'v13*', { marcas: [{ casa: '0,0', seg: 0, p: '0' }, { casa: '2,0', seg: 0, p: '1' }], reserva: { '0': 5, '1': 5 } });
    expect(c.j('0', 'jogar', 1, 0, 0, null)).toBe(true);
    expect(c.G.pontos).toEqual({ '0': 11, '1': 11 });
  });
  it('fim: região aberta vale 1 por peça', () => {
    const c = montar({ '0,0': p('e02') }, 'e02', { monte: [] });
    expect(c.j('0', 'jogar', 0, 1, 0, 0)).toBe(true);
    expect(c.G.fim).toBe(true);
    expect(c.G.pontos['0']).toBe(2);
    expect(valor(regiao(c.G.tab, '0,0', 0))).toBe(2);
  });
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(BeiraRioGame, 2, 's')).toEqual([]);
  });
  it('partidas simuladas de 2 a 5 terminam e conservam chapéus', () => {
    for (const n of [2, 3, 4, 5]) {
      const fim = jogar({
        game: BeiraRioGame, n, seed: 'a',
        candidatos: (G: BeiraRioState, _ctx, q) => {
          const todas: Cand[] = fronteira(G.tab).flatMap((k) => [0, 1, 2, 3].filter((r) => encaixa(G.tab, k, G.atual!, r))
            .flatMap((r): Cand[] => [null, 0, 1].map((s) => ['jogar', ...xy(k), r, s])));
          return [G.reserva[q] ? todas.filter((c) => c[4] !== null) : [], todas];
        },
        checar: (G: BeiraRioState) => {
          for (const q of Object.keys(G.reserva)) expect(G.reserva[q] + G.marcas.filter((m) => m.p === q).length).toBe(CHAPEUS);
        },
        visao: (v: BeiraRioState) => expect(v.monte.every((t) => t === -1)).toBe(true),
      });
      expect(fim.ctx.gameover).toBeTruthy();
    }
  });
});
