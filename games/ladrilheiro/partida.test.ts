import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand } from '../_teste/util';
import { LadrilheiroGame, MARCA, TETO_RODADAS, bonusFinal, cabe, corDaCasa, pontosDaPeca, type LadrilheiroState } from './game';

const casas = (...i: number[]) => Array.from({ length: 25 }, (_, k) => i.includes(k));

describe('ladrilheiro', () => {
  it('mosaico: cada cor uma vez por fileira e coluna', () => {
    for (let i = 0; i < 5; i++) {
      expect(new Set([0, 1, 2, 3, 4].map((c) => corDaCasa(i, c))).size).toBe(5);
      expect(new Set([0, 1, 2, 3, 4].map((l) => corDaCasa(l, i))).size).toBe(5);
    }
  });
  it('pontuação de um ladrilho e bônus finais', () => {
    expect(pontosDaPeca(casas(12), 2, 2)).toBe(1);
    expect(pontosDaPeca(casas(10, 11, 12), 2, 2)).toBe(3);
    expect(pontosDaPeca(casas(11, 12, 7), 2, 2)).toBe(4);
    expect(bonusFinal(casas(0, 1, 2, 3, 4))).toBe(2);
    expect(bonusFinal(casas(0, 5, 10, 15, 20))).toBe(7);
    expect(bonusFinal(casas(0, 6, 12, 18, 24))).toBe(10);
  });
  it('linha não repete cor do mosaico nem mistura cores', () => {
    const j = { linhas: [0, 1, 2, 3, 4].map(() => ({ cor: null as number | null, n: 0 })), mosaico: casas(0), chao: [], pontos: 0 };
    expect(cabe(j, 0, 0)).toBe(false);
    expect(cabe(j, 0, 1)).toBe(true);
    j.linhas[2] = { cor: 3, n: 1 };
    expect(cabe(j, 2, 1)).toBe(false);
    expect(cabe(j, -1, 1)).toBe(true);
  });
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(LadrilheiroGame, 3, 's')).toEqual([]);
  });
  it('partidas simuladas terminam e conservam os 100 ladrilhos', () => {
    for (const n of [2, 3, 4]) for (const seed of ['a', 'b', 'c']) {
      const fim = jogar({
        game: LadrilheiroGame, n, seed, limite: TETO_RODADAS * 80,
        candidatos: (G: LadrilheiroState, _ctx, p) => {
          const fontes: [number, number[]][] = [...G.fabricas.map((f, i): [number, number[]] => [i, f]), [-1, G.centro]];
          const todas = fontes.flatMap(([f, cs]) => [...new Set(cs)].flatMap((c) => [0, 1, 2, 3, 4, -1].map((l): [number, number, number] => [f, c, l])));
          const boas = todas.filter(([, c, l]) => l >= 0 && cabe(G.jog[p], l, c));
          return [(boas.length ? boas : todas).map((a): Cand => ['pegar', ...a])];
        },
        checar: (G: LadrilheiroState) => {
          const js = Object.values(G.jog);
          const total = G.saco.length + G.descarte.length + G.centro.length + G.fabricas.flat().length
            + js.reduce((s, j) => s + j.linhas.reduce((a, f) => a + f.n, 0) + j.chao.filter((x) => x !== MARCA).length + j.mosaico.filter(Boolean).length, 0);
          expect(total).toBe(100);
        },
        visao: (v: LadrilheiroState) => expect(v.saco.every((c) => c === -1)).toBe(true),
      });
      expect(fim.ctx.gameover).toBeTruthy();
    }
  });
});
