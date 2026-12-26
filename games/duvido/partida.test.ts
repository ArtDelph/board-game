import { describe, expect, it } from 'vitest';
import { cena, malformados, mesa } from '../_teste/util';
import { DuvidoGame, MAXIMO } from './game';
import { PERGUNTAS } from './perguntas';

const nova = (setup?: unknown) => {
  const c = cena(DuvidoGame, 3, undefined, setup);
  c.j('0', 'comecar');
  return c;
};
const prox = (p: string) => String((Number(p) + 1) % 3);

describe('duvido', () => {
  it('perguntas válidas e sem repetição', () => {
    expect(new Set(PERGUNTAS.map((p) => p[0])).size).toBe(PERGUNTAS.length);
    for (const [, r] of PERGUNTAS) expect(Number.isInteger(r) && r > 0 && r < MAXIMO).toBe(true);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(DuvidoGame, 3, 's', { patos: 'x', segundos: 'y' })).toEqual([]);
  });

  it('não vaza baralho, carta nem resposta antes da revelação', () => {
    const m = mesa(DuvidoGame, 3, 's');
    const s = m.mover(m.inicial, '0', ['comecar']).s;
    for (const p of ['0', '1', null]) {
      const v = m.vista(s, p);
      expect(v).not.toHaveProperty('baralho');
      expect(v).not.toHaveProperty('carta');
      expect(v.resultado).toBeNull();
      expect(v.pergunta).toBeTruthy();
    }
  });

  it('recusa palpite inválido e duvido sem palpite', () => {
    const c = nova();
    const p = c.G.vez;
    expect(c.j(p, 'duvidar')).toBe(false);
    for (const n of [0, -3, 1.5, '10', null, NaN, Infinity, MAXIMO + 1]) expect(c.j(p, 'palpitar', n)).toBe(false);
    expect(c.j(prox(p), 'palpitar', 5)).toBe(false);
    expect(c.j(p, 'palpitar', 5)).toBe(true);
    expect(c.j(c.G.vez, 'palpitar', 5)).toBe(false);
  });

  it.each([[0, false], [1, true]])('resposta + %i: autor leva = %s', (extra, autorLeva) => {
    const c = nova();
    const autor = c.G.vez;
    c.j(autor, 'palpitar', PERGUNTAS[c.G.carta][1] + extra);
    const outro = c.G.vez;
    expect(c.j(outro, 'duvidar')).toBe(true);
    const levou = autorLeva ? autor : outro;
    expect(c.G.patos[levou]).toBe(1);
    expect(c.G.vez).toBe(levou);
  });

  it('sem limite, o tempo não estoura', () => {
    const c = nova();
    expect(c.j('0', 'tempo')).toBe(false);
  });

  it('estourou o tempo: quem está na vez leva o pato', () => {
    const c = cena(DuvidoGame, 3, (G) => { Object.assign(G, { fase: 'palpite', carta: 0, fim: 1, vez: '1' }); }, { segundos: 10 });
    expect(c.j('0', 'tempo')).toBe(true);
    expect(c.G.patos['1']).toBe(1);
  });

  it('acaba em N patos e vence quem tem menos', () => {
    const c = nova({ patos: 2 });
    for (let k = 0; k < 20 && !c.ctx.gameover; k++) {
      if (c.G.fase === 'revelado') { c.j('0', 'continuar'); continue; }
      c.j(c.G.vez, 'palpitar', MAXIMO);
      c.j(c.G.vez, 'duvidar');
    }
    const min = Math.min(...(Object.values(c.G.patos) as number[]));
    expect(Math.max(...(Object.values(c.G.patos) as number[]))).toBe(2);
    for (const p of c.ctx.gameover.vencedores) expect(c.G.patos[p]).toBe(min);
  });
});
