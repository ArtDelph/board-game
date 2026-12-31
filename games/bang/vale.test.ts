// Fonte: faces oficiais de The Valley of Shadows e o manual do Expansion Pack (docs/bang.md).
import { describe, expect, it } from 'vitest';
import { k, mesa } from './apoio-teste';

type T = ReturnType<typeof mesa>;
const vida = (t: T, p: string) => t.G.jog[p].vida;
const mao = (t: T, p: string): string[] => t.G.jog[p].mao;
const topo = (t: T) => t.G.pilha.at(-1);
const passa = (t: T) => t.j('0', 'encerrar');

describe('vale das sombras: cartas', () => {
  it('Salvo! impede o dano fatal e compra 2 do monte', () => {
    const [a, s] = [k('tiro'), k('salvo')];
    const t = mesa({ maos: [[a], [], [s]], vidas: [4, 1, 4, 4] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect(t.j('2', 'responder', { cartas: [s], op: 'monte' })).toBe(true);
    expect([vida(t, '1'), t.G.jog['1'].vivo, mao(t, '2').length]).toEqual([1, true, 2]);
  });
  it('Salvo! tirando carta da mao do Muralha leva Tiro', () => {
    const [a, s] = [k('tiro'), k('salvo')];
    const t = mesa({ maos: [[a], [k('sela'), k('sela')], [s]], pessoas: ['', 'muralha'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    t.j('2', 'responder', { cartas: [s], op: 'mao' });
    expect([mao(t, '2').length, topo(t).k, topo(t).alvo]).toEqual([2, 'tiro', '2']);
  });
  it('Coice desvia e devolve um Tiro', () => {
    const [a, c] = [k('tiro'), k('coice')];
    const t = mesa({ maos: [[a], [c]] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { cartas: [c] });
    expect([vida(t, '1'), topo(t).k, topo(t).alvo]).toEqual([4, 'tiro', '0']);
  });
  it('Mira tira 2 vidas', () => {
    const [a, m] = [k('tiro'), k('mira')];
    const t = mesa({ maos: [[a, m]] });
    expect(t.j('0', 'jogar', a, { alvo: '1', mira: m })).toBe(true);
    t.j('1', 'responder', { op: 'levar' });
    expect(vida(t, '1')).toBe(2);
  });
  it('Muralha atira antes de perder a carta no Surrupio e no Despejo', () => {
    for (const tipo of ['surrupio', 'despejo']) {
      const [a, s] = [k(tipo), k('sela')];
      const t = mesa({ maos: [[a]], mesas: [[], [s]], pessoas: ['', 'muralha'] });
      expect(t.j('0', 'jogar', a, { alvo: '1', item: s })).toBe(true);
      expect([topo(t).alvo, t.G.jog['1'].mesa.length]).toEqual(['0', 1]);
      t.j('0', 'responder', { op: 'levar' });
      expect([vida(t, '0'), t.G.jog['1'].mesa.length, mao(t, '0').length]).toEqual([3, 0, tipo === 'surrupio' ? 1 : 0]);
    }
  });
  it('Fuga livra do Duelo e da Emboscada', () => {
    for (const tipo of ['duelo', 'emboscada']) {
      const [a, f] = [k(tipo), k('fuga')];
      const t = mesa({ maos: [[a], [f]], vidas: [4, 4, 4, 4] });
      t.j('0', 'jogar', a, tipo === 'duelo' ? { alvo: '1' } : {});
      expect(topo(t).k).toBe('escapar');
      expect(t.j('1', 'responder', { cartas: [f] })).toBe(true);
      expect([vida(t, '1'), mao(t, '1').length]).toEqual([4, 0]);
    }
  });
  it('Fuga vale contra a Rajada de Leque, que exige o segundo alvo', () => {
    const [a, f] = [k('leque'), k('fuga')];
    const t = mesa({ maos: [[a], [f]] });
    expect(t.j('0', 'jogar', a, { alvo: '1' })).toBe(false);
    expect(t.j('0', 'jogar', a, { alvo: '1', alvo2: '2' })).toBe(true);
    expect(t.j('1', 'responder', { cartas: [f] })).toBe(true);
    expect([topo(t).k, topo(t).alvo]).toEqual(['tiro', '2']);
  });
  it('Poquer: sem As leva ate 2; com As nada; Fuga fica de fora', () => {
    const joga = (vn: string) => {
      const p = k('poquer');
      const cs = [k('sela', vn), k('barril', '3C'), k('fuga', '4C')];
      const t = mesa({ maos: [[p], [cs[0]], [cs[1]], [cs[2]]] });
      t.j('0', 'jogar', p);
      t.j('3', 'responder', { cartas: [cs[2]] });
      t.j('1', 'responder', { cartas: [cs[0]] });
      t.j('2', 'responder', { cartas: [cs[1]] });
      return { t, cs };
    };
    const sem = joga('2C');
    expect(sem.t.j('0', 'responder', { cartas: [sem.cs[0], sem.cs[1]] })).toBe(true);
    expect(mao(sem.t, '0').length).toBe(2);
    const com = joga('AS');
    expect([mao(com.t, '0').length, topo(com.t).k]).toEqual([0, 'jogar']);
  });
  it('Cabeca a Premio e Escopeta, inclusive com o Revolver Duplo', () => {
    const c = k('sela');
    const t = mesa({ maos: [[c], [k('sela')]], mesas: [[k('duplo')], [k('taglia')]] });
    expect(t.j('0', 'jogar', c, { alvo: '1', comoTiro: true })).toBe(true);
    t.j('1', 'responder', { op: 'levar' });
    expect([vida(t, '1'), mao(t, '0').length]).toEqual([3, 1]);
    const a = k('tiro');
    const e = mesa({ maos: [[a], [k('sela')]], mesas: [[k('escopeta')]] });
    e.j('0', 'jogar', a, { alvo: '1' });
    e.j('1', 'responder', { op: 'levar' });
    expect(topo(e).k).toBe('escopeta');
    e.j('1', 'responder', { cartas: [mao(e, '1')[0]] });
    expect([vida(e, '1'), mao(e, '1').length]).toEqual([3, 0]);
  });
  it('Cascavel age depois da Cadeia', () => {
    const t = mesa({ mesas: [[], [k('cadeia'), k('serpente')]], baralho: [k('sela', '2S'), k('sela', '2H')] });
    passa(t);
    expect([t.G.vez, vida(t, '1'), t.G.jog['1'].mesa.length]).toEqual(['1', 3, 1]);
  });
  it('Assombracao volta, nao perde vida e sai quando a carta sai', () => {
    const [g, a, d] = [k('assombro'), k('tiro'), k('despejo')];
    const t = mesa({ maos: [[g, a, d]], vidas: [4, 0, 4, 4] });
    expect(t.j('0', 'jogar', g, { alvo: '1' })).toBe(true);
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect([t.G.jog['1'].vivo, vida(t, '1')]).toEqual([true, 0]);
    t.j('0', 'jogar', d, { alvo: '1', item: g });
    expect(t.G.jog['1'].vivo).toBe(false);
  });
  it('o ultimo fora da lei assombrando segura o jogo ate a carta sair', () => {
    const [g, a, d] = [k('assombro'), k('tiro'), k('despejo')];
    const t = mesa({ maos: [[g, d, a]], vidas: [4, 4, 0, 1], papeis: ['xerife', 'ajudante', 'foradalei', 'foradalei'] });
    t.j('0', 'jogar', g, { alvo: '2' });
    t.j('0', 'jogar', a, { alvo: '3' });
    t.j('3', 'responder', { op: 'levar' });
    expect(t.G.vencedor).toBe(null);
    t.j('0', 'jogar', d, { alvo: '2', item: g });
    expect(t.G.vencedor).toBeTruthy();
  });
});

describe('vale das sombras: personagens', () => {
  it('Evelina troca 0, 1 ou 2 compras por tiros', () => {
    for (const alvos of [[], ['1'], ['1', '3']]) {
      const t = mesa({ pessoas: ['', 'evelina'] });
      passa(t);
      expect(topo(t).modo).toBe('evelina');
      expect(t.j('1', 'responder', { cartas: alvos.map((_, i) => ['2', '0'][i]) })).toBe(true);
      expect(mao(t, '1').length).toBe(2 - alvos.length);
    }
  });
  it('Zeca pega da mao do Muralha e leva um Tiro', () => {
    const t = mesa({ maos: [[], [], [k('sela')]], pessoas: ['', 'maoleve', 'muralha'] });
    passa(t);
    expect(t.j('1', 'responder', { alvo: '2' })).toBe(true);
    expect([topo(t).k, topo(t).alvo]).toEqual(['tiro', '1']);
    t.j('1', 'responder', { op: 'levar' });
    expect([vida(t, '1'), mao(t, '2').length]).toEqual([3, 0]);
  });
  it('Nestor compra 2 a mais sem azul na mesa; Flora atira com paus', () => {
    const t = mesa({ pessoas: ['', 'nestor'] });
    passa(t);
    expect(mao(t, '1').length).toBe(4);
    const c = k('sela', '5C');
    const f = mesa({ maos: [[c]], pessoas: ['flora'] });
    expect(f.j('0', 'poder', { nome: 'flora', alvo: '1', cartas: [c] })).toBe(true);
    expect([topo(f).alvo, f.G.tiros]).toEqual(['1', 0]);
  });
});
