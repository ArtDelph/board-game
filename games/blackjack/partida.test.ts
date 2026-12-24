import { describe, it, expect } from 'vitest';
import { BlackjackGame } from './game';
import { jogar, malformados, mesa, type Partida } from '../_teste/util';

const base = (n: number, seed: string, setup: any): Partida => ({
  game: BlackjackGame, n, seed, setup, limite: 20000,
  candidatos: (G, _c, p, r) => [
    [['apostar', G.minAposta + r.int(Math.max(1, (G.fichas[p] ?? 0) - G.minAposta + 1))], ['pedir'], ['parar'], ['dobrar'], ['dividir']],
    [['proxima']],
  ],
  checar: (G) => {
    const fora = [...G.sapato, ...G.banca, ...Object.values<any>(G.maos).flat().flatMap((h: any) => h.c)];
    expect(fora.length).toBeLessThanOrEqual(312);
    const conta: Record<string, number> = {};
    for (const c of fora) conta[c] = (conta[c] ?? 0) + 1;
    expect(Math.max(0, ...Object.values(conta))).toBeLessThanOrEqual(6);
    expect(Math.min(...Object.values<number>(G.fichas))).toBeGreaterThanOrEqual(0);
  },
  visao: (v, G) => {
    expect(v.sapato).toEqual([]);
    if (G.fase === 'jogando') expect(v.banca[1]).toBe('x');
  },
  ilegais: (G, ctx) => {
    const p = ctx.playOrder[0];
    return G.fase === 'apostas' ? [[p, 'apostar', G.minAposta - 1], [p, 'apostar', 10_000_000], [p, 'pedir']] : [[p, 'apostar', G.minAposta]];
  },
});

describe('blackjack: partidas inteiras', () => {
  for (const n of [1, 3, 6]) for (const setup of [{ fichas: 1000, minAposta: 10, rodadas: 5 }, { fichas: 100, minAposta: 50, rodadas: 0 }]) it(`${n} jogadores ${JSON.stringify(setup)}`, () => {
    for (let k = 0; k < 4; k++) {
      const { G, ctx } = jogar(base(n, `bj-${k}`, setup));
      if (setup.rodadas) expect(G.rodada).toBeLessThanOrEqual(setup.rodadas);
      expect(ctx.gameover.winner).toBeDefined();
    }
  });
  it('encerrar termina a partida sem limite de rodadas', () => {
    const m = mesa(BlackjackGame, 2, 's');
    const res = m.mover(m.inicial, '1', ['encerrar']);
    expect(res.s.ctx.gameover).toBeTruthy();
  });
  // apostar/pedir/dobrar/dividir nao tem client:false e compra() nao usa random: o navegador roda a jogada
  // sobre o sapato vazio do playerView, monta um sapato SEM embaralhar e mostra cartas falsas ate o servidor responder.
  it('o navegador nao inventa cartas na previsao otimista', () => {
    const m = mesa(BlackjackGame, 1, 'prev');
    const real = m.mover(m.inicial, '0', ['apostar', 10]).s.G;
    const previsto = m.prever(m.inicial, '0', ['apostar', 10]).G;
    expect(previsto.banca.filter((c: string) => c !== 'x')).toEqual(previsto.banca.length ? [real.banca[0]] : []);
  });
  it('argumentos malformados nao lancam excecao', () => expect(malformados(BlackjackGame, 4, 's')).toEqual([]));
});
