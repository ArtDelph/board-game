import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { BARALHO, DUPLAS, pontos, type Tipo } from './cartas';
import { QuintalGame, MINIMO, type QuintalState } from './game';

const de = (t: Tipo) => BARALHO.flatMap((c, i) => (c.tipo === t ? [i] : []));

const candidatos = (G: QuintalState, ctx: any, p: string): Cand[][] => {
  if (G.fase === 'comprar') return [[['comprarMonte'], ['pegarDescarte', 0], ['pegarDescarte', 1]], [['passar']]];
  if (G.fase === 'escolher') return [[0, 1].flatMap((i) => [['ficar', i, 0], ['ficar', i, 1]])];
  const mao = G.maos[p];
  const duplas = mao.flatMap((a, i) => mao.slice(i + 1).flatMap((b) => (BARALHO[a].tipo === BARALHO[b].tipo && (DUPLAS as readonly string[]).includes(BARALHO[a].tipo)
    ? [0, 1, ...ctx.playOrder].map((alvo) => ['baixar', a, b, alvo]) : [])));
  return [[['parar'], ['ultimaChance']], duplas, [['passar']]];
};

describe('quintal', () => {
  it('baralho tem 56 cartas', () => expect(BARALHO).toHaveLength(56));

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(QuintalGame, 3, 's', { meta: 'x' })).toEqual([]);
  });

  it('partidas completas terminam sem travar nem perder cartas', () => {
    for (const n of [2, 3, 4]) for (const seed of ['a', 'b', 'c', 'd']) {
      const r = jogar({
        game: QuintalGame, n, seed, candidatos,
        checar: (G: QuintalState, ctx) => {
          if (ctx.gameover) return;
          const todas = [...G.monte, ...G.compra, ...G.descartes.flat(), ...Object.values(G.maos).flat(), ...Object.values(G.mesas).flat()];
          expect(todas.length).toBe(56);
          expect(new Set(todas).size).toBe(56);
        },
        visao: (v: QuintalState, G: QuintalState, p) => {
          expect(v.monte.every((c) => c === -1)).toBe(true);
          for (const [q, m] of Object.entries(v.maos)) if (q !== p) expect(m.every((c) => c === -1)).toBe(true);
          expect(v.monte.length).toBe(G.monte.length);
        },
      });
      expect(r.ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });

  const armar = (rival: number[]) => cena(QuintalGame, 2, (G: QuintalState) => {
    G.maos = { '0': de('gude').slice(0, 5), '1': rival };
    G.mesas = { '0': [], '1': [] };
    G.fase = 'jogar';
  });

  it('última chance: quem chamou e continua na frente leva pontos e cor', () => {
    const c = armar([]);
    expect(pontos(c.G.maos['0'])).toBeGreaterThanOrEqual(MINIMO);
    expect(c.j('0', 'ultimaChance')).toBe(true);
    c.j('1', 'comprarMonte'); c.j('1', 'ficar', 0, 0); c.j('1', 'passar');
    expect(c.G.resumo.chamada.venceu).toBe(true);
    expect(c.G.resumo.ganho['0']).toBe(9 + 1);
  });

  it('última chance perdida: quem chamou leva só o bônus de cor', () => {
    const rival = de('pena');
    const c = armar(rival);
    c.j('0', 'ultimaChance'); c.j('1', 'comprarMonte'); c.j('1', 'ficar', 0, 0); c.j('1', 'passar');
    expect(c.G.resumo.chamada.venceu).toBe(false);
    expect(c.G.resumo.ganho['0']).toBe(1);
    expect(c.G.resumo.ganho['1']).toBeGreaterThanOrEqual(14);
  });

  it('monte vazio sem chamada: rodada sem pontos', () => {
    const c = cena(QuintalGame, 2, (G: QuintalState) => { G.monte = []; });
    expect(c.j('0', 'pegarDescarte', 0)).toBe(true);
    expect(c.j('0', 'passar')).toBe(true);
    expect(c.G.rodada).toBe(2);
    expect(c.G.resumo.ganho).toEqual({ '0': 0, '1': 0 });
    expect(c.ctx.currentPlayer).toBe('1');
  });
});
