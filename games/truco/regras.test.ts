// Fonte: docs/truco.md (trechos citados nos nomes).
import { describe, it, expect } from 'vitest';
import { TrucoGame, forca, type CartaTruco, type Naipe, type Valor } from './game';
import { cena } from '../_teste/util';

const N: Record<string, Naipe> = { p: 'club', c: 'heart', e: 'spade', o: 'diamond' };
/** '4p' = 4 de paus, 'Ae' = A de espadas... */
const c = (s: string): CartaTruco => ({ valor: ({ A: '1', Q: 'queen', J: 'jack', K: 'king' }[s[0]] ?? s[0]) as Valor, naipe: N[s[1]] });
const maos = (...m: string[]) => (G: any) => { m.forEach((x, i) => { G.maos[String(i)] = x.split(' ').map(c); }); G.vira = c('Ko'); };
/** 2 jogadores; vira K, entao a manilha e o A. */
const mesa = (a: string, b: string, extra?: (G: any) => void, setup?: unknown) => cena(TrucoGame, 2, (G) => { maos(a, b)(G); extra?.(G); }, setup);
/** Joga a rodada: cada um joga a carta do indice 0, na ordem da vez. */
const rodada = (t: ReturnType<typeof cena>) => { for (let i = 0; i < t.G.n; i++) expect(t.j(t.G.vez, 'jogar', 0)).toBe(true); };

describe('truco: forca das cartas', () => {
  it('"Ordem (fraca a forte): 4 5 6 7 Q J K A 2 3"', () => {
    const f = '4o 5o 6o 7e Qo Jo Ko Ao 2o 3o'.split(' ').map((s) => forca(c(s), null, 'fixa'));
    // fixa: 7 de ouros e A de espadas sao manilhas, por isso usam outros naipes aqui
    expect([...f].sort((a, b) => a - b)).toEqual(f);
  });
  it('"manilhas sempre acima; paus > copas > espadas > ouros"', () => {
    const v = ['Ap', 'Ac', 'Ae', 'Ao', '3p'].map((s) => forca(c(s), c('Ko'), 'virada'));
    expect([...v].sort((a, b) => b - a)).toEqual(v);
  });
  it('vira 3: a manilha da a volta e vira 4', () => expect(forca(c('4o'), c('3p'), 'virada')).toBeGreaterThan(forca(c('3o'), c('3p'), 'virada')));
  it('"fixa: 4 paus, 7 copas, A espadas, 7 ouros"', () => {
    const v = ['4p', '7c', 'Ae', '7o', '3p'].map((s) => forca(c(s), null, 'fixa'));
    expect([...v].sort((a, b) => b - a)).toEqual(v);
  });
});

describe('truco: decisao da mao', () => {
  it('melhor de 3: duas rodadas vencem a mao e valem 1', () => {
    const t = mesa('3p 3c 4o', '5o 6o 7p');
    rodada(t); rodada(t);
    expect(t.G.etapa).toBe('fim');
    expect(t.G.pontos).toEqual([1, 0]);
  });
  it('"1ª empata -> vale a 2ª"', () => {
    const t = mesa('3p 4o 4c', '3c 5o 6o');
    rodada(t); rodada(t);
    expect(t.G.resultado.time).toBe(1);
  });
  it('"2ª empata -> vale a 1ª"', () => {
    const t = mesa('2p 3c 4o', '5o 3p 6o');
    rodada(t); rodada(t);
    expect(t.G.resultado.time).toBe(0);
  });
  it('3ª empata depois de 1 a 1: vale a 1ª', () => {
    const t = mesa('2p 4o 3c', '5o 6o 3p');
    rodada(t); rodada(t); rodada(t);
    expect(t.G.resultado.time).toBe(0);
  });
  it('"3 empates -> time de quem começou a mão"', () => {
    const t = mesa('3p 2p Kp', '3c 2c Kc', (G) => { G.maoDe = '1'; G.vez = '1'; G.inicioRodada = '1'; });
    rodada(t); rodada(t); rodada(t);
    expect(t.G.resultado.time).toBe(1);
  });
  it('duplas: empate entre parceiros nao e empate', () => {
    const t = cena(TrucoGame, 4, maos('3p 3o 4o', '5o 5c 4c', '3c 4p 4e', '6o 6c 7c'));
    rodada(t);
    expect(t.G.rodadas).toEqual([0]);
  });
  it('"Cartas encobertas só na 2ª/3ª rodada; valem menos que qualquer carta aberta"', () => {
    const t = mesa('3p 3c 4o', '5o 6o 7p');
    expect(t.j('0', 'jogar', 0, true)).toBe(false);
    rodada(t);
    expect(t.j('0', 'jogar', 0, true)).toBe(true);
    expect(t.j('1', 'jogar', 0)).toBe(true);
    expect(t.G.rodadas).toEqual([0, 1]);
  });
  it('a proxima mao passa para o jogador seguinte', () => {
    const t = mesa('3p 3c 4o', '5o 6o 7p');
    rodada(t); rodada(t);
    expect(t.j('0', 'continuar')).toBe(true);
    expect([t.G.maoDe, t.G.vez, t.G.valor]).toEqual(['1', '1', 1]);
  });
});

