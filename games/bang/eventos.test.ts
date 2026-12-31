// Fonte: faces oficiais das cartas de High Noon e A Fistful of Cards e o manual (docs/bang.md).
import { describe, expect, it } from 'vitest';
import { cena } from '../_teste/util';
import { BangGame, type BangState } from './game';
import { EVENTOS, pilhaDeEventos } from './eventos';
import { distancia } from './motor';
import { k, mesa, type Cena } from './apoio-teste';

const com = (evento: string, o: Cena = {}) => mesa({ ...o, extra: (G) => { G.evento = evento; o.extra?.(G); } });
const vida = (t: ReturnType<typeof mesa>, p: string) => t.G.jog[p].vida;
const naMao = (t: ReturnType<typeof mesa>, p: string) => t.G.jog[p].mao.length;
const topo = (t: ReturnType<typeof mesa>) => t.G.pilha.at(-1);
const passa = (t: ReturnType<typeof mesa>) => t.j('0', 'encerrar');

describe('eventos: pilha', () => {
  const mistura = <T>(a: T[]) => [...a];
  it('13 e 15 cartas; a final fica no fundo', () => {
    expect(Object.values(EVENTOS).filter((e) => e.de === 'hn')).toHaveLength(13);
    expect(Object.values(EVENTOS).filter((e) => e.de === 'fof')).toHaveLength(15);
    expect([pilhaDeEventos(['hn'], mistura).length, pilhaDeEventos(['hn'], mistura)[0]]).toEqual([13, 'solpino']);
    expect([pilhaDeEventos(['fof'], mistura).length, pilhaDeEventos(['fof'], mistura)[0]]).toEqual([15, 'chumbo']);
    expect(pilhaDeEventos(['hn', 'fof'], mistura)).toHaveLength(13);
  });
  it('com 3 jogadores nao ha eventos', () => expect(cena(BangGame, 3, undefined, { expansoes: ['hn'] }).G.eventos).toEqual([]));
  it('o Xerife vira o primeiro evento no 2o turno dele', () => {
    const t = mesa({ extra: (G: BangState) => { G.turnosXerife = 1; G.eventos = ['solpino', 'sede']; G.vez = '3'; G.pilha = [{ k: 'jogar', p: '3', espera: '3' }]; } });
    t.j('3', 'encerrar');
    expect([t.G.evento, t.G.vez, naMao(t, '0')]).toEqual(['sede', '0', 1]);
  });
});

