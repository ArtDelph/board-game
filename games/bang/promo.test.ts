// Fonte: manual da Dynamite Box e faces oficiais das promos (docs/bang.md).
import { describe, expect, it } from 'vitest';
import type { Carta } from './cartas';
import { k, mesa, type Cena } from './apoio-teste';

const m = (o: Cena) => mesa({ ...o, setup: { expansoes: ['hn', 'promo'] }, extra: (G) => { G.evento = null; G.eventos = []; o.extra?.(G); } });
type T = ReturnType<typeof m>;
const jog = (t: T, p: string) => t.G.jog[p];
const mao = (t: T, p: string): string[] => jog(t, p).mao;
const naMesa = (t: T, p: string): string[] => jog(t, p).mesa;
const topo = (t: T) => t.G.pilha.at(-1);
const passa = (t: T) => t.j('0', 'encerrar');

describe('promos: personagens', () => {
  it('Ana Festeira usa qualquer carta como Tiro', () => {
    const s = k('sela');
    const t = m({ maos: [[s]], pessoas: ['aniversaria'] });
    t.j('0', 'jogar', s, { alvo: '1', comoTiro: true });
    expect(topo(t)).toMatchObject({ k: 'tiro', alvo: '1' });
  });
  it('Ana Festeira continua com um Tiro por turno', () => {
    const [a, b] = [k('sela'), k('luneta')];
    const t = m({ maos: [[a, b]], pessoas: ['aniversaria'] });
    t.j('0', 'jogar', a, { alvo: '1', comoTiro: true });
    t.j('1', 'responder', { op: 'levar' });
    t.j('0', 'jogar', b, { alvo: '1', comoTiro: true });
    expect([mao(t, '0'), jog(t, '1').vida]).toEqual([[b], 3]);
  });
  it('Volta-Volta recupera o Errou! dos outros e o Tiro que erra', () => {
    const [a, e] = [k('tiro'), k('errou')];
    const t = m({ maos: [[a], [e]], pessoas: ['bumerangue'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { cartas: [e] });
    expect(mao(t, '0')).toEqual([e]);
    const [b, f] = [k('tiro'), k('errou')];
    const u = m({ maos: [[b], [f]], pessoas: ['ninguem', 'bumerangue'] });
    u.j('0', 'jogar', b, { alvo: '1' });
    u.j('1', 'responder', { cartas: [f] });
    expect(mao(u, '1')).toEqual([b]);
  });
  it('Exclusivo derruba as cartas de mesmo nome', () => {
    const [a, b] = [k('sela'), k('sela')];
    const t = m({ maos: [[a]], mesas: [[], [b]], pessoas: ['exclusivo'] });
    t.j('0', 'jogar', a);
    expect([naMesa(t, '0'), naMesa(t, '1')]).toEqual([[a], []]);
  });
  it('Exclusivo troca a própria carta repetida', () => {
    const [a, b] = [k('sela'), k('sela')];
    const t = m({ maos: [[b]], mesas: [[a]], pessoas: ['exclusivo'] });
    t.j('0', 'jogar', b);
    expect(naMesa(t, '0')).toEqual([b]);
  });
  it('Tio Valdo faz um Armazém por turno', () => {
    const [a, b] = [k('sela'), k('luneta')];
    const t = m({ maos: [[a, b]], pessoas: ['tio'] });
    t.j('0', 'poder', { nome: 'tio', cartas: [a] });
    expect((topo(t) as { cartas: Carta[] }).cartas.length).toBe(4);
    while (topo(t)!.k === 'loja') t.j(topo(t)!.espera!, 'responder', { cartas: [(topo(t) as { cartas: Carta[] }).cartas[0]] });
    t.j('0', 'poder', { nome: 'tio', cartas: [b] });
    expect(mao(t, '0')).toContain(b);
  });
  it('Klaus dá uma a cada um e fica com duas', () => {
    const t = m({ pessoas: ['ninguem', 'claus'] });
    passa(t);
    expect((topo(t) as { cartas: Carta[] }).cartas.length).toBe(5);
    for (let i = 0; i < 3; i++) t.j('1', 'responder', { cartas: [(topo(t) as { cartas: Carta[] }).cartas[0]] });
    expect([mao(t, '1').length, mao(t, '2').length, mao(t, '3').length, mao(t, '0').length]).toEqual([2, 1, 1, 1]);
  });
});

describe('promos: cartas do Meio-Dia', () => {
  it('Algemas prendem o turno a um naipe', () => {
    const [c, e] = [k('diligencia', '2C'), k('diligencia', '2H')];
    const t = m({ maos: [[], [c, e]], baralho: Array.from({ length: 8 }, () => k('errou')), extra: (G) => { G.evento = 'algemas'; } });
    passa(t);
    t.j('1', 'responder', { op: 'H' });
    t.j('1', 'jogar', c);
    expect(mao(t, '1')).toContain(c);
    t.j('1', 'jogar', e);
    expect(mao(t, '1')).not.toContain(e);
  });
  it('Algemas valem para a Flora', () => {
    const c = k('sela', '2C');
    const t = m({ maos: [[c]], pessoas: ['flora'], extra: (G) => { G.evento = 'algemas'; G.algemas = 'H'; } });
    t.j('0', 'poder', { nome: 'flora', cartas: [c], alvo: '1' });
    expect(mao(t, '0')).toEqual([c]);
  });
  it('Nova Cara troca o personagem, com 2 vidas', () => {
    const t = m({ extra: (G) => { G.evento = 'identidade'; G.jog['1'].reserva = 'tio'; } });
    passa(t);
    t.j('1', 'responder', { op: 'trocar' });
    expect(jog(t, '1')).toMatchObject({ pessoa: 'tio', vida: 2 });
  });
});
