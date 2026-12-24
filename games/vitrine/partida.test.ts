import { describe, it, expect } from 'vitest';
import { VitrineGame, type VitrineState } from './game';
import { baralho } from './regras';
import { jogar, malformados, type Cand, type Partida } from '../_teste/util';

const cands = (G: VitrineState, _ctx: any, p: string): Cand[][] => {
  if (G.etapa === 'virar') return [[['virar', true], ['virar', false]]];
  if (G.etapa === 'fim') return [[['continuar']]];
  const n = G.mao[p]?.length ?? 0;
  const mostra: Cand[] = [], contrata: Cand[] = [];
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) mostra.push(['mostrar', i, j]);
  for (const lado of ['esq', 'dir']) for (const v of [false, true]) for (let pos = 0; pos <= n; pos++) for (const d of [false, true]) contrata.push(['contratar', lado, v, pos, d]);
  return [[...mostra, ...contrata.filter((_, i) => i % 7 === 0)], contrata, mostra];
};
const base = (n: number, seed: string): Partida => ({
  game: VitrineGame, n, seed, candidatos: cands as any,
  checar: (G: VitrineState) => {
    const soma = Object.values(G.mao).flat().length + G.mesa.length + G.reserva.length + Object.values(G.capturas).reduce((a, b) => a + b, 0);
    expect(soma).toBe(n === 2 && G.rodada === 2 ? 22 : baralho(n).length);
  },
  visao: (v: VitrineState, _G, p) => {
    for (const q of Object.keys(v.mao)) if (q !== p) expect(v.mao[q].every((c) => c[0] === 0 && c[1] === 0)).toBe(true);
    expect(v.reserva).toEqual([]);
  },
  ilegais: (G: VitrineState, ctx) => (G.etapa === 'jogar' ? [[String((Number(G.vez) + 1) % ctx.numPlayers), 'mostrar', 0, 0], [G.vez, 'mostrar', 0, 99], [G.vez, 'virar', true]] : []),
});

describe('vitrine (scout): partidas inteiras', () => {
  for (const n of [2, 3, 4, 5]) it(`${n} jogadores`, () => {
    for (let k = 0; k < 8; k++) {
      const { G, ctx } = jogar(base(n, `vit-${k}`));
      expect(G.rodada).toBe(n);
      expect(ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(VitrineGame, 4, 's')).toEqual([]));
});
