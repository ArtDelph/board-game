import { describe, it, expect } from 'vitest';
import { ViraViraGame, areas, objetivo, type ViraState } from './game';
import { baralho } from './cartas';
import { jogar, malformados, todos, type Cand, type Partida } from '../_teste/util';

const cands = (G: ViraState, ctx: any, p: string): Cand[][] => {
  if (G.etapa === 'fim') return [[['continuar']]];
  const mao = G.mao[p] ?? [];
  const baixa: Cand[] = [];
  for (const v of new Set(mao.map((c) => c[0]))) {
    const idx = mao.map((c, i) => (c[0] === v ? i : -1)).filter((i) => i >= 0);
    for (const s of todos(idx)) if (s.length) baixa.push(['baixar', s]);
  }
  const ks = areas(ctx);
  const soma: Cand[] = mao.flatMap((_, i) => ks.map((k) => ['somar', i, k]));
  return [[...baixa, ...soma], [...ks.map((k) => ['pegar', k]), ['virarMao']]];
};
const base = (n: number, seed: string): Partida => ({
  game: ViraViraGame, n, seed, candidatos: cands as any, limite: 30000,
  checar: (G: ViraState) => expect(Object.values(G.mao).flat().length + Object.values(G.mesa).flat().length).toBeLessThanOrEqual(baralho(n).length),
  visao: (v: ViraState, _G, p) => { for (const q of Object.keys(v.mao)) if (q !== p) expect(v.mao[q].every((c) => c.join() === '0,0,0')).toBe(true); },
  ilegais: (G: ViraState, ctx) => (G.etapa === 'jogar' ? [[String((Number(G.vez) + 1) % ctx.numPlayers), 'virarMao'], [G.vez, 'baixar', []], [G.vez, 'baixar', [99]]] : []),
});

describe('vira-vira (dnup): partidas inteiras', () => {
  for (const n of [2, 3, 4, 5]) it(`${n} jogadores`, () => {
    for (let k = 0; k < 8; k++) {
      const { G, ctx } = jogar(base(n, `vv-${k}`));
      expect(G.fichas[ctx.gameover.winner]).toBeGreaterThanOrEqual(objetivo(n));
    }
  });
  // so cliente adulterado: pegar(k) com k que nao e texto quebra em donoDe (game.ts).
  it('argumentos malformados nao lancam excecao', () => expect(malformados(ViraViraGame, 4, 's')).toEqual([]));
});
