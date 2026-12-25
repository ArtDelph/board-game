import { describe, it, expect } from 'vitest';
import { MochilaoGame, posses, type MochilaoState } from './game';
import { CASAS, TOTAL } from './tabuleiro';
import { jogar, malformados, mesa, type Cand, type Partida } from '../_teste/util';

const todas = CASAS.map((_, i) => i);
const cands = (G: MochilaoState, ctx: any, p: string): Cand[][] => {
  if (G.oferta) return [[['responder', true], ['responder', false]]];
  const trocas: Cand[] = ctx.playOrder.filter((q: string) => q !== p).flatMap((q: string) => posses(G, q).slice(0, 2).map((i) => ['propor', q, posses(G, p).slice(0, 1), [i], 10]));
  const obras: Cand[] = todas.map((i) => ['melhorar', i]);
  if (G.etapa === 'rolar') return [[['rolar'], ...trocas.slice(0, 1)]];
  if (G.etapa === 'escolher') return [[['viajar', 0], ['viajar', 1], ['viajar', 2]]];
  if (G.etapa === 'carona') return [todas.map((i) => ['pegarCarona', i])];
  if (G.etapa === 'comprar') return [[['comprar']], [['recusar']]];
  if (G.etapa === 'divida') return [todas.map((i) => ['vender', i])];
  return [obras, [['encerrarVez']]];
};
const base = (n: number, seed: string, rodadas: number): Partida => ({
  game: MochilaoGame, n, seed, setup: { rodadas }, candidatos: cands as any, limite: 30000,
  checar: (G: MochilaoState, ctx) => {
    for (const p of ctx.playOrder) {
      expect(G.casa[p]).toBeGreaterThanOrEqual(0);
      expect(G.casa[p]).toBeLessThan(TOTAL);
      if (G.saldo[p] < 0) expect([G.etapa, ctx.currentPlayer]).toEqual(['divida', p]);
      if (G.fora.includes(p)) expect(posses(G, p)).toEqual([]);
    }
    G.nivel.forEach((v, i) => { if (v) expect(G.dono[i]).not.toBeNull(); });
  },
  visao: (v: MochilaoState) => expect(v.baralho).toEqual([]),
  ilegais: (G: MochilaoState, ctx) => (G.etapa === 'rolar' && !G.oferta ? [[ctx.currentPlayer, 'viajar', 0], [ctx.currentPlayer, 'encerrarVez'], [ctx.currentPlayer, 'responder', true]] : []),
});

describe('mochilão: partidas inteiras', () => {
  for (const n of [2, 3, 4, 5, 6]) it(`${n} jogadores`, () => {
    for (let k = 0; k < 6; k++) {
      const { G, ctx } = jogar(base(n, `mo-${k}`, k % 2 ? 60 : 15));
      expect(G.rodada).toBeLessThanOrEqual(G.limite);
      expect(ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });
  it('a troca passa bens e dinheiro, e quem propôs não aceita por outro', () => {
    const m = mesa(MochilaoGame, 2, 't');
    let s = { ...m.inicial, G: { ...m.inicial.G, dono: CASAS.map((_, i) => (i === 1 ? '0' : i === 2 ? '1' : null)) } };
    s = m.mover(s, '0', ['propor', '1', [1], [2], 50]).s;
    expect(m.mover(s, '0', ['responder', true]).ok).toBe(false);
    expect(m.mover(s, '0', ['rolar']).ok).toBe(false);
    s = m.mover(s, '1', ['responder', true]).s;
    expect([s.G.dono[1], s.G.dono[2], s.G.saldo]).toEqual(['1', '0', { 0: 850, 1: 950 }]);
    expect(m.mover(s, '1', ['rolar']).ok).toBe(false);
    expect(m.mover(s, '0', ['rolar']).ok).toBe(true);
  });
  it('argumentos malformados não lançam exceção', () => expect(malformados(MochilaoGame, 4, 's')).toEqual([]));
});