describe('truco: apostas', () => {
  it('"pedido só na própria vez"; com pedido pendente ninguem joga', () => {
    const t = mesa('3p 3c 4o', '5o 6o 7p');
    expect(t.j('1', 'truco')).toBe(false);
    expect(t.j('0', 'truco')).toBe(true);
    expect(t.j('0', 'jogar', 0)).toBe(false);
    expect(t.j('0', 'aceitar')).toBe(false);
    expect(t.j('1', 'aceitar')).toBe(true);
    expect(t.G.valor).toBe(3);
  });
  it.each([[0, 1], [1, 3], [2, 6], [3, 9]])('"corre (quem pediu ganha o valor anterior)": apos %i aumentos vale %i', (aumentos, vale) => {
    const t = mesa('3p 3c 4o', '5o 6o 7p');
    expect(t.j('0', 'truco')).toBe(true);
    let quem = 1;
    for (let i = 0; i < aumentos; i++, quem = 1 - quem) expect(t.j(String(quem), 'aumentar')).toBe(true);
    expect(t.j(String(quem), 'correr')).toBe(true);
    expect(t.G.pontos[1 - quem]).toBe(vale);
  });
  it('12 e o teto', () => {
    const t = mesa('3p 3c 4o', '5o 6o 7p');
    t.j('0', 'truco'); t.j('1', 'aumentar'); t.j('0', 'aumentar'); t.j('1', 'aumentar');
    expect(t.G.pedido.valor).toBe(12);
    expect(t.j('0', 'aumentar')).toBe(false);
    expect(t.j('0', 'aceitar')).toBe(true);
    expect(t.j('0', 'truco')).toBe(false);
  });
  it('"Quem aceitou tem o direito do próximo aumento"', () => {
    const t = mesa('3p 3c 4o', '5o 6o 7p');
    t.j('0', 'truco'); t.j('1', 'aceitar');
    expect(t.j('0', 'truco')).toBe(false);
    expect(t.j('0', 'jogar', 0)).toBe(true);
    expect(t.j('1', 'truco')).toBe(true);
    expect(t.G.pedido.valor).toBe(6);
  });
  it('"em 3 jogadores qualquer adversário responde pelo pedido"', () => {
    const t = cena(TrucoGame, 3, maos('3p 3c 4o', '5o 6o 7p', 'Qo Jo Ko'));
    t.j('0', 'truco');
    expect(t.j('2', 'correr')).toBe(true);
    expect(t.G.pontos).toEqual([1, 0, 0]);
  });
});

describe('truco: mao de onze e fim de jogo', () => {
  const comPlacar = (a: number, b: number, setup?: unknown) => {
    const t = mesa('3p 3c 4o', '5o 6o 7p', (G) => { G.pontos = [a, b]; G.etapa = 'fim'; G.maoDe = '1'; }, setup);
    expect(t.j('0', 'continuar')).toBe(true);
    return t;
  };
  it('"time com 11 joga valendo 3 sem truco"', () => {
    const t = comPlacar(11, 5);
    expect(t.G.etapa).toBe('onze');
    expect(t.j('0', 'jogar', 0)).toBe(false);
    expect(t.j('1', 'aceitarOnze')).toBe(false);
    expect(t.j('0', 'aceitarOnze')).toBe(true);
    expect(t.G.valor).toBe(3);
    expect(t.j(t.G.vez, 'truco')).toBe(false);
  });
  it('"ou corre dando 1 ponto"', () => {
    const t = comPlacar(4, 11);
    expect(t.j('1', 'correrOnze')).toBe(true);
    expect(t.G.pontos).toEqual([5, 11]);
  });
  it('"Ambos com 11 = mão de ferro: vale 1, sem truco"', () => {
    const t = comPlacar(11, 11);
    expect([t.G.etapa, t.G.valor, t.G.semTruco]).toEqual(['jogo', 1, true]);
    expect(t.j(t.G.vez, 'truco')).toBe(false);
  });
  it('opcao onze desligada: joga normal com 11', () => {
    const t = comPlacar(11, 0, { onze: false });
    expect(t.G.etapa).toBe('jogo');
    expect(t.j(t.G.vez, 'truco')).toBe(true);
  });
  it('"Jogo até 12 pontos": gameover leva a dupla', () => {
    const t = cena(TrucoGame, 4, (G) => { G.pontos = [3, 9]; maos('3p 3c 4o', '5o 6o 7p', '4c 4e 5c', '6c 7e Qo')(G); });
    t.j('0', 'truco'); t.j('1', 'aceitar');
    t.j('0', 'jogar', 0); t.j('1', 'jogar', 0); t.j('2', 'jogar', 0); t.j('3', 'jogar', 0);
    t.j('0', 'jogar', 0); t.j('1', 'jogar', 0); t.j('2', 'jogar', 0); t.j('3', 'jogar', 0);
    expect(t.G.pontos).toEqual([6, 9]);
    t.j('0', 'continuar');
    t.j(t.G.vez, 'truco');
    const pediu = Number(t.G.pedido.por) % 2;
    t.j(String(1 - pediu), 'aumentar');
    t.j(String(pediu), 'aceitar');
    expect(t.G.valor).toBe(6);
    expect(t.ctx.gameover).toBeUndefined();
  });
  it('ao chegar a 12 o jogo acaba', () => {
    const t = mesa('3p 3c 4o', '5o 6o 7p', (G) => { G.pontos = [11, 11]; });
    rodada(t); rodada(t);
    expect(t.ctx.gameover).toMatchObject({ winner: '0', vencedores: ['0'] });
    expect(t.j('0', 'continuar')).toBe(false);
  });
});
