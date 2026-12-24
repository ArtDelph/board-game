import { describe, it, expect } from 'vitest';
import { SuecaGame } from './game';
import { jogar, malformados, semRepetir, type Partida } from '../_teste/util';

const base = (seed: string, vitorias: number): Partida => ({
  game: SuecaGame, n: 4, seed, setup: { vitorias },
  candidatos: (G, _c, p) => [(G.maos[p] as string[]).map((c) => ['jogar', c]), [['continuar']]],
  checar: (G) => {
    const todas = [...Object.values<any>(G.maos).flat(), ...(G.fechada ? [] : G.vaza.map((j: any) => j.c))];
    expect(semRepetir(todas)).toBe(true);
    expect(todas.length).toBe(40 - G.vazas * 4);
    expect(G.pontos[0] + G.pontos[1]).toBeLessThanOrEqual(120);
    if (G.etapa === 'fim') expect(G.pontos[0] + G.pontos[1]).toBe(120);
  },
  visao: (v, _G, p) => { for (const q of Object.keys(v.maos)) if (q !== p) expect(v.maos[q].every((c: string) => c === 'x')).toBe(true); },
  ilegais: (G, ctx) => [[ctx.currentPlayer, 'jogar', 'x'], [ctx.currentPlayer, 'jogar', G.maos[String((Number(ctx.currentPlayer) + 1) % 4)][0] ?? 'x']],
});

describe('sueca: partidas inteiras', () => {
  for (const v of [1, 4]) it(`vitorias=${v}`, () => {
    for (let k = 0; k < 8; k++) {
      const { G, ctx } = jogar(base(`sueca-${k}`, v));
      expect(Math.max(...G.placar)).toBeGreaterThanOrEqual(v);
      expect(ctx.gameover.vencedores).toHaveLength(2);
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(SuecaGame, 4, 's')).toEqual([]));
});
