import { describe, expect, it } from 'vitest';
import { cena, malformados, mesa } from '../_teste/util';
import { alvoDe, NIVEIS, TierUpGame } from './game';
import { TEMAS } from './temas';

const comecada = (n = 3, setup?: unknown) => { const c = cena(TierUpGame, n, undefined, setup); c.j('0', 'comecar'); return c; };

describe('tierup', () => {
  it('tem pelo menos 108 temas sem repetição', () => {
    expect(TEMAS.length).toBeGreaterThanOrEqual(108);
    expect(new Set(TEMAS).size).toBe(TEMAS.length);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(TierUpGame, 3, 's', { rodadas: 'x' })).toEqual([]);
  });

  it('a visão esconde os níveis e as respostas dos outros', () => {
    const c = comecada();
    c.j('0', 'responder', 'segredo');
    const m = mesa(TierUpGame, 3, 'v');
    const v = m.vista({ G: c.G, ctx: c.ctx }, '1');
    expect(Object.keys(v.niveis)).toEqual(['1']);
    expect(v.respostas).toEqual({ '0': '' });
    expect(v.baralho).toEqual([]);
  });

  it('partida completa: acerta tudo e a mesa vence', () => {
    const c = comecada(3, { rodadas: 1 });
    for (const p of ['0', '1', '2']) expect(c.j(p, 'responder', `r${p}`)).toBe(true);
    for (const p of ['0', '1', '2']) expect(c.j(p, 'colocar', c.G.niveis[alvoDe(['0', '1', '2'], p)])).toBe(true);
    expect(c.G.fase).toBe('ajustar');
    for (const p of ['0', '1', '2']) expect(c.j(p, 'pronto')).toBe(true);
    expect([c.G.fase, c.G.acertos]).toEqual(['revelado', 3]);
    expect(c.j('0', 'proxima', 1)).toBe(true);
    expect(c.ctx.gameover).toMatchObject({ acertos: 3, total: 3, vencedores: ['0', '1', '2'] });
  });

  it('debate livre: todos movem os outros, nunca a própria; mover zera os prontos', () => {
    const c = comecada();
    for (const p of ['0', '1', '2']) c.j(p, 'responder', 'x');
    for (const p of ['0', '1', '2']) c.j(p, 'colocar', NIVEIS[0]);
    expect(c.j('0', 'ajustar', '0', 'S', 1)).toBe(false);
    expect(c.j('0', 'ajustar', '1', 'S', -1)).toBe(false);
    expect(c.j('0', 'ajustar', '1', 'S', 2)).toBe(false);
    expect(c.j('0', 'ajustar', '1', 'S', 1)).toBe(true);
    expect(c.G.posicoes['1']).toBe('A');
    expect(c.j('2', 'ajustar', '1', 'S', 1)).toBe(false);
    expect(c.j('2', 'pronto')).toBe(true);
    expect(c.j('0', 'ajustar', '1', 'A', 1)).toBe(true);
    expect(c.G.pronto).toEqual({});
  });

  it('seguir sem quem caiu deixa a resposta ausente fora da conta', () => {
    const c = comecada(3, { rodadas: 1 });
    expect(c.j('0', 'seguir', 'escrever', 1)).toBe(false);
    c.j('0', 'responder', 'a');
    c.j('1', 'responder', 'b');
    expect(c.j('0', 'seguir', 'escrever', 1)).toBe(true);
    expect(c.G.fase).toBe('montar');
    expect(c.j('0', 'colocar', 'S')).toBe(true);
    expect(c.j('1', 'colocar', 'S')).toBe(true);
    for (const p of ['0', '1', '2']) c.j(p, 'pronto');
    expect([c.G.fase, c.G.jogadas]).toEqual(['revelado', 2]);
  });
});
