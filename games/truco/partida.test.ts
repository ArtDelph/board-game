import { describe, it, expect } from 'vitest';
import { TrucoGame } from './game';
import { jogar, malformados, semRepetir, type Cand, type Partida } from '../_teste/util';

const cands = (G: any, _ctx: any, p: string): Cand[][] => {
  const mao = G.maos[p] as any[];
  const c: Cand[] = [...mao.map((_, i) => ['jogar', i]), ...mao.map((_, i) => ['jogar', i, true]),
    ['truco'], ['aceitar'], ['aumentar'], ['correr'], ['aceitarOnze'], ['correrOnze']];
  return [c, [['continuar']]];
};
const chave = (c: any) => `${c.naipe}_${c.valor}`;

export const base = (n: number, seed: string, setup?: unknown): Partida => ({
  game: TrucoGame, n, seed, setup, candidatos: cands,
  checar: (G) => {
    const visiveis = [...Object.values<any>(G.maos).flat(), ...G.mesa.map((j: any) => j.carta), G.vira].filter(Boolean).map(chave);
    expect(semRepetir(visiveis)).toBe(true);
  },
  visao: (v, G, p) => {
    for (const q of Object.keys(v.maos)) if (q !== p) expect(v.maos[q].every((c: any) => c === null)).toBe(true);
    for (const j of v.mesa) if (j.coberta && j.p !== p) expect(j.carta).toBeNull();
    expect(v.pontos).toEqual(G.pontos);
  },
  ilegais: (G) => {
    const fora = String((Number(G.vez) + 1) % G.n);
    return [[fora, 'jogar', 0], [G.vez, 'jogar', 7], [G.vez, 'jogar', -1], [fora, 'truco']];
  },
});

describe('truco: partidas inteiras', () => {
  for (const n of [2, 3, 4]) for (const setup of [{ manilha: 'virada', onze: true }, { manilha: 'fixa', onze: false }]) {
    it(`${n} jogadores ${JSON.stringify(setup)}`, () => {
      for (let k = 0; k < 6; k++) {
        const { ctx, G } = jogar(base(n, `truco-${k}`, setup));
        expect(Math.max(...G.pontos)).toBeGreaterThanOrEqual(12);
        expect(ctx.gameover.vencedores.length).toBe(n === 4 ? 2 : 1);
      }
    });
  }
  it('argumentos malformados nao lancam excecao', () => expect(malformados(TrucoGame, 4, 's')).toEqual([]));
});
