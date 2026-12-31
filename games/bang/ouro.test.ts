// Fonte: manual e FAQ do Gold Rush e as faces oficiais dos equipamentos (docs/bang.md).
import { describe, expect, it } from 'vitest';
import type { BangState } from './game';
import { EQUIPS, todosEquips } from './ouro';
import { k, mesa, type Cena } from './apoio-teste';

const eq = (tipo: string, i = 0) => `eq.${tipo}.${i}`;
const com = (o: Cena & { ouro?: number[]; mercado?: string[]; equips?: string[][] } = {}) => mesa({
  ...o,
  extra: (G: BangState) => {
    G.exp = ['ouro'];
    G.ouro = Object.fromEntries(G.ordem.map((p, i) => [p, o.ouro?.[i] ?? 0]));
    G.mercado = o.mercado ?? [];
    G.equipMonte = [eq('trago', 2), eq('trago', 1)];
    G.equipDescarte = [];
    G.ordem.forEach((p, i) => { G.jog[p].equip = o.equips?.[i] ?? []; });
    o.extra?.(G);
  },
});
const comprarEq = (t: ReturnType<typeof mesa>, equip: string, x: object = {}) => t.j('0', 'poder', { nome: 'comprarEq', equip, ...x });
const naMao = (t: ReturnType<typeof mesa>, p: string) => t.G.jog[p].mao.length;

