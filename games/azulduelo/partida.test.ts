import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand } from '../_teste/util';
import { AzulDueloGame, FICHAS, PLACAS, VAZIA, bonusFinal, cabe, fichasCobrem, girar, pontosDaPeca, vagas, type AzulDueloState } from './game';

const casas = (...i: number[]) => Array.from({ length: 36 }, (_, k) => (i.includes(k) ? 0 : VAZIA));

describe('azulduelo', () => {
  it('componentes: 18 placas, 20 fichas, giro volta em 4', () => {
    expect(PLACAS.length).toBe(18);
    expect(FICHAS.length).toBe(20);
    expect(girar([0, 1, 2, 3], 1)).toEqual([2, 0, 3, 1]);
    expect(girar([0, 1, 2, 3], 4)).toEqual([0, 1, 2, 3]);
  });
  it('pontuação, fichas e bônus', () => {
    expect(pontosDaPeca(casas(14), 14)).toBe(1);
    expect(pontosDaPeca(casas(13, 14, 8), 14)).toBe(4);
    expect(fichasCobrem([0, 1], 0, 1)).toBe(true);
    expect(fichasCobrem([4, 5, 6], 0, 1)).toBe(true);
    expect(fichasCobrem([0], 0, 1)).toBe(false);
    expect(bonusFinal(casas(0, 7, 14, 21, 28, 35))).toBe(10);
  });
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(AzulDueloGame, 2, 's')).toEqual([]);
  });
  it('partidas simuladas terminam e conservam os 65 ladrilhos', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const fim = jogar({
        game: AzulDueloGame, n: 2, seed, limite: 2000,
        candidatos: (G: AzulDueloState, _ctx, p) => {
          const j = G.jog[p];
          const pos = j.domo.flatMap((x, i) => (x ? [] : [i]));
          if (G.fase === 'inicio') return [pos.map((s): Cand => ['pegarPlaca', 0, s, 0])];
          if (G.fase === 'domo') {
            const f = j.linhas[G.linha];
            const cols = f.cor === null ? [] : vagas(j, G.linha, f.cor);
            return [f.n === G.linha + 1 ? cols.map((c): Cand => ['assentar', c, []]) : [['assentar', -1, []]]];
          }
          if (G.compradas) return [G.compradas.olhando ? pos.map((s): Cand => ['ficarCom', 0, s, 1]) : [['olhar']]];
          const linhas = (cor: number) => [0, 1, 2, 3, 4, 5].filter((l) => cabe(j, l, cor));
          const boas: Cand[] = [
            ...pos.flatMap((s): Cand[] => (G.vitrine.length ? [['pegarPlaca', 0, s, 2]] : [])),
            ...G.fabricas.flatMap((x, i) => [...new Set(x.sol)].flatMap((c) => linhas(c).map((l): Cand => ['sol', i, c, l]))),
            ...G.fabricas.flatMap((x) => x.lua.flatMap((s) => (s.length ? linhas(s[s.length - 1]).map((l): Cand => ['lua', s[s.length - 1], l]) : []))),
            ...[0, 1, 2, 3].map((i): Cand => ['ficha', i]),
          ];
          const resto: Cand[] = [
            ...G.fabricas.flatMap((x, i) => [...new Set(x.sol)].map((c): Cand => ['sol', i, c, -1])),
            ...G.fabricas.flatMap((x) => x.lua.flatMap((s) => (s.length ? [['lua', s[s.length - 1], -1] as Cand] : []))),
            ['comprar'],
          ];
          return [boas, resto];
        },
        checar: (G: AzulDueloState) => {
          const total = G.saco.length + G.torre.length
            + G.fabricas.reduce((s, f) => s + f.sol.length + f.lua.flat().length, 0)
            + Object.values(G.jog).reduce((s, j) => s + j.linhas.reduce((a, f) => a + f.n, 0) + j.quebrados.length + j.postos.filter((x) => x !== VAZIA && x < 5).length, 0);
          expect(total).toBe(65);
        },
        visao: (v: AzulDueloState) => expect(v.saco.every((c) => c === -1)).toBe(true),
      });
      expect(fim.ctx.gameover).toBeTruthy();
    }
  });
});
