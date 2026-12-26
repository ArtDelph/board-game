import { describe, expect, it } from 'vitest';
import { argsNoLog, cena, jogar, malformados, mesa } from '../_teste/util';
import { BARALHO, pontuar, type Tipo } from './cartas';
import { QuitutesGame, RODADAS, type QuitutesState } from './game';

const m = (...ts: Tipo[]) => ts.map((t, i) => BARALHO.indexOf(t) + ts.slice(0, i).filter((x) => x === t).length);
const pts = (t: Tipo, mesaDe: number[], ...viz: number[][]) => pontuar(mesaDe, viz).porTipo[t];

describe('quitutes', () => {
  it('pontuação de cada quitute', () => {
    expect(pts('pipoca', m('pipoca', 'pipoca'), [])).toBe(2);
    expect(pts('pipoca', m('pipoca', 'pipoca'), m('pipoca'))).toBe(4);
    expect(pontuar(m('canjica', 'canela', 'canela'), []).total).toBe(6);
    expect([1, 2, 3].map((n) => pts('quentao', m(...Array<Tipo>(n).fill('quentao'))))).toEqual([4, 3, 0]);
    expect(pts('milho', m('milho', 'milho', 'pipoca', 'canela'))).toBe(4);
    expect(pts('moleque', m('moleque'), [], m('moleque'))).toBe(3);
    expect(pts('moleque', [], [])).toBe(0);
  });

  it('partidas completas: nada se perde e nada vaza', () => {
    for (const n of [2, 3, 4, 5]) for (const seed of ['a', 'b', 'c']) {
      const r = jogar({
        game: QuitutesGame, n, seed,
        candidatos: (G: QuitutesState, _ctx, p) => [G.escolhas[p] === undefined ? G.maos[p].map((c) => ['escolher', c]) : []],
        checar: (G: QuitutesState, ctx) => {
          if (ctx.gameover) return;
          const todas = [...Object.values(G.maos).flat(), ...Object.values(G.mesas).flat()];
          expect(new Set(todas).size).toBe(todas.length);
          expect(new Set(Object.values(G.maos).map((x) => x.length)).size).toBe(1);
        },
        visao: (v: QuitutesState, G: QuitutesState, p) => {
          for (const [q, mao] of Object.entries(v.maos)) if (q !== p) expect(mao).toEqual(G.maos[q].map(() => -1));
          for (const [q, c] of Object.entries(v.escolhas)) if (q !== p) expect(c).toBe(-1);
        },
      });
      expect(r.G.resumo.rodada).toBe(RODADAS);
      expect(r.ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });

  it('escolha não vaza no histórico; carta alheia é recusada', () => {
    const inicio = mesa(QuitutesGame, 3, 's').inicial;
    expect(argsNoLog(QuitutesGame, inicio, '0', ['escolher', inicio.G.maos['0'][0]], '1')).toBeNull();
    const c = cena(QuitutesGame, 3);
    expect(c.j('0', 'escolher', c.G.maos['1'][0])).toBe(false);
    expect(malformados(QuitutesGame, 3, 's')).toEqual([]);
  });
});
