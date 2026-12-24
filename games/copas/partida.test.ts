import { describe, it, expect } from 'vitest';
import { CopasGame } from './game';
import { argsNoLog, jogar, malformados, mesa, semRepetir, type Cand, type Partida } from '../_teste/util';

const base = (seed: string, pontos: number): Partida => ({
  game: CopasGame, n: 4, seed, setup: { pontos }, limite: 20000,
  candidatos: (G, _c, p, r) => {
    const mao = G.maos[p] as string[];
    const tres = r.mistura(mao).slice(0, 3);
    const c: Cand[] = G.etapa === 'passe' ? [['passar', tres]] : mao.map((x) => ['jogar', x]);
    return [c, [['continuar']]];
  },
  checar: (G) => {
    if (G.etapa === 'passe') expect([...Object.values<any>(G.maos).flat(), ...Object.values<any>(G.passe).flat()]).toHaveLength(52);
    const todas = [...Object.values<any>(G.maos).flat(), ...Object.values<any>(G.passe).flat(), ...(G.fechada ? [] : G.vaza.map((j: any) => j.c))];
    expect(semRepetir(todas)).toBe(true);
    expect(todas.length).toBe(52 - G.vazas * 4);
  },
  visao: (v, _G, p) => {
    for (const campo of ['maos', 'passe', 'recebidas']) for (const q of Object.keys(v[campo])) if (q !== p) expect(v[campo][q].every((c: string) => c === 'x')).toBe(true);
  },
  ilegais: (G, ctx) => [[ctx.currentPlayer, 'jogar', 'x'], [ctx.currentPlayer, 'passar', [G.maos[ctx.currentPlayer][0]]]],
});

describe('copas: partidas inteiras', () => {
  for (const pts of [20, 100]) it(`pontos=${pts}`, () => {
    for (let k = 0; k < 5; k++) {
      const { G, ctx } = jogar(base(`copas-${k}`, pts));
      expect(Math.max(...Object.values<number>(G.total))).toBeGreaterThanOrEqual(pts);
      expect(G.total[ctx.gameover.winner]).toBe(Math.min(...Object.values<number>(G.total)));
    }
  });
  // VAZAMENTO: o historico enviado aos outros leva as 3 cartas passadas (falta redact: true em game.ts).
  it('historico nao conta as cartas do passe', () => {
    const m = mesa(CopasGame, 4, 's');
    const p = m.inicial.ctx.currentPlayer;
    expect(argsNoLog(CopasGame, m.inicial, p, ['passar', m.inicial.G.maos[p].slice(0, 3)], String((Number(p) + 1) % 4))).toBeNull();
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(CopasGame, 4, 's')).toEqual([]));
});
