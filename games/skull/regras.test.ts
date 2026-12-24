// Fonte: games/ajuda.ts (bloco skull). Nao ha docs/skull.md nem manual em docs/manuais.
import { describe, it, expect } from 'vitest';
import { SkullGame, type Disco } from './game';
import { cena } from '../_teste/util';

/** Pilhas do fundo para o topo; a mao e o resto. Vez do jogador 0. */
function mesa(pilhas: string[], extra?: (G: any) => void) {
  return cena(SkullGame, pilhas.length, (G) => {
    pilhas.forEach((s, i) => {
      const p = String(i);
      G.pilha[p] = [...s] as Disco[];
      const mao = [...G.discos[p]];
      for (const d of G.pilha[p]) mao.splice(mao.indexOf(d), 1);
      G.mao[p] = mao;
    });
    extra?.(G);
  });
}
/** 0 aposta n e os outros passam. */
const desafiar = (t: ReturnType<typeof mesa>, n: number) => {
  expect(t.j('0', 'apostar', n)).toBe(true);
  for (let i = 1; i < t.ctx.numPlayers && t.G.etapa === 'apostar'; i++) expect(t.j(String(i), 'passar')).toBe(true);
};

describe('skull: preparo e apostas', () => {
  it('"Cada um tem 4 discos: 3 rosas e 1 caveira"', () => expect(cena(SkullGame, 3).G.discos['2']).toEqual(['r', 'r', 'r', 'c']));
  it('so aposta depois que todos colocaram 1 disco', () => {
    const t = cena(SkullGame, 3);
    expect(t.j('0', 'apostar', 1)).toBe(false);
    for (const p of ['0', '1', '2']) expect(t.j(p, 'colocar', 'r')).toBe(true);
    expect(t.j('0', 'apostar', 4)).toBe(false);
    expect(t.j('0', 'apostar', 2)).toBe(true);
    expect(t.j('1', 'colocar', 'r')).toBe(false);
    expect(t.j('1', 'apostar', 2)).toBe(false);
    expect(t.j('1', 'apostar', 3)).toBe(true); // aposta maxima: ja revela
    expect([t.G.etapa, t.G.apostador]).not.toEqual(['apostar', '1']);
  });
  it('"Quem fica por último é o desafiante"; quem passou nao volta', () => {
    const t = mesa(['r', 'r', 'r']);
    t.j('0', 'apostar', 1); t.j('1', 'passar');
    expect(t.j('2', 'apostar', 2)).toBe(true);
    expect(t.ctx.currentPlayer).toBe('0');
    t.j('0', 'passar');
    expect([t.G.apostador, t.ctx.currentPlayer]).toEqual(['2', '2']);
  });
});

describe('skull: revelacao e pontos', () => {
  it('"Achou só rosas até a aposta: ganha 1 ponto"', () => {
    const t = mesa(['r', 'r', 'cr']);
    desafiar(t, 2);
    expect(t.j('0', 'revelar', '2')).toBe(true);
    expect([t.G.etapa, t.G.sucesso, t.G.pontos['0']]).toEqual(['fim', true, 1]);
  });
  it('caveira de outro: perde um disco e o desafiante comeca a proxima', () => {
    const t = mesa(['r', 'c', 'r']);
    desafiar(t, 2);
    t.j('0', 'revelar', '1');
    expect([t.G.etapa, t.G.caveiraDe, t.G.discos['0'].length]).toEqual(['fim', '1', 3]);
    expect(t.j('0', 'continuar')).toBe(true);
    expect([t.G.etapa, t.ctx.currentPlayer, t.G.mao['0'].length]).toEqual(['colocar', '0', 3]);
  });
  it('"à escolha se for a sua"', () => {
    const t = mesa(['c', 'r', 'r']);
    desafiar(t, 2);
    expect(t.G.etapa).toBe('perda');
    expect(t.j('1', 'descartar', 'r')).toBe(false);
    expect(t.j('0', 'descartar', 'c')).toBe(true);
    expect(t.G.discos['0']).toEqual(['r', 'r', 'r']);
  });
  it('"vencer 2 desafios"', () => {
    const t = mesa(['r', 'r', 'r'], (G) => { G.pontos['0'] = 1; });
    desafiar(t, 2);
    t.j('0', 'revelar', '1');
    expect(t.ctx.gameover).toMatchObject({ winner: '0' });
  });
  it('"Quem fica sem discos é eliminado": o dono da caveira comeca', () => {
    const t = mesa(['r', 'r', 'c'], (G) => { G.discos['0'] = ['r']; G.pilha['0'] = ['r']; G.mao['0'] = []; });
    desafiar(t, 2);
    t.j('0', 'revelar', '2');
    expect(t.G.discos['0']).toEqual([]);
    expect(t.ctx.gameover).toBeUndefined();
    expect(t.j('0', 'continuar')).toBe(true);
    expect(t.ctx.currentPlayer).toBe('2');
    t.j('2', 'colocar', 'r'); t.j('1', 'colocar', 'r');
    expect(t.ctx.currentPlayer).toBe('2');
  });
  it('"ou o último jogador com discos"', () => {
    const t = mesa(['r', 'c', ''], (G) => { G.discos['2'] = []; G.mao['2'] = []; G.discos['0'] = ['r']; G.mao['0'] = []; G.pilha['0'] = ['r']; });
    t.j('0', 'apostar', 2); t.j('1', 'passar');
    t.j('0', 'revelar', '1');
    expect(t.ctx.gameover).toMatchObject({ winner: '1' });
  });
  // DIFERENCA codigo x ajuda: aposta menor que a propria pilha para antes da caveira que esta embaixo.
  it.fails('"O desafiante revela primeiro todos os seus próprios discos"', () => {
    const t = mesa(['cr', 'r', 'r']);
    desafiar(t, 1);
    expect([t.G.reveladas['0'], t.G.sucesso]).toEqual([2, false]);
  });
});
