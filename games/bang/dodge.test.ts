// Fonte: manual e FAQ do Dodge City e as faces oficiais das cartas (docs/bang.md).
import { describe, expect, it } from 'vitest';
import { DODGE, montar } from './cartas';
import { distancia } from './motor';
import { k, mesa } from './apoio-teste';

const vida = (t: ReturnType<typeof mesa>, p: string) => t.G.jog[p].vida;
const naMao = (t: ReturnType<typeof mesa>, p: string) => t.G.jog[p].mao.length;
/** Passa o turno do jogador 0 para o 1 (sem descarte). */
const passa = (t: ReturnType<typeof mesa>) => t.j('0', 'encerrar');

describe('dodge city: cartas', () => {
  it('40 cartas', () => expect(montar(DODGE)).toHaveLength(40));
  it('verde nao vale no turno em que foi baixada', () => {
    const c = k('cacadora');
    const t = mesa({ maos: [[c]] });
    expect(t.j('0', 'jogar', c)).toBe(true);
    expect(t.j('0', 'jogar', c, { alvo: '2' })).toBe(false);
    // ja na mesa desde antes
    const u = mesa({ mesas: [[c]] });
    expect(u.j('0', 'jogar', c, { alvo: '2' })).toBe(true);
    expect([u.G.jog['0'].mesa.length, u.G.tiros]).toEqual([0, 0]);
  });
  it('verde de defesa sai da mesa para desviar; na mao nao serve', () => {
    const [a, s, m] = [k('tiro'), k('sombreiro'), k('chapa')];
    const t = mesa({ maos: [[a], [m]], mesas: [[], [s]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(t.j('1', 'responder', { cartas: [m] })).toBe(false);
    expect(t.j('1', 'responder', { cartas: [s] })).toBe(true);
    expect(vida(t, '1')).toBe(4);
  });
  it('Esquiva desvia e compra 1', () => {
    const [a, e] = [k('tiro'), k('esquiva')];
    const t = mesa({ maos: [[a], [e]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { cartas: [e] });
    expect([vida(t, '1'), naMao(t, '1')]).toEqual([4, 1]);
  });
  it('Conhaque exige outra carta e cura 2; Pinga cura outro', () => {
    const [c, p, x, y] = [k('conhaque'), k('pinga'), k('errou'), k('errou')];
    const t = mesa({ maos: [[c, p, x, y]], vidas: [1, 2] });
    expect(t.j('0', 'jogar', c, {})).toBe(false);
    t.j('0', 'jogar', c, { custo: x });
    t.j('0', 'jogar', p, { alvo: '1', custo: y });
    expect([vida(t, '0'), vida(t, '1'), naMao(t, '0')]).toEqual([3, 3, 0]);
  });
  it('Pancadaria tira uma carta de cada um', () => {
    const [b, x, l] = [k('pancadaria'), k('errou'), k('luneta')];
    const t = mesa({ maos: [[b, x], [k('tiro')], [], [k('tiro')]], mesas: [[], [], [l]] });
    t.j('0', 'jogar', b, { custo: x, itens: { 2: l } });
    expect([naMao(t, '1'), t.G.jog['2'].mesa.length, naMao(t, '3')]).toEqual([0, 0, 0]);
  });
  it('Espingarda atira a qualquer distancia e nao conta como Tiro', () => {
    const [s, x, a] = [k('espingarda'), k('errou'), k('tiro')];
    const t = mesa({ maos: [[s, x, a]] });
    expect(t.j('0', 'jogar', s, { alvo: '2', custo: x })).toBe(true);
    t.j('2', 'responder', { op: 'levar' });
    expect(t.j('0', 'jogar', a, { alvo: '1' })).toBe(true);
  });
  it('Toca e Binoculo somam com Alazao e Luneta', () => {
    const t = mesa({ n: 6, mesas: [[k('luneta'), k('binoculo')], [], [], [k('toca'), k('alazao')]] });
    expect(distancia(t.G, '0', '3')).toBe(3);
  });
});

describe('dodge city: personagens', () => {
  it('Diamante: ouros dos outros nao o afetam', () => {
    const [a, b] = [k('despejo', '9D'), k('emboscada', 'KD')];
    const t = mesa({ maos: [[a, b], [k('errou')]], pessoas: ['ninguem', 'diamante'] });
    expect(t.j('0', 'jogar', a, { alvo: '1', item: 'mao' })).toBe(false);
    t.j('0', 'jogar', b);
    expect(t.G.pilha.filter((x: { alvo?: string }) => x.alvo === '1')).toHaveLength(0);
  });
  it('Estela ignora Alazao, Barril e verdes dos outros no turno dela', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]], mesas: [[], [k('alazao'), k('barril'), k('chapa')]], pessoas: ['estela'], baralho: [k('errou', '2H')] });
    expect(t.j('0', 'jogar', a, { alvo: '1' })).toBe(true);
    expect(t.j('1', 'responder', { cartas: [t.G.jog['1'].mesa[2]] })).toBe(false);
  });
  it.each([['bento', 2, 3], ['pingo', 4, 3], ['bento', 4, 1]])('%s com %i vidas compra %i', (quem, v, n) => {
    const t = mesa({ pessoas: ['ninguem', quem], vidas: [4, v] });
    passa(t);
    expect(naMao(t, '1')).toBe(n);
  });
  it('Sangue-Frio troca vida por 2 cartas, nunca a ultima', () => {
    const t = mesa({ pessoas: ['sangue'], vidas: [2] });
    expect(t.j('0', 'poder', { nome: 'sangue' })).toBe(true);
    expect(t.j('0', 'poder', { nome: 'sangue' })).toBe(false);
    expect([vida(t, '0'), naMao(t, '0')]).toEqual([1, 2]);
  });
  it('Gatilho: 2 cartas por um tiro, uma vez por turno', () => {
    const c = [k('errou'), k('errou'), k('errou'), k('errou')];
    const t = mesa({ maos: [c], pessoas: ['gatilho'] });
    expect(t.j('0', 'poder', { nome: 'gatilho', alvo: '2', cartas: c.slice(0, 2) })).toBe(false);
    expect(t.j('0', 'poder', { nome: 'gatilho', alvo: '1', cartas: c.slice(0, 2) })).toBe(true);
    t.j('1', 'responder', { op: 'levar' });
    expect(t.j('0', 'poder', { nome: 'gatilho', alvo: '1', cartas: c.slice(2) })).toBe(false);
    expect(t.G.tiros).toBe(0);
  });
  it('Lena usa qualquer carta como Errou', () => {
    const [a, x] = [k('tiro'), k('cerveja')];
    const t = mesa({ maos: [[a], [x]], pessoas: ['ninguem', 'lena'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(t.j('1', 'responder', { cartas: [x] })).toBe(true);
  });
  it('Coveiro cura 2 e Achador compra 2 na eliminacao', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]], pessoas: ['ninguem', 'ninguem', 'coveiro', 'achador'], vidas: [4, 1, 1, 4] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect([vida(t, '2'), naMao(t, '3')]).toEqual([3, 2]);
  });
  it('Ferreiro: 2 trocas por turno', () => {
    const c = [k('luneta'), k('barril'), k('alazao')];
    const t = mesa({ maos: [c], pessoas: ['ferreiro'] });
    expect(c.map((x) => t.j('0', 'poder', { nome: 'ferreiro', cartas: [x] }))).toEqual([true, true, false]);
  });
  it('Moira compra ao desviar fora do turno', () => {
    const [a, e] = [k('tiro'), k('errou')];
    const t = mesa({ maos: [[a], [e]], pessoas: ['ninguem', 'moira'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { cartas: [e] });
    expect(naMao(t, '1')).toBe(1);
  });
  it('Moira no duelo so compra no fim', () => {
    const [d, a, b] = [k('duelo'), k('tiro'), k('tiro')];
    const t = mesa({ maos: [[d, b], [a]], pessoas: ['ninguem', 'moira'] });
    t.j('0', 'jogar', d, { alvo: '1' });
    t.j('1', 'responder', { cartas: [a] });
    expect(naMao(t, '1')).toBe(0);
    t.j('0', 'responder', { op: 'levar' });
    expect(naMao(t, '1')).toBe(1);
  });
  it('Rapa pega da mesa em vez de comprar', () => {
    const l = k('luneta');
    const t = mesa({ pessoas: ['ninguem', 'rapa'], mesas: [[], [], [l]] });
    passa(t);
    expect(t.j('1', 'responder', { alvo: '2', cartas: [l] })).toBe(true);
    expect(t.G.jog['1'].mao).toEqual([l]);
  });
  it('Bolsao guarda ate 10', () => {
    const t = mesa({ maos: [Array.from({ length: 9 }, () => k('errou'))], pessoas: ['bolsao'], vidas: [1] });
    passa(t);
    expect(t.G.vez).toBe('1');
  });
  it('Caneco: cerveja vale 2, tambem no sufoco', () => {
    const [a, c] = [k('tiro'), k('cerveja')];
    const t = mesa({ maos: [[a], [c]], pessoas: ['ninguem', 'caneco'], vidas: [4, 1] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    t.j('1', 'responder', { cartas: [c] });
    expect(vida(t, '1')).toBe(2);
  });
  it('Vera copia um poder ate o proximo turno', () => {
    const t = mesa({ pessoas: ['pingo', 'vera'] });
    passa(t);
    expect(t.j('1', 'responder', { alvo: '0' })).toBe(true);
    expect([t.G.jog['1'].copia, naMao(t, '1')]).toEqual(['pingo', 3]);
  });
});
