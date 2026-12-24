// Fonte: docs/buraco.md (trechos citados nos nomes).
import { describe, it, expect } from 'vitest';
import { BuracoGame, analisar, anexo, tipoCanastra, valorCarta, type Carta, type Jogo } from './game';
import { cena } from '../_teste/util';

let seq = 1000;
const N = { p: 'club', c: 'heart', e: 'spade', o: 'diamond' } as const;
/** '7c' = 7 de copas; 'Ae'; 'Kp'; '*' = joker. */
const c = (s: string): Carta => (s === '*' ? { id: seq++, n: '', v: 0 }
  : { id: seq++, n: N[s.slice(-1) as 'p'], v: ({ A: 1, J: 11, Q: 12, K: 13 } as any)[s.slice(0, -1)] ?? Number(s.slice(0, -1)) });
const cs = (s: string) => (s ? s.split(' ').map(c) : []);
const jogo = (s: string): Jogo => { const a = analisar(cs(s)); return { cartas: a.ordem!, tipo: a.tipo!, limpo: !!a.limpo, naipe: a.naipe }; };
const ids = (m: Carta[]) => m.map((x) => x.id);

function mesa(o: { mao0?: string; mao1?: string; jogos0?: string[]; jogos1?: string[]; lixo?: string; etapa?: string; morto0?: boolean; morto1?: boolean; extra?: (G: any) => void }) {
  return cena(BuracoGame, 2, (G) => {
    G.maos['0'] = cs(o.mao0 ?? '4p 9c Ke');
    G.maos['1'] = cs(o.mao1 ?? '4o 9o Ko');
    G.jogos = [(o.jogos0 ?? []).map(jogo), (o.jogos1 ?? []).map(jogo)];
    if (o.lixo !== undefined) G.lixo = cs(o.lixo);
    G.etapa = o.etapa ?? 'jogar';
    G.mortoTomado = [!!o.morto0, !!o.morto1];
    o.extra?.(G);
  });
}
const limpa = '3e 4e 5e 6e 7e 8e 9e';

describe('buraco: jogos validos', () => {
  it.each([['Ac 2c 3c', true], ['Qc Kc Ac', true], ['Kc Ac 2c', true], ['7c 7e 7o', true], ['5c 6c 7c', true], ['5c 2e 7c', true], ['5c * 7c', true],
    ['5c 6c', false], ['5c 6e 7c', false], ['Kc Ac 3c', false], ['5c * * 8c', false], ['5c * 2e', false], ['7c 7e * 2o', false]])('%s -> %s', (m, ok) => {
    expect(analisar(cs(m)).ok).toBe(ok);
  });
  it('"sem dar a volta": Q K A 2 3 nao vale', () => expect(analisar(cs('Qc Kc Ac 2c 3c')).ok).toBe(false));
  it('"O 2 do naipe na sua posição natural conta como carta natural"', () => expect(analisar(cs('Ac 2c 3c')).limpo).toBe(true));
  it('"Curinga = 2 ou joker": 2 fora de posicao suja o jogo', () => expect(analisar(cs('5c 2c 7c')).limpo).toBe(false));
});

describe('buraco: canastras e valores', () => {
  it('"joker 50, 2 = 20, A = 15, 8 a K = 10, 3 a 7 = 5"', () => expect(cs('* 2c Ac 8c Kc 3c 7c').map(valorCarta)).toEqual([50, 20, 15, 10, 10, 5, 5]));
  it('"Canastra = jogo com 7+ cartas": limpa, suja e menos de 7', () => {
    expect(tipoCanastra(jogo(limpa))).toBe('limpa');
    expect(tipoCanastra(jogo('3e 4e 5e * 7e 8e 9e'))).toBe('suja');
    expect(tipoCanastra(jogo('3e 4e 5e 6e 7e 8e'))).toBeNull();
  });
  it.each(['Ac 2c 3c 4c 5c 6c 7c 8c 9c 10c Jc Qc Kc', '2c 3c 4c 5c 6c 7c 8c 9c 10c Jc Qc Kc Ac'])('"real = A a K ou 2 a A": %s', (m) => {
    expect(tipoCanastra(jogo(m))).toBe('real');
  });
  it('"Canastra limpa não aceita curinga depois"', () => {
    expect(anexo(jogo(limpa), cs('*'))).toBeNull();
    expect(anexo(jogo(limpa), cs('10e'))).not.toBeNull();
  });
});

