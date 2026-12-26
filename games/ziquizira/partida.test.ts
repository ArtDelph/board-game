import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados } from '../_teste/util';
import { baralho, ZiquiziraGame, type ZiquiziraState } from './game';

const ajustar = (mao: (number | string)[], topo: number | null = 5) => (G: any) => {
  G.maos['0'] = mao; G.topo = topo; G.pilha = [topo ?? 1];
};

describe('ziquizira', () => {
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(ZiquiziraGame, 3, 's', { limite: 'x' })).toEqual([]);
  });

  it('menor passa, maior compra, igual joga de novo', () => {
    for (const [carta, tam, vez] of [[2, 5, '1'], [9, 6, '1'], [5, 5, '0']] as const) {
      const c = cena(ZiquiziraGame, 2, ajustar([carta, 1, 1, 1, 1, 1]));
      expect(c.j('0', 'jogar', 0)).toBe(true);
      expect([c.G.maos['0'].length, c.ctx.currentPlayer]).toEqual([tam, vez]);
    }
  });

  it('com 3 cartas entra na reta final e a mão fica escondida do dono', () => {
    const c = cena(ZiquiziraGame, 2, ajustar([1, 2, 3, 4]));
    c.j('0', 'jogar', 0);
    expect(c.G.reta['0']).toBe(true);
    const v = ZiquiziraGame.playerView!({ G: c.G, ctx: c.ctx, playerID: '0' }) as ZiquiziraState;
    expect(v.maos['0']).toEqual([null, null, null]);
  });

  it('monte vazio reembaralha a pilha', () => {
    const c = cena(ZiquiziraGame, 2, (G) => { ajustar([9, 1, 1, 1, 1])(G); G.pilha = [2, 3, 5]; G.monte = []; });
    c.j('0', 'jogar', 0);
    expect(c.G.maos['0'].length).toBe(5);
    expect(c.G.pilha).toEqual([9]);
  });

  it('quem zera pega o amuleto, os outros somam as sobras e vem nova rodada', () => {
    const c = cena(ZiquiziraGame, 2, (G) => { ajustar([1])(G); G.maos['1'] = [7, 'B']; G.amuleto = 10; });
    c.j('0', 'jogar', 0);
    expect(c.G.pontos).toEqual({ '0': 10, '1': 17 });
    expect([c.G.rodada, c.G.maos['0'].length]).toEqual([2, 8]);
  });

  it('partidas completas de 2 a 8 jogadores não travam e não vazam cartas', () => {
    for (let n = 2; n <= 8; n++) for (const seed of ['a', 'b', 'c']) {
      const fim = jogar({
        game: ZiquiziraGame, n, seed, setup: { limite: 50 }, limite: 20000,
        candidatos: (G, _c, p) => [(G.maos[p] as unknown[]).map((_, i) => ['jogar', i])],
        checar: (G) => {
          const total = G.monte.length + G.pilha.length + Object.values(G.maos).flat().length;
          expect(total).toBe(baralho().length);
        },
        visao: (v, G, p) => {
          expect(v.monte.every((c: unknown) => c === null)).toBe(true);
          for (const q of Object.keys(G.maos)) {
            if (q !== p || G.reta[q]) expect(v.maos[q].every((c: unknown) => c === null)).toBe(true);
          }
        },
      });
      expect(Math.max(...Object.values(fim.G.pontos as Record<string, number>))).toBeGreaterThanOrEqual(50);
      expect(fim.ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });
});
