import { describe, it, expect } from 'vitest';
import { cabe } from '../types';
import { meta } from './meta';
import { EscopaGame, opcoes } from './game';
import { jogar, malformados, semRepetir, type Partida } from '../_teste/util';

const base = (n: number, seed: string, alvo: number): Partida => ({
  game: EscopaGame, n, seed, setup: { alvo }, limite: 20000,
  candidatos: (G, _c, p) => [(G.maos[p] as string[]).flatMap((c) => {
    const ops = opcoes(G.mesa, c);
    return ops.length ? ops.map((o) => ['jogar', c, o]) : [['jogar', c, []]];
  }), [['continuar']]],
  checar: (G) => {
    const todas = [...Object.values<any>(G.maos).flat(), ...G.mesa, ...G.monte, ...G.capt.flat()];
    expect(semRepetir(todas)).toBe(true);
    expect(todas.length).toBe(40);
  },
  visao: (v, _G, p) => {
    for (const q of Object.keys(v.maos)) if (q !== p) expect(v.maos[q].every((c: string) => c === 'x')).toBe(true);
    expect(v.monte.every((c: string) => c === 'x')).toBe(true);
  },
  ilegais: (_G, ctx) => [[ctx.currentPlayer, 'jogar', 'x', []]],
});

describe('escopa: partidas inteiras', () => {
  for (const n of [2, 4]) for (const alvo of [1, 11]) it(`${n} jogadores alvo=${alvo}`, () => {
    for (let k = 0; k < 5; k++) {
      const { G, ctx } = jogar(base(n, `esc-${k}`, alvo));
      expect(Math.max(...G.placar)).toBeGreaterThanOrEqual(alvo);
      expect(ctx.gameover.vencedores).toHaveLength(n / 2);
    }
  });
  // docs: so 2 ou 4. O servidor recusa pela lista meta.numeros (server/jogos.ts).
  it('so aceita 2 ou 4 jogadores', () => expect([1, 2, 3, 4, 5].filter((n) => cabe(meta, n))).toEqual([2, 4]));
  it('argumentos malformados nao lancam excecao', () => expect(malformados(EscopaGame, 4, 's')).toEqual([]));
});