describe('buraco: morto, bater e pontuacao', () => {
  it('"Mão vazia: pega o morto da equipe e continua" (baixando tudo)', () => {
    const t = mesa({ mao0: '5c 6c 7c' });
    expect(t.j('0', 'baixar', ids(t.G.maos['0']))).toBe(true);
    expect(t.G.maos['0']).toHaveLength(11);
    expect([t.G.mortoTomado[0], t.ctx.currentPlayer, t.G.etapa]).toEqual([true, '0', 'jogar']);
  });
  it('mao vazia no descarte: pega o morto e passa a vez', () => {
    const t = mesa({ mao0: '5c' });
    expect(t.j('0', 'descartar', t.G.maos['0'][0].id)).toBe(true);
    expect(t.G.maos['0']).toHaveLength(11);
    expect(t.ctx.currentPlayer).toBe('1');
  });
  it('"bate (exige 1 canastra, +100)" e a conta da rodada', () => {
    const t = mesa({ mao0: 'Kc', mao1: '* 2o 3o', jogos0: [limpa], jogos1: ['5o 6o 7o'], morto0: true });
    expect(t.j('0', 'descartar', t.G.maos['0'][0].id)).toBe(true);
    const [a, b] = t.G.resumo;
    // 3..7 = 5*5, 8 e 9 = 2*10
    expect(a).toEqual({ baixado: 45, canastras: 200, bate: 100, mao: 0, morto: 0, total: 345 });
    expect(b).toEqual({ baixado: 15, canastras: 0, bate: 0, mao: 75, morto: 100, total: -160 });
    expect(t.G.pontos).toEqual([345, -160]);
  });
  it('sem canastra nao bate', () => {
    const t = mesa({ mao0: '5c 6c 7c', morto0: true });
    expect(t.j('0', 'baixar', ids(t.G.maos['0']))).toBe(false);
    const u = mesa({ mao0: 'Kc', morto0: true });
    expect(u.j('0', 'descartar', u.G.maos['0'][0].id)).toBe(false);
  });
  it('"Não se pode ficar com 1 carta sem morto e sem canastra" (baixando)', () => {
    const t = mesa({ mao0: '5c 6c 7c Ke', morto0: true });
    expect(t.j('0', 'baixar', ids(t.G.maos['0'].slice(0, 3)))).toBe(false);
  });
  // DIFERENCA codigo x doc: baixar recusa ficar com 1 carta, mas descartar deixa.
  it.fails('"Não se pode ficar com 1 carta sem morto e sem canastra" (descartando)', () => {
    const t = mesa({ mao0: '5c Ke', morto0: true });
    expect(t.j('0', 'descartar', t.G.maos['0'][0].id)).toBe(false);
  });
  it('"Monte vazio ao comprar encerra a rodada sem bater"', () => {
    const t = mesa({ etapa: 'comprar', extra: (G) => { G.monte = []; } });
    expect(t.j('0', 'comprar')).toBe(true);
    expect([t.G.etapa, t.G.bateu]).toEqual(['fimMao', null]);
  });
  it('proxima mao redistribui 11 + 2 mortos de 11 + 1 no lixo', () => {
    const t = mesa({ etapa: 'comprar', extra: (G) => { G.monte = []; } });
    t.j('0', 'comprar');
    expect(t.j('0', 'proximaMao')).toBe(true);
    expect([t.G.maos['0'].length, t.G.maos['1'].length, t.G.mortos[0].length, t.G.mortos[1].length, t.G.lixo.length, t.G.monte.length]).toEqual([11, 11, 11, 11, 1, 63]);
    expect(t.ctx.currentPlayer).toBe('1');
  });
});

describe('buraco: meta', () => {
  const fecha = (pontos: number[]) => {
    const t = mesa({ etapa: 'comprar', mao0: '', mao1: '', morto0: true, morto1: true, extra: (G) => { G.monte = []; G.pontos = pontos; G.meta = 500; } });
    t.j('0', 'comprar');
    return t;
  };
  it('"Vence quem passar da meta com mais pontos"', () => expect(fecha([600, 700]).ctx.gameover).toMatchObject({ winner: '1' }));
  it('"empate continua"', () => expect(fecha([700, 700]).ctx.gameover).toBeUndefined());
  it('abaixo da meta continua', () => expect(fecha([495, 0]).ctx.gameover).toBeUndefined());
});

describe('buraco: lixo', () => {
  it('"só se a carta do topo puder ser usada em jogo no mesmo turno"', () => {
    const t = mesa({ mao0: '4p 9c Ke', lixo: '7o', etapa: 'comprar' });
    expect(t.j('0', 'pegarLixo')).toBe(false);
  });
  it('"é obrigatório usá-la": nao descarta antes de usar', () => {
    const t = mesa({ mao0: '5c 6c 9e Ke', lixo: '3p 7c', etapa: 'comprar' });
    expect(t.j('0', 'pegarLixo')).toBe(true);
    const nove = t.G.maos['0'].find((x: Carta) => x.v === 9).id;
    expect(t.j('0', 'descartar', nove)).toBe(false);
    const usa = t.G.maos['0'].filter((x: Carta) => x.n === 'heart').map((x: Carta) => x.id);
    expect(t.j('0', 'baixar', usa)).toBe(true);
    expect(t.j('0', 'descartar', nove)).toBe(true);
  });
  // Ja travou: aceitava o lixo quando usar o topo deixaria 1 ou 0 cartas sem canastra.
  // Depois baixar, anexar e descartar eram recusados e ninguem mais jogava.
  it('apos pegar o lixo sempre existe jogada (sem canastra, morto ja pego)', () => {
    const t = mesa({ mao0: '5c 6c', lixo: '7c', etapa: 'comprar', morto0: true });
    if (!t.j('0', 'pegarLixo')) return; // recusar o lixo tambem resolveria
    const m = t.G.maos['0'] as Carta[];
    const saiu = t.j('0', 'baixar', ids(m)) || m.some((x) => t.j('0', 'descartar', x.id));
    expect(saiu).toBe(true);
  });
  // Ja travou: as parceiras do topo podiam ir para outro jogo.
  it('apos gastar as parceiras do topo em outro jogo ainda existe jogada', () => {
    const t = mesa({ mao0: '5c 6c 5e 5o Ke Kp', lixo: '3p 7c', etapa: 'comprar' });
    expect(t.j('0', 'pegarLixo')).toBe(true); // o 7c entraria com 5c e 6c
    const id = (v: number, n: string) => t.G.maos['0'].find((q: Carta) => q.v === v && q.n === n).id;
    if (!t.j('0', 'baixar', [id(5, 'heart'), id(5, 'spade'), id(5, 'diamond')])) return; // recusar resolveria
    const m = t.G.maos['0'] as Carta[];
    expect(m.some((x) => t.j('0', 'descartar', x.id))).toBe(true);
  });
});
