import { describe, it, expect } from 'vitest';
import { SkullGame } from './game';
import { argsNoLog, jogar, malformados, mesa, type Partida } from '../_teste/util';

const base = (n: number, seed: string): Partida => ({
  game: SkullGame, n, seed, limite: 5000,
  candidatos: (G, ctx, p, r) => {
    const total = ctx.playOrder.reduce((s: number, q: string) => s + G.pilha[q].length, 0);
    const colocar = [['colocar', 'r'], ['colocar', 'c']];
    const apostas = Array.from({ length: total }, (_, i) => ['apostar', i + 1]).slice(G.aposta, G.aposta + 2);
    const outras = [['passar'], ...ctx.playOrder.map((q: string) => ['revelar', q]), ['descartar', 'r'], ['descartar', 'c'], ['continuar']];
    return [r.r() < 0.7 ? [...colocar, ...outras] : [...apostas, ...outras], [...colocar, ...apostas, ...outras]];
  },
  checar: (G, ctx) => {
    for (const q of ctx.playOrder) {
      expect(G.discos[q].length).toBeLessThanOrEqual(4);
      expect(G.discos[q].filter((d: string) => d === 'c').length).toBeLessThanOrEqual(1);
      // durante a rodada, mao + pilha sao os discos do jogador
      if (G.etapa === 'colocar' || G.etapa === 'apostar') expect([...G.mao[q], ...G.pilha[q]].sort()).toEqual([...G.discos[q]].sort());
    }
  },
  visao: (v, G, p) => {
    for (const q of Object.keys(v.discos)) if (q !== p) {
      expect([...v.discos[q], ...v.mao[q]].every((d: string) => d === 'x')).toBe(true);
      const n = v.pilha[q].length;
      v.pilha[q].forEach((d: string, i: number) => { if (i < n - G.reveladas[q]) expect(d).toBe('x'); });
    }
  },
  ilegais: (G, ctx) => [[ctx.currentPlayer, 'apostar', 0], [ctx.currentPlayer, 'apostar', 99], [String((Number(ctx.currentPlayer) + 1) % ctx.numPlayers), 'colocar', 'r']],
});

describe('skull: partidas inteiras', () => {
  for (const n of [3, 4, 6]) it(`${n} jogadores`, () => {
    for (let k = 0; k < 15; k++) {
      const { G, ctx } = jogar(base(n, `sk-${k}`));
      const w = ctx.gameover.winner;
      expect(G.pontos[w] >= 2 || ctx.playOrder.filter((q: string) => G.discos[q].length).length === 1).toBe(true);
    }
  });
  // VAZAMENTO: o historico enviado aos outros leva o argumento da jogada (falta redact: true em game.ts).
  it('historico nao conta que disco foi colocado', () => {
    const m = mesa(SkullGame, 3, 's');
    expect(argsNoLog(SkullGame, m.inicial, '0', ['colocar', 'c'], '1')).toBeNull();
  });
  it('historico nao conta que disco foi descartado na perda', () => {
    const m = mesa(SkullGame, 3, 's');
    const G = { ...m.inicial.G, etapa: 'perda', apostador: '0' };
    expect(argsNoLog(SkullGame, { ...m.inicial, G }, '0', ['descartar', 'c'], '1')).toBeNull();
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(SkullGame, 4, 's')).toEqual([]));
});
