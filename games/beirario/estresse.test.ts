import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { BeiraRioGame, CHAPEUS, encaixa, fronteira, xy, type BeiraRioState } from './game';
import { PECAS } from './pecas';

const candidatos = (G: BeiraRioState, _ctx: any, _p: string, r: Rng): Cand[][] => {
  const t = G.atual!;
  const lugares = fronteira(G.tab).flatMap((k) => [0, 1, 2, 3].filter((rot) => encaixa(G.tab, k, t, rot)).map((rot) => [...xy(k), rot]));
  const com = lugares.flatMap(([x, y, rot]) => PECAS[t].trechos.map((_, s) => ['jogar', x, y, rot, s]));
  const sem = lugares.map(([x, y, rot]) => ['jogar', x, y, rot, null]);
  return r.r() < 0.7 ? [com, sem] : [sem];
};

describe('beirario estresse', () => {
  it.each([2, 3, 4, 5])('%i pessoas: chapéus se conservam, monte escondido', (n) => {
    for (const seed of SEMENTES.slice(0, 3)) {
      const r = jogar({
        game: BeiraRioGame, n, seed, candidatos,
        ilegais: lixo(['jogar']),
        checar: (G: BeiraRioState, ctx) => {
          for (const p of ctx.playOrder) expect(G.reserva[p] + G.marcas.filter((m) => m.p === p).length).toBe(CHAPEUS);
        },
        visao: (v: BeiraRioState) => expect(v.monte.every((c) => c === -1)).toBe(true),
      });
      expect(r.G.marcas).toEqual([]);
      expect(Object.keys(r.G.tab).length).toBeLessThanOrEqual(PECAS.reduce((s, p) => s + p.qtd, 1));
    }
  });
  it('lixo no começo', () => expect(malformados(BeiraRioGame, 3, 's')).toEqual([]));
});
