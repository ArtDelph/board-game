// Cactus (efeito nao oficial) e Mordaca (docs/bang.md).
import { describe, expect, it } from 'vitest';
import { TREM, montar } from './cartas';
import { k, mesa } from './apoio-teste';
import { amordacado, soGesto } from './gag';

type T = ReturnType<typeof mesa>;
const vida = (t: T, p: string) => t.G.jog[p].vida;
const topo = (t: T) => t.G.pilha.at(-1);

describe('Cactus', () => {
  it('as 16 cartas do Trem', () => expect(montar(TREM)).toHaveLength(16));
  it.each([['5H', 4], ['5D', 4], ['5S', 3]])('desvia tiro %s', (naipe, esperado) => {
    const [a, c] = [k('tiro', naipe), k('cactus')];
    const t = mesa({ maos: [[a], [c]], vidas: [4, 3] });
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(t.j('1', 'responder', { cartas: [c] })).toBe(true);
    expect([vida(t, '1'), topo(t).k]).toEqual([esperado, 'jogar']);
  });
  it('contra a Caveira, so cura quando o tiro e todo desviado', () => {
    const [a, c, e] = [k('tiro', '5H'), k('cactus'), k('errou')];
    const t = mesa({ maos: [[a], [c, e]], pessoas: ['caveira'], vidas: [4, 3] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { cartas: [c] });
    expect(vida(t, '1')).toBe(3);
    t.j('1', 'responder', { cartas: [e] });
    expect(vida(t, '1')).toBe(4);
  });
});

describe('Mordaca', () => {
  const gag = (G: any) => { G.wws = 'gag'; };
  it('so emojis e gesto', () => {
    expect(['👏', '😂 🔥', '👍🏽'].every(soGesto)).toBe(true);
    expect(['oi', 'Blefe!', '1', '👏 oi', ':)', '#'].some(soGesto)).toBe(false);
  });
  it('quem fala perde a propria vida, mesmo fora da vez', () => {
    const t = mesa({ extra: gag });
    expect(t.j('2', 'falar')).toBe(true);
    expect([vida(t, '2'), vida(t, '0'), topo(t).k, topo(t).espera]).toEqual([3, 4, 'jogar', '0']);
  });
  it('durante um efeito, a vida sai quando ele termina', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]], vidas: [4, 4], extra: gag });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'falar');
    expect([vida(t, '1'), topo(t).k]).toEqual([4, 'tiro']);
    t.j('1', 'responder', { op: 'levar' });
    expect([vida(t, '1'), topo(t).k]).toEqual([2, 'jogar']);
  });
  it('pode eliminar quem falou, inclusive na propria vez', () => {
    const t = mesa({ vidas: [4, 4, 1, 4], extra: gag });
    t.j('2', 'falar');
    expect([t.G.jog['2'].vivo, topo(t).k]).toEqual([false, 'jogar']);
    const u = mesa({ vidas: [4, 1, 4, 4], papeis: ['xerife', 'foradalei', 'foradalei', 'renegado'], extra: (G) => { gag(G); G.vez = '1'; G.pilha = [{ k: 'jogar', p: '1', espera: '1' }]; } });
    u.j('1', 'falar');
    expect([u.G.jog['1'].vivo, u.G.vez]).toEqual([false, '2']);
  });
  it('sem a carta em jogo, ou sem vida a perder, nao cobra', () => {
    expect(mesa({}).j('1', 'falar')).toBe(false);
    const t = mesa({ vidas: [4, 0, 4, 4], extra: gag });
    expect(t.j('1', 'falar')).toBe(false);
    expect([amordacado(t.G, '0'), amordacado(t.G, '1')]).toEqual([true, false]);
  });
});
