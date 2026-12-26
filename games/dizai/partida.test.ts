import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cena, malformados } from '../_teste/util';
import { chave } from '../festa';
import { CATEGORIAS } from './categorias';
import { DizAiGame, topo } from './game';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

const iniciar = (n: number, d?: unknown) => {
  const c = cena(DizAiGame, n, undefined, d);
  c.j('0', 'comecar');
  return c;
};
/** A vez responde tudo com textos novos. */
const responder = (c: ReturnType<typeof iniciar>, tag: string) => {
  const p = c.G.vez;
  for (let i = 0; i < c.G.mesa.length; i++) if (c.G.vez === p && !c.G.mesa[i].feita) c.j(p, 'falar', i, `${tag} ${i}`);
};

describe('diz aí', () => {
  it('categorias sem repetição e suficientes para 10 jogadores com 5 cartas', () => {
    expect(CATEGORIAS.filter((w, i) => CATEGORIAS.findIndex((x) => chave(x) === chave(w)) !== i)).toEqual([]);
    expect(CATEGORIAS.length).toBeGreaterThanOrEqual(80);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(DizAiGame, 3, 's', { segundos: 'x', mao: -4 })).toEqual([]);
  });

  it('monta a mesa e esconde a mão alheia', () => {
    const c = iniciar(3);
    expect(c.G.mesa).toHaveLength(2);
    expect(c.G.monte).toHaveLength(7);
    const v = DizAiGame.playerView!({ G: c.G, ctx: c.ctx, playerID: '1' });
    expect(v.maos['1']).toHaveLength(3);
    expect(v.maos['0']).toEqual([]);
    expect(v.monte).toEqual([]);
  });

  it('responder as duas passa a vez e não aceita repetido', () => {
    const c = iniciar(2);
    const a = c.G.vez;
    c.j(a, 'falar', 0, 'Banana');
    c.j(a, 'falar', 1, 'Outra');
    expect(c.G.vez).not.toBe(a);
    c.j(c.G.vez, 'falar', 0, 'BANANA');
    expect(c.G.mesa[0].ditas).toHaveLength(1);
  });

  it('trocar empilha a carta e pagar leva a pilha inteira', () => {
    const c = iniciar(2);
    const a = c.G.vez;
    const carta = c.G.maos[a][0];
    c.j(a, 'trocar', 0, 0);
    expect(topo(c.G.mesa[0])).toBe(carta);
    expect(c.G.maos[a]).toHaveLength(2);
    c.j(a, 'pagar', c.G.mesa[0].id);
    expect(c.G.penas[a]).toBe(2);
  });

  it('juiz: primeiro avisa, depois penaliza', () => {
    const c = iniciar(2);
    const a = c.G.vez, b = a === '0' ? '1' : '0';
    c.j(a, 'falar', 0, 'um');
    c.j(a, 'falar', 1, 'dois');
    c.j(b, 'juiz', c.G.mesa[0].id, 0);
    expect(c.G.penas[a]).toBe(0);
    c.j(b, 'juiz', c.G.mesa[1].id, 0);
    expect(c.G.penas[a]).toBe(1);
    expect(c.G.vez).toBe(b);
  });

  it('acaba quando alguém paga sem monte; vence quem tem menos', () => {
    const c = iniciar(2);
    for (let k = 0; k < 20 && c.G.fase === 'vez'; k++) c.j(c.G.vez, 'pagar', c.G.mesa.find((s: any) => !s.feita)!.id);
    expect(c.G.fase).toBe('fim');
    expect(c.G.vencedores.length).toBeGreaterThan(0);
  });

  it('partida só respondendo continua sem travar', () => {
    const c = iniciar(4);
    for (let k = 0; k < 12; k++) responder(c, `r${k}`);
    expect(c.G.fase).toBe('vez');
  });
});
