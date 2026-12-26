import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Partida } from '../_teste/util';
import { CORES, LIMITE, UltimaGame, baralho, podeJogar, valorDe, corDe, type UltimaState } from './game';

const candidatos: Partida['candidatos'] = (G: UltimaState, ctx, p, r) => {
  const outros = ctx.playOrder.filter((x: string) => x !== p && !G.fora.includes(x));
  const extra = () => ({ cor: CORES[r.int(4)], alvo: outros[r.int(outros.length)] });
  const grito = r.r() < 0.5 ? [['gritar']] : ctx.playOrder.map((a: string) => ['cobrar', a]);
  if (p !== G.vez) return [[], [], grito];
  return [G.maos[p].filter((c) => podeJogar(G, p, c)).map((c) => ['jogar', c, extra()]), [['comprar'], ['passar']], grito];
};

const checar = (G: UltimaState) => {
  const todas = [...G.monte, ...G.descarte, ...Object.values(G.maos).flat()];
  expect(new Set(todas).size).toBe(todas.length);
  expect(todas.length).toBe(baralho(G.semdo, Object.keys(G.maos).length > 6 ? 2 : 1).length);
  if (G.semdo) for (const m of Object.values(G.maos)) expect(m.length).toBeLessThan(LIMITE);
  if (!G.fim) expect(G.fora).not.toContain(G.vez);
};

const visao = (v: UltimaState, G: UltimaState, p: string | null) => {
  for (const q of Object.keys(G.maos)) if (q !== p) expect(v.maos[q].every((c) => c === '?')).toBe(true);
  expect(v.monte.every((c) => c === '?')).toBe(true);
};

describe('ultima', () => {
  it('argumentos malformados não lançam exceção', () => {
    for (const modo of ['normal', 'semdo']) expect(malformados(UltimaGame, 3, 's', { modo, maos: 'x' })).toEqual([]);
  });

  for (const modo of ['normal', 'semdo']) for (const acumular of [false, true]) {
    it(`partidas completas: ${modo}, acumular ${acumular}`, () => {
      for (const n of [2, 3, 6, 10]) for (let s = 0; s < 4; s++) {
        const r = jogar({ game: UltimaGame, n, seed: `${modo}${s}`, setup: { modo, acumular, maos: 2 }, candidatos, checar: checar as any, visao: s ? undefined : (visao as any) });
        expect(r.ctx.gameover.vencedores.length).toBeGreaterThan(0);
      }
    });
  }

  const presa = (G: UltimaState) => {
    G.descarte = ['mar_5_900']; G.cor = 'mar'; G.monte = [];
    G.maos = { '0': ['folha_1_901', 'folha_2_902'], '1': ['amora_3_903'] };
  };

  for (const modo of ['normal', 'semdo']) it(`monte esgotado e ninguém joga: a mão acaba (${modo})`, () => {
    const c = cena(UltimaGame, 2, presa, { modo });
    expect(c.j('0', 'comprar')).toBe(true);
    expect(c.j('1', 'comprar')).toBe(true);
    expect(c.ctx.gameover.vencedores).toEqual(['1']);
  });

  it('só quem está na vez joga; quem esquece o grito pode ser cobrado', () => {
    const c = cena(UltimaGame, 2, (G: UltimaState) => {
      G.descarte = ['mar_5_900']; G.cor = 'mar';
      G.maos['0'] = ['mar_1_901', 'folha_2_902'];
    });
    expect(c.j('1', 'comprar')).toBe(false);
    expect(c.j('0', 'jogar', 'mar_1_901')).toBe(true);
    expect(c.j('1', 'cobrar', '0')).toBe(true);
    expect(c.G.maos['0'].length).toBe(3);
    expect(c.j('1', 'cobrar', '0')).toBe(false);
  });

  it('sem dó: acumula, responde só com igual ou maior e elimina em 25', () => {
    const c = cena(UltimaGame, 3, (G: UltimaState) => {
      G.descarte = ['mar_5_900']; G.cor = 'mar';
      G.maos['0'] = ['mar_+4_901', 'mar_1_902'];
      G.maos['1'] = ['mar_+2_903', ...G.monte.splice(0, 20)];
    }, { modo: 'semdo' });
    expect(c.j('0', 'jogar', 'mar_+4_901')).toBe(true);
    expect(c.j('1', 'jogar', 'mar_+2_903')).toBe(false);
    expect(c.j('1', 'comprar')).toBe(true);
    expect(c.G.fora).toEqual(['1']);
    expect(c.G.vez).toBe('2');
    expect([corDe(c.G.descarte.at(-1)), valorDe(c.G.descarte.at(-1))]).toEqual(['mar', '+4']);
  });
});
