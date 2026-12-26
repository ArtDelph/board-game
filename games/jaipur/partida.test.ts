import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, todos, type Cand } from '../_teste/util';
import { JaipurGame, LIMITE_MAO, MERCADO, MERCADORIAS, QUANTAS, placarDe, type JaipurState } from './game';

const zera = (G: JaipurState) => { for (const p of ['0', '1']) G.jog[p] = { mao: [], camelos: 0, fichas: [], bonus: [], selos: 0 }; };

describe('jaipur', () => {
  it('raras exigem 2; vender 3 dá bônus', () => {
    const m = cena(JaipurGame, 2, (G: JaipurState) => { zera(G); G.jog['0'].mao = ['ouro', 'couro', 'couro', 'couro']; });
    expect(m.j('0', 'vender', 'ouro', 1)).toBe(false);
    expect(m.j('0', 'vender', 'couro', 3)).toBe(true);
    expect(m.G.jog['0'].fichas.map((f: { v: number }) => f.v)).toEqual([4, 3, 2]);
    expect(m.G.jog['0'].bonus).toHaveLength(1);
  });
  it('troca não recebe o tipo entregue nem camelos, e respeita a mão', () => {
    const base = (G: JaipurState) => { zera(G); G.mercado = ['ouro', 'prata', 'couro', 'camelo', 'tecido']; G.jog['0'].mao = ['couro', 'couro']; G.jog['0'].camelos = 2; };
    const m = cena(JaipurGame, 2, base);
    expect(m.j('0', 'trocar', [0], [], 1)).toBe(false);
    expect(m.j('0', 'trocar', [0, 3], [], 2)).toBe(false);
    expect(m.j('0', 'trocar', [0, 2], [0], 1)).toBe(false);
    expect(m.j('0', 'trocar', [0, 1], [0], 1)).toBe(true);
    expect(m.G.jog['0'].mao).toEqual(['ouro', 'prata', 'couro']);
    expect(m.G.mercado).toHaveLength(MERCADO);
  });
  it('monte vazio fecha a rodada; o perdedor começa; 2 selos vencem', () => {
    const m = cena(JaipurGame, 2, (G: JaipurState) => { zera(G); G.monte = []; G.mercado = ['ouro', 'prata', 'couro', 'couro', 'tecido']; G.jog['0'].camelos = 1; });
    m.j('0', 'pegar', 0);
    expect(m.G.relatorio.vencedor).toBe('0');
    expect(m.G.jog['0'].selos).toBe(1);
    expect(m.ctx.currentPlayer).toBe('1');
    const n = cena(JaipurGame, 2, (G: JaipurState) => { zera(G); G.jog['0'].selos = 1; G.jog['0'].camelos = 1; G.monte = []; G.mercado = ['ouro', 'prata', 'couro', 'couro', 'tecido']; });
    n.j('0', 'pegar', 0);
    expect(n.ctx.gameover).toEqual({ winner: '0' });
  });
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(JaipurGame, 2, 's')).toEqual([]);
  });
  it('partidas simuladas terminam, conservam as cartas e não vazam', () => {
    for (let i = 0; i < 60; i++) {
      const fim = jogar({
        game: JaipurGame, n: 2, seed: 's' + i,
        candidatos: (G: JaipurState, _ctx, p) => {
          const j = G.jog[p];
          const vendas = MERCADORIAS.flatMap((m) => [1, 2, 3, 4, 5, 6, 7].map((q): Cand => ['vender', m, q]));
          const pegas = todos([0, 1, 2, 3, 4]).filter((s) => s.length >= 2 && s.length <= 3);
          const trocas = pegas.flatMap((s) => [0, 1, 2, 3].map((k): Cand => ['trocar', s, todos(j.mao.map((_, x) => x)).find((d) => d.length === s.length - k && d.every((x) => !s.some((y) => G.mercado[y] === j.mao[x]))) ?? [], k]));
          return [[...vendas, ...[0, 1, 2, 3, 4].map((x): Cand => ['pegar', x]), ['camelos']], trocas];
        },
        checar: (G: JaipurState) => {
          for (const j of Object.values(G.jog)) expect(j.mao.length).toBeLessThanOrEqual(LIMITE_MAO);
          if (G.fim) return;
          expect(G.mercado).toHaveLength(MERCADO);
          const total = G.monte.length + G.mercado.length + G.descarte.length + Object.values(G.jog).reduce((s, j) => s + j.mao.length + j.camelos, 0);
          expect(total).toBe(Object.values(QUANTAS).reduce((a, b) => a + b, 0));
        },
        visao: (v: JaipurState, G: JaipurState, p) => {
          expect(v.monte.every((c) => c === null)).toBe(true);
          for (const q of ['0', '1']) if (q !== p) {
            expect(v.jog[q].mao.every((c) => c === null)).toBe(true);
            expect(v.jog[q].camelos).toBe(Math.min(G.jog[q].camelos, 1));
            expect(v.jog[q].bonus.every((b) => b.v === 0)).toBe(true);
          }
        },
      });
      expect(fim.ctx.gameover).toBeTruthy();
    }
    expect(placarDe({ mao: [], camelos: 0, fichas: [], bonus: [], selos: 0 }, true).pontos).toBe(5);
  });
});
