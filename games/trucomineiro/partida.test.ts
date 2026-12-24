import { describe, it, expect } from 'vitest';
import { TrucoMineiroGame } from './game';
import { jogar, malformados, semRepetir, type Cand, type Partida } from '../_teste/util';

const cands = (G: any, _ctx: any, p: string): Cand[][] => {
  const mao = G.maos[p] as any[];
  return [[...mao.map((_, i) => ['jogar', i]), ...mao.map((_, i) => ['jogar', i, true]),
    ['truco'], ['aceitar'], ['aumentar'], ['correr'], ['aceitarDez'], ['correrDez']], [['continuar']]];
};
const chave = (c: any) => `${c.naipe}_${c.valor}`;
const base = (n: number, seed: string, setup?: unknown): Partida => ({
  game: TrucoMineiroGame, n, seed, setup, candidatos: cands,
  checar: (G) => expect(semRepetir([...Object.values<any>(G.maos).flat(), ...G.mesa.map((j: any) => j.carta)].map(chave))).toBe(true),
  visao: (v, G, p) => {
    const t = (q: string) => (G.n === 4 ? Number(q) % 2 : Number(q));
    for (const q of Object.keys(v.maos)) {
      const podeVer = q === p || (G.etapa === 'dez' && p !== null && G.dezTime === t(p) && t(q) === G.dezTime);
      if (!podeVer) expect(v.maos[q].every((c: any) => c === null)).toBe(true);
    }
    for (const j of v.mesa) if (j.coberta && j.p !== p) expect(j.carta).toBeNull();
  },
  ilegais: (G) => [[String((Number(G.vez) + 1) % G.n), 'jogar', 0], [G.vez, 'jogar', 7]],
});

describe('truco mineiro: partidas inteiras', () => {
  for (const n of [2, 3, 4]) for (const dez of [true, false]) {
    it(`${n} jogadores dez=${dez}`, () => {
      for (let k = 0; k < 6; k++) {
        const { G } = jogar(base(n, `tm-${k}`, { dez }));
        expect(Math.max(...G.pontos)).toBeGreaterThanOrEqual(12);
      }
    });
  }
  it('argumentos malformados nao lancam excecao', () => expect(malformados(TrucoMineiroGame, 4, 's')).toEqual([]));
});
