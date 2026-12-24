import { describe, it, expect } from 'vitest';
import { LoveLetterGame, exigencia, obrigatorio, type LoveState } from './game';
import { cartasDoBaralho, copias, numeros, fichasParaVencer } from './cartas';
import { jogar, malformados, todos, type Cand, type Partida } from '../_teste/util';

export const cands = (G: LoveState, ctx: any, p: string): Cand[][] => {
  if (G.etapa === 'bispo') return [[['responderBispo', true], ['responderBispo', false]]];
  if (G.etapa === 'fim') return [[['continuar']]];
  if (p !== G.vez) return [[]];
  const c: Cand[] = [];
  for (const carta of new Set(G.mao[p])) {
    if (carta === 'x') continue;
    const e = exigencia(G, ctx, p, carta);
    const obr = obrigatorio(G, e);
    for (const alvos of todos(e.alvos).filter((a) => a.length >= e.min && a.length <= e.max && (!obr || a.includes(obr)))) {
      for (const numero of e.numero ? numeros(ctx.numPlayers) : [undefined]) c.push(['jogar', carta, { alvos, numero, ver: alvos[0] }]);
    }
  }
  return [c];
};
const tamanho = (n: number) => cartasDoBaralho(n).reduce((s, id) => s + copias(id, n), 0);

const base = (n: number, seed: string): Partida => ({
  game: LoveLetterGame, n, seed, candidatos: cands as any,
  checar: (G: LoveState) => {
    const todas = [...G.baralho, ...G.abertas, ...(G.queimada ? [G.queimada] : []), ...Object.values(G.mao).flat(), ...Object.values(G.descarte).flat()];
    expect(todas).toHaveLength(tamanho(n));
    expect(todas).not.toContain(undefined);
    if (G.etapa === 'jogar') expect(G.mao[G.vez]).toHaveLength(2);
  },
  visao: (v: LoveState, G: LoveState, p) => {
    for (const q of Object.keys(v.mao)) if (q !== p) {
      if (G.etapa !== 'fim') expect(v.mao[q].every((c) => c === 'x')).toBe(true);
      expect(v.segredos[q]).toEqual([]);
    }
    expect(v.baralho.every((c) => c === 'x')).toBe(true);
    expect(v.queimada === null || v.queimada === 'x').toBe(true);
  },
  ilegais: (G: LoveState, ctx) => (G.etapa === 'jogar' ? [
    [ctx.playOrder.find((q: string) => q !== G.vez)!, 'jogar', G.mao[G.vez][0]], [G.vez, 'jogar', 'x'], [G.vez, 'continuar'],
  ] : []),
});

describe('love letter: partidas inteiras', () => {
  for (const n of [2, 3, 4, 5, 8]) it(`${n} jogadores`, () => {
    for (let k = 0; k < 20; k++) {
      const { G, ctx } = jogar(base(n, `ll-${k}`));
      expect(ctx.gameover.winner).toBe(G.vencedor);
      expect(G.fichas[G.vencedor!]).toBeGreaterThanOrEqual(fichasParaVencer(n));
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(LoveLetterGame, 4, 's')).toEqual([]));
});
