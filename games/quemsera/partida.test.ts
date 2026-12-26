import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, mesa } from '../_teste/util';
import { QuemSeraGame } from './game';
import { PERGUNTAS, PERSONAGENS } from './personagens';

describe('quem será', () => {
  it('24 personagens que as perguntas sempre separam', () => {
    expect(PERSONAGENS).toHaveLength(24);
    expect(new Set(PERSONAGENS.map((p) => p.nome)).size).toBe(24);
    expect(new Set(PERSONAGENS.map((p) => PERGUNTAS.map((q) => +q.teste(p)).join(''))).size).toBe(24);
  });
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(QuemSeraGame, 2, 's')).toEqual([]);
  });
  it('sorteia só no comecar; pergunta passa a vez e não repete', () => {
    const c = cena(QuemSeraGame, 2);
    expect(c.G.segredos).toEqual({});
    expect(c.j('0', 'perguntar', 'oculos')).toBe(false);
    expect(c.j('0', 'comecar')).toBe(true);
    expect(c.ctx.currentPlayer).toBe('0');
    expect(c.G.segredos['0']).not.toBe(c.G.segredos['1']);
    expect(c.j('0', 'perguntar', 'oculos')).toBe(true);
    expect(c.G.historico[0].sim).toBe(PERSONAGENS[c.G.segredos['1']].tem.includes('oculos'));
    expect(c.ctx.currentPlayer).toBe('1');
    c.j('1', 'perguntar', 'oculos');
    expect(c.j('0', 'perguntar', 'oculos')).toBe(false);
  });
  it('palpite certo vence e errado perde', () => {
    for (const certo of [true, false]) {
      const c = cena(QuemSeraGame, 2);
      c.j('0', 'comecar');
      c.j('0', 'palpitar', certo ? c.G.segredos['1'] : c.G.segredos['0']);
      expect(c.ctx.gameover).toEqual({ winner: certo ? '0' : '1' });
    }
  });
  it('playerView esconde o segredo do adversário até o fim', () => {
    const m = mesa(QuemSeraGame, 2, 'v');
    const { s } = m.mover(m.inicial, '0', ['comecar']);
    expect(m.vista(s, '0').segredos).toEqual({ '0': s.G.segredos['0'], '1': -1 });
    expect(m.vista(s, null).segredos).toEqual({ '0': -1, '1': -1 });
    const fim = m.mover(s, '0', ['palpitar', 0]).s;
    expect(m.vista(fim, '0').segredos).toEqual(fim.G.segredos);
  });
  it('partidas inteiras terminam', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      jogar({
        game: QuemSeraGame,
        n: 2,
        seed,
        candidatos: (_G, _ctx, _p, r) => [[['comecar']], r.mistura(PERGUNTAS).map((q) => ['perguntar', q.id]), [['palpitar', r.int(24)]]],
      });
    }
  });
});
