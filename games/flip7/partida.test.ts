import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados } from '../_teste/util';
import { alvos, Flip7Game, novoBaralho, pontosDa, type Flip7State } from './game';

const total = (G: Flip7State) => G.baralho.length + G.descarte.length + (G.escolha ? 1 : 0)
  + Object.values(G.mesa).reduce((s, f) => s + f.nums.length + f.mods.length + f.acoes.length + (f.segunda ? 1 : 0) + (f.repetida === undefined ? 0 : 1), 0)
  + G.fila.reduce((s, t) => s + (t.t === 'acao' ? 1 : t.t === 'tres' ? t.guardadas.length : 0), 0);

// O fim do monte é o topo.
const monte = (...c: unknown[]) => (G: Flip7State) => { G.baralho = [...c].reverse() as Flip7State['baralho']; };

describe('flip7', () => {
  it('baralho tem 94 cartas', () => {
    expect(novoBaralho()).toHaveLength(94);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(Flip7Game, 3, 's')).toEqual([]);
  });

  it('pontua números, x2, bônus e depois o Flip 7', () => {
    expect(pontosDa({ nums: [1, 2, 3, 4, 5, 6, 7], mods: ['+10', 'x2'], acoes: [], segunda: false, status: 'ativo' })).toBe(81);
  });

  it('número repetido estoura', () => {
    const c = cena(Flip7Game, 3, monte(5, 6, 7, 5));
    c.j('0', 'dar');
    expect(c.ctx.currentPlayer).toBe('1');
    c.j('1', 'pedir');
    expect(c.G.mesa['1'].status).toBe('estourou');
    expect(c.ctx.currentPlayer).toBe('2');
  });

  it('Vire Três separa o Congelar para depois', () => {
    const c = cena(Flip7Game, 3, monte('tres', 'freeze', 1, 2, 3, 4));
    c.j('0', 'dar');
    expect(c.j('1', 'escolher', '1')).toBe(true);
    expect(c.G.mesa['1'].nums).toEqual([1, 2]);
    expect(c.G.escolha).toEqual({ t: 'acao', quem: '1', carta: 'freeze' });
  });

  it('partidas inteiras terminam sem perder carta', () => {
    for (const n of [3, 7, 12]) for (let s = 0; s < 5; s++) {
      jogar({
        game: Flip7Game, n, seed: `f${s}`,
        candidatos: (G, ctx, p, r) => (G.fase === 'dar' ? [[['dar']]]
          : G.escolha ? [alvos(G, ctx.playOrder, G.escolha).map((a) => ['escolher', a])]
            : r.r() < 0.3 ? [[['parar']], [['pedir']]] : [[['pedir']]]),
        checar: (G) => expect(total(G)).toBe(94),
      });
    }
  });
});