describe('eventos: efeitos', () => {
  it('Sermao: sem Tiro no proprio turno', () => {
    const a = k('tiro');
    expect(com('sermao', { maos: [[a]] }).j('0', 'jogar', a, { alvo: '1' })).toBe(false);
  });
  it('Tiroteio: 2 Tiros', () => {
    const [a, b, c] = [k('tiro'), k('tiro'), k('tiro')];
    const t = com('tiroteio', { maos: [[a, b, c]] });
    for (const x of [a, b]) { expect(t.j('0', 'jogar', x, { alvo: '1' })).toBe(true); t.j('1', 'responder', { op: 'levar' }); }
    expect(t.j('0', 'jogar', c, { alvo: '1' })).toBe(false);
  });
  it('Pregador: sem Cerveja, nem no sufoco', () => {
    const [a, c] = [k('tiro'), k('cerveja')];
    const t = com('pastor', { maos: [[a], [c]], vidas: [3, 1] });
    t.j('0', 'jogar', a, { alvo: '1' });
    t.j('1', 'responder', { op: 'levar' });
    expect(t.G.jog['1'].vivo).toBe(false);
  });
  it.each([['sede', 1], ['estacao', 3]])('%s: compra %i', (e, n) => {
    const t = com(e);
    passa(t);
    expect(naMao(t, '1')).toBe(n);
  });
  it('Praga faz o Barril falhar; Bencao faz acertar', () => {
    for (const [e, v] of [['praga', 3], ['bencao', 4]] as const) {
      const a = k('tiro');
      const t = com(e, { maos: [[a]], mesas: [[], [k('barril')]], baralho: [k('errou', '2H')] });
      t.j('0', 'jogar', a, { alvo: '1' });
      if (e === 'praga') t.j('1', 'responder', { op: 'levar' });
      expect(vida(t, '1')).toBe(v);
    }
  });
  it('Febre do Garimpo: volta anti-horaria', () => {
    const t = com('garimpo');
    passa(t);
    expect(t.G.vez).toBe('3');
  });
  it('Ressaca tira os poderes; Tocaia poe todos a 1', () => {
    expect(distancia(com('ressaca', { pessoas: ['ninguem', 'paulina'] }).G, '0', '1')).toBe(1);
    expect(distancia(com('tocaia', { n: 6, mesas: [[], [], [], [k('alazao')]] }).G, '0', '3')).toBe(2);
  });
  it('Sol a Pino: perde 1 no comeco do turno', () => {
    const t = com('solpino');
    passa(t);
    expect(vida(t, '1')).toBe(3);
  });
  it('Chuva de Chumbo: um tiro por carta na mao', () => {
    const t = com('chumbo', { maos: [[], [k('errou'), k('tiro')]] });
    passa(t);
    expect(topo(t)).toMatchObject({ k: 'tiro', alvo: '1' });
    t.j('1', 'responder', { cartas: [t.G.jog['1'].mao[0]] });
    t.j('1', 'responder', { op: 'levar' });
    expect(vida(t, '1')).toBe(3);
  });
  it('Cidade Fantasma: morto joga, compra 3 e sai', () => {
    const t = com('fantasma', { vidas: [4, 0, 4, 4] });
    passa(t);
    expect([t.G.vez, naMao(t, '1'), t.G.jog['1'].fantasma]).toEqual(['1', 3, true]);
    t.j('1', 'encerrar');
    // ao sair de novo, o fantasma escolhe a ordem do descarte
    expect(t.j('1', 'responder', { cartas: [] })).toBe(true);
    expect([t.G.jog['1'].vivo, naMao(t, '1'), t.G.vez]).toEqual([false, 0, '2']);
  });
  it('Volta do Finado: 2 vidas, 2 cartas e mais a compra', () => {
    const t = com('morto', { vidas: [4, 0, 4, 4], extra: (G) => { G.primeiroMorto = '1'; } });
    passa(t);
    expect([t.G.vez, vida(t, '1'), naMao(t, '1')]).toEqual(['1', 2, 4]);
  });
  it('Laco: cartas na mesa nao valem', () => {
    const t = com('laco', { mesas: [[k('alavanca'), k('luneta')], [k('dinamite'), k('cadeia')]] });
    expect(distancia(t.G, '0', '2')).toBe(2);
    passa(t);
    expect(t.G.pilha.at(-1)).toMatchObject({ k: 'jogar', p: '1' });
  });
  it('O Juiz: nada vai para a mesa', () => {
    const c = k('barril');
    expect(com('juiz', { maos: [[c]] }).j('0', 'jogar', c)).toBe(false);
  });
  it('Lei do Oeste: tem que jogar a 2a carta', () => {
    const t = com('leioeste', { baralho: [k('diligencia'), k('errou')] });
    passa(t);
    expect(t.j('1', 'encerrar')).toBe(false);
    expect(t.j('1', 'jogar', t.G.obrigado)).toBe(true);
    expect(t.j('1', 'encerrar')).toBe(true);
  });
  it('Aguardente: pula a compra e cura', () => {
    const t = com('aguardente', { vidas: [4, 2] });
    passa(t);
    t.j('1', 'responder', { op: 'pular' });
    expect([vida(t, '1'), naMao(t, '1')]).toEqual([3, 0]);
  });
  it('Cacto: acertou fica, errou vai jogar', () => {
    const t = com('cacto', { baralho: [k('errou', '2S'), k('errou', '2H')] });
    passa(t);
    t.j('1', 'responder', { op: 'vermelho' });
    t.j('1', 'responder', { op: 'vermelho' });
    expect([naMao(t, '1'), topo(t).k]).toEqual([1, 'jogar']);
  });
  it('Mina: compra do descarte', () => {
    const [a, b] = [k('barril'), k('sela')];
    const t = com('mina', { descarte: [a, b] });
    passa(t);
    expect(t.G.jog['1'].mao).toEqual([b, a]);
  });
  it('Rancho: troca depois da compra', () => {
    const t = com('rancho');
    passa(t);
    expect(t.j('1', 'responder', { cartas: [t.G.jog['1'].mao[0]] })).toBe(true);
    expect([naMao(t, '1'), t.G.descarte.length]).toEqual([2, 1]);
  });
  it('Pacto de Sangue: da 1 vida', () => {
    const t = com('pacto', { vidas: [2, 4] });
    passa(t);
    expect(t.j('1', 'responder', { alvo: '0' })).toBe(true);
    expect([vida(t, '0'), vida(t, '1')]).toEqual([3, 3]);
  });
  it('Vinganca: copas da turno extra, uma vez', () => {
    const t = com('vinganca', { baralho: [...Array.from({ length: 6 }, () => k('errou', '2H'))] });
    passa(t);
    expect(t.G.vez).toBe('0');
    t.j('0', 'encerrar');
    t.j('0', 'responder', { cartas: t.G.jog['0'].mao });
    expect(t.G.vez).not.toBe('0');
  });
  it('Franco-Atirador exige 2 Errou', () => {
    const [a, b, e] = [k('tiro'), k('tiro'), k('errou')];
    const t = com('franco', { maos: [[a, b], [e]] });
    expect(t.j('0', 'poder', { nome: 'franco', alvo: '1', cartas: [a, b] })).toBe(true);
    t.j('1', 'responder', { cartas: [e] });
    t.j('1', 'responder', { op: 'levar' });
    expect(vida(t, '1')).toBe(3);
  });
  it('Ricochete derruba carta da mesa', () => {
    const [a, l] = [k('tiro'), k('luneta')];
    const t = com('ricochete', { maos: [[a]], mesas: [[], [], [l]] });
    expect(t.j('0', 'poder', { nome: 'ricochete', alvo: '2', item: l, cartas: [a] })).toBe(true);
    t.j('2', 'responder', { op: 'levar' });
    expect(t.G.jog['2'].mesa).toEqual([]);
  });
});