describe('gold rush', () => {
  it('24 equipamentos', () => expect([todosEquips().length, Object.keys(EQUIPS).length]).toEqual([24, 15]));
  it('1 pepita por vida tirada', () => {
    const g = k('metralhadora');
    const t = com({ maos: [[g]] });
    t.j('0', 'jogar', g);
    for (const p of ['1', '2', '3']) t.j(p, 'responder', { op: 'levar' });
    expect(t.G.ouro['0']).toBe(3);
  });
  it('compra preto fica; vitrine e reposta; sem ouro nao compra', () => {
    const t = com({ ouro: [3], mercado: [eq('botinas'), eq('corrida'), eq('trago')] });
    expect(comprarEq(t, eq('corrida'))).toBe(false);
    expect(comprarEq(t, eq('botinas'))).toBe(true);
    expect([t.G.jog['0'].equip, t.G.ouro['0'], t.G.mercado.length]).toEqual([[eq('botinas')], 0, 3]);
  });
  it('tirar equipamento de outro custa preco + 1', () => {
    const t = com({ ouro: [3], equips: [[], [eq('ferradura')]] });
    expect(t.j('0', 'poder', { nome: 'tirarEq', alvo: '1', equip: eq('ferradura') })).toBe(true);
    expect([t.G.ouro['0'], t.G.jog['1'].equip]).toEqual([0, []]);
  });
  it('Cerveja vira pepita', () => {
    const c = k('cerveja');
    const t = com({ maos: [[c]] });
    expect(t.j('0', 'poder', { nome: 'cervejaOuro', cartas: [c] })).toBe(true);
    expect(t.G.ouro['0']).toBe(1);
  });
  it('Garrafa como Tiro nao conta no limite; Comparsa como Despejo', () => {
    const [a, l] = [k('tiro'), k('luneta')];
    const t = com({ ouro: [4], mercado: [eq('garrafa'), eq('comparsa'), eq('trago')], maos: [[a]], mesas: [[], [], [l]] });
    expect(comprarEq(t, eq('garrafa'), { tipo: 'tiro', alvo: '1' })).toBe(true);
    t.j('1', 'responder', { op: 'levar' });
    expect(t.G.tiros).toBe(0);
    expect(comprarEq(t, eq('comparsa'), { tipo: 'despejo', alvo: '2', item: l })).toBe(true);
    expect(t.G.jog['2'].mesa).toEqual([]);
  });
  it('Corrida do Ouro: cura tudo e joga outro turno', () => {
    const t = com({ ouro: [5], mercado: [eq('corrida'), eq('trago'), eq('trago', 1)], vidas: [1] });
    comprarEq(t, eq('corrida'));
    expect([t.G.vez, t.G.jog['0'].vida]).toEqual(['0', 4]);
    expect(t.G.turno).toBeGreaterThan(1);
  });
  it('Rum: 1 vida por naipe diferente', () => {
    const t = com({ ouro: [3], mercado: [eq('rum'), eq('trago'), eq('trago', 1)], vidas: [1], baralho: [k('errou', '2S'), k('errou', '3S'), k('errou', '2H'), k('errou', '2C')] });
    comprarEq(t, eq('rum'));
    expect(t.G.jog['0'].vida).toBe(4);
  });
  it('Procura-se: quem eliminar compra 2 e leva 1 pepita', () => {
    const a = k('tiro');
    const t = com({ maos: [[a]], equips: [[], [eq('procurado')]], vidas: [4, 1] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect([naMao(t, '0'), t.G.ouro['0']]).toEqual([2, 2]);
  });
  it('Alforje salva no ultimo instante', () => {
    const a = k('tiro');
    const t = com({ maos: [[a]], equips: [[], [eq('alforje')]], ouro: [0, 2], vidas: [4, 1] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect(t.j('1', 'poder', { nome: 'alforje' })).toBe(true);
    expect(t.G.jog['1'].vida).toBe(1);
  });
  it('Botinas e Amuleto ao perder vida', () => {
    const a = k('tiro');
    const t = com({ maos: [[a]], equips: [[], [eq('botinas'), eq('amuleto')]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect([naMao(t, '1'), t.G.ouro['1']]).toEqual([1, 1]);
  });
  it('Poupanca compra 2, descarta 1 e ganha pepita', () => {
    const t = com({ pessoas: ['ninguem', 'poupanca'] });
    t.j('0', 'encerrar');
    expect(t.j('1', 'responder', { cartas: [t.G.jog['1'].mao[0]] })).toBe(true);
    expect([naMao(t, '1'), t.G.ouro['1']]).toEqual([1, 1]);
  });
  it('Pepita atira; Cascavel compra ate 2x', () => {
    const t = com({ pessoas: ['pepita'], ouro: [2] });
    expect(t.j('0', 'poder', { nome: 'pepita', alvo: '1' })).toBe(true);
    t.j('1', 'responder', { op: 'levar' });
    const u = com({ pessoas: ['cascavel'], ouro: [5] });
    expect([1, 2, 3].map(() => u.j('0', 'poder', { nome: 'cascavel' }))).toEqual([true, true, false]);
  });
  it('Luzia paga 1 a menos, uma vez', () => {
    const t = com({ pessoas: ['luzia'], ouro: [1], mercado: [eq('garrafa'), eq('comparsa'), eq('trago')] });
    expect(comprarEq(t, eq('garrafa'), { tipo: 'cerveja' })).toBe(true);
    expect(t.G.ouro['0']).toBe(0);
  });
});

describe('pistoleiros sombra', () => {
  const sombra = (o: Cena) => mesa({ ...o, extra: (G) => { G.exp = ['sombra']; o.extra?.(G); } });
  it('volta no turno, compra 2, nao se fere e sai', () => {
    const t = sombra({ vidas: [4, 0, 4, 4] });
    t.j('0', 'encerrar');
    expect([t.G.vez, t.G.jog['1'].sombra, t.G.jog['1'].lado, naMao(t, '1')]).toEqual(['1', true, 'lei', 2]);
    t.j('1', 'encerrar');
    expect([t.G.jog['1'].vivo, naMao(t, '1'), t.G.vez]).toEqual([false, 0, '2']);
  });
  it('Renegado sombra ganha com o time em que esta', () => {
    const a = k('tiro');
    const t = sombra({ vidas: [4, 0, 1, 0], maos: [[a]], extra: (G) => { G.jog['1'].lado = 'lei'; } });
    t.j('0', 'jogar', a, { alvo: '2' });
    t.j('2', 'responder', { op: 'levar' });
    expect([t.G.vencedor.lado, t.G.vencedor.ids]).toEqual(['lei', ['0', '1']]);
  });
});
