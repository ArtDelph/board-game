import { describe, expect, it } from 'vitest';
import { argsNoLog, cena, mesa } from '../_teste/util';
import { TrucoMineiroGame } from '../trucomineiro/game';
import { TrucoGame } from './game';
import { MAX_SINAIS, vezNoTruco } from './sinais';

describe.each([['paulista', TrucoGame], ['mineiro', TrucoMineiroGame]] as const)('sinais no truco %s', (_, game: any) => {
  it('so a dupla recebe: nem adversario, nem quem assiste, nem o historico', () => {
    const m = mesa(game, 4, 's');
    const { ok, s } = m.mover(m.inicial, '2', ['sinal', 'zap']); // fora da vez, de proposito
    expect(ok).toBe(true);
    for (const p of ['0', '2']) expect(m.vista(s, p).sinais).toEqual({ 2: { s: 'zap', n: 1 } });
    for (const p of ['1', '3', null]) expect(JSON.stringify(m.vista(s, p))).not.toContain('zap');
    for (const p of ['0', '1', '3']) expect(argsNoLog(game, m.inicial, '2', ['sinal', 'zap'], p)).toBeNull();
  });
  it('recusa sinal invalido, acima do limite, com a mao encerrada e fora de dupla', () => {
    const t = cena(game, 4, () => {});
    for (const x of [undefined, null, 'x', {}, ['zap'], 0]) expect(t.j('0', 'sinal', x)).toBe(false);
    for (let i = 0; i < MAX_SINAIS; i++) expect(t.j('0', 'sinal', 'nada')).toBe(true);
    expect(t.j('0', 'sinal', 'nada')).toBe(false);
    expect(t.j('0', 'truco') && t.j('1', 'correr')).toBe(true);
    expect(t.j('2', 'sinal', 'zap')).toBe(false);
    expect(t.j('0', 'continuar')).toBe(true);
    expect(t.G.sinais).toEqual({}); // zera na mao nova
    for (const n of [2, 3]) expect(cena(game, n, () => {}).j('0', 'sinal', 'zap')).toBe(false);
  });
  it('sala salva antes dos sinais continua funcionando', () => {
    const t = cena(game, 4, (G) => { delete G.sinais; });
    expect(t.j('1', 'sinal', 'tres')).toBe(true);
    expect(t.G.sinais).toEqual({ 1: { s: 'tres', n: 1 } });
  });
  it('vezNoTruco aponta quem deve agir', () => {
    const t = cena(game, 4, () => {});
    const quem = () => ['0', '1', '2', '3'].filter((p) => vezNoTruco(t.G, p));
    expect(quem()).toEqual(['0']);
    t.j('0', 'truco');
    expect(quem()).toEqual(['1', '3']);
    t.j('1', 'aceitar');
    expect(quem()).toEqual(['0']);
  });
});
