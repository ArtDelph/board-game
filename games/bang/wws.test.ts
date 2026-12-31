// Fonte: faces oficiais das cartas do Wild West Show e o manual do Expansion Pack (docs/bang.md).
import { describe, expect, it } from 'vitest';
import { EVENTOS, pilhaDoEspetaculo } from './eventos';
import { k, mesa, type Cena } from './apoio-teste';

const com = (wws: string, o: Cena = {}) => mesa({ ...o, extra: (G) => { G.wws = wws; o.extra?.(G); } });
const vida = (t: ReturnType<typeof mesa>, p: string) => t.G.jog[p].vida;
const naMao = (t: ReturnType<typeof mesa>, p: string) => t.G.jog[p].mao.length;
const passa = (t: ReturnType<typeof mesa>) => t.j('0', 'encerrar');

describe('wild west show: cartas', () => {
  it('10 na pilha, a final por baixo', () => {
    const pilha = pilhaDoEspetaculo(['wws'], (a) => [...a]);
    expect([pilha.length, pilha[0], Object.values(EVENTOS).filter((e) => e.de === 'wws').length]).toEqual([10, 'espetaculo', 10]);
  });
  it('Diligencia compra e vira a proxima', () => {
    const d = k('diligencia');
    const t = mesa({ maos: [[d]], extra: (G) => { G.show = ['espetaculo', 'exigente']; } });
    t.j('0', 'jogar', d);
    expect([t.G.wws, naMao(t, '0'), t.G.show]).toEqual(['exigente', 2, ['espetaculo']]);
  });
  it('Dona Exigente: menos de 3 cartas perde 1', () => {
    const t = com('exigente');
    passa(t);
    expect(vida(t, '0')).toBe(3);
  });
  it('Seu Valentim: troca a mao no comeco do turno', () => {
    const velhas = [k('sela'), k('sela')];
    const t = com('valentim', { maos: [[], velhas] });
    passa(t);
    expect(naMao(t, '1')).toBe(4);
    expect(t.G.jog['1'].mao).not.toContain(velhas[0]);
  });
  it('Acerto de Contas: carta qualquer vira Tiro, Tiro vira Errou', () => {
    const [b, a] = [k('barril'), k('tiro')];
    const t = com('acerto', { maos: [[b], [a]] });
    expect(t.j('0', 'jogar', b, { alvo: '1', comoTiro: true })).toBe(true);
    expect(t.j('1', 'responder', { cartas: [a] })).toBe(true);
    expect([vida(t, '1'), t.G.tiros, t.G.jog['0'].mesa.length]).toEqual([4, 1, 0]);
  });
  it('Campo-Santo: eliminado volta com 1 vida', () => {
    const t = com('camposanto', { vidas: [4, 0, 4, 4] });
    passa(t);
    expect([t.G.vez, vida(t, '1'), t.G.jog['1'].vivo, naMao(t, '1')]).toEqual(['1', 1, true, 2]);
  });
  it('Dama da Rosa: troca de lugar e a outra pessoa perde o turno', () => {
    const t = com('damarosa');
    expect(t.j('0', 'poder', { nome: 'troca' })).toBe(true);
    expect(t.G.ordem).toEqual(['3', '1', '2', '0']);
    passa(t);
    expect(t.G.vez).toBe('1');
  });
  it('Dona Furia: obriga a jogar; sem a carta, mostra a mao', () => {
    const a = k('tiro');
    const t = com('furia', { maos: [[], [a]] });
    expect(t.j('0', 'poder', { nome: 'furia', alvo: '1', tipo: 'tiro', alvo2: '2' })).toBe(true);
    expect([t.G.vez, t.G.tiros, t.G.pilha.at(-1).alvo]).toEqual(['0', 0, '2']);
  });
  it('O Grande Espetaculo: Xerife cai e o jogo segue', () => {
    const a = k('tiro');
    const t = com('espetaculo', { vidas: [1, 4, 4, 4], maos: [[], [a]], extra: (G) => { G.vez = '1'; G.pilha = [{ k: 'jogar', p: '1', espera: '1' }]; } });
    t.j('1', 'jogar', a, { alvo: '0' });
    t.j('0', 'responder', { op: 'levar' });
    expect([t.G.jog['0'].vivo, t.G.vencedor]).toEqual([false, null]);
  });
});

describe('wild west show: personagens', () => {
  it('Grandao nao usa a carta Errou', () => {
    const [a, e] = [k('tiro'), k('errou')];
    const t = mesa({ maos: [[a], [e]], pessoas: ['ninguem', 'grandao'] });
    t.j('0', 'jogar', a, { alvo: '1' });
    expect(t.j('1', 'responder', { cartas: [e] })).toBe(false);
  });
  it('Pederneira troca 1 por 2', () => {
    const c = k('errou');
    const t = mesa({ maos: [[c], [k('sela'), k('sela'), k('sela')]], pessoas: ['flint'] });
    expect(t.j('0', 'poder', { nome: 'flint', alvo: '1', cartas: [c] })).toBe(true);
    expect([naMao(t, '0'), naMao(t, '1')]).toEqual([2, 2]);
  });
  it('Gil Recolhe fica com o excesso', () => {
    const m = [k('errou'), k('errou'), k('errou')];
    const t = mesa({ maos: [m], vidas: [2], pessoas: ['ninguem', 'ninguem', 'recolhe'] });
    passa(t);
    t.j('0', 'responder', { cartas: [m[0]] });
    expect(t.G.jog['2'].mao).toEqual([m[0]]);
  });
  it('Repique repete a carta marrom', () => {
    const [d, a] = [k('diligencia'), k('tiro')];
    const t = mesa({ maos: [[d, a]], pessoas: ['repique'] });
    t.j('0', 'jogar', d);
    expect(t.j('0', 'poder', { nome: 'repique', cartas: [a] })).toBe(true);
    expect(naMao(t, '0')).toBe(4);
  });
  it('Terencio escapa fora de espadas', () => {
    for (const [naipe, vivo] of [['2H', true], ['2S', false]] as const) {
      const a = k('tiro');
      const t = mesa({ maos: [[a]], pessoas: ['ninguem', 'terencio'], vidas: [4, 1], baralho: [k('errou'), k('errou', naipe)] });
      t.j('0', 'jogar', a, { alvo: '1' });
      t.j('1', 'responder', { op: 'levar' });
      expect(t.G.jog['1'].vivo).toBe(vivo);
    }
  });
  it('Tenorio guarda a carta da sorte', () => {
    const a = k('tiro');
    const t = mesa({ maos: [[a]], mesas: [[], [k('barril')]], pessoas: ['ninguem', 'ninguem', 'tenorio'], baralho: [k('errou', '3H')] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'barril' });
    expect(naMao(t, '2')).toBe(1);
  });
  it('Iolanda recebe 1 de quem tem mais cartas', () => {
    const c = k('sela');
    const t = mesa({ maos: [[c]], pessoas: ['ninguem', 'iolanda'] });
    passa(t);
    expect(t.j('0', 'responder', { cartas: [c] })).toBe(true);
    expect(naMao(t, '1')).toBe(3);
  });
});
