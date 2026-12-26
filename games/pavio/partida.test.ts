import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cena, malformados } from '../_teste/util';
import { carregarDicionario } from './dicionario';
import { ALFABETO, definirDicionario, PavioGame } from './game';

const falso = { existe: (p: string) => p !== 'caxx', trechos: ['ca'] };
const nova = (n = 2, setup?: unknown, ajuste?: (G: any) => void) => {
  const c = cena(PavioGame, n, ajuste, setup);
  c.j('0', 'comecar');
  return c;
};

describe('pavio', () => {
  beforeEach(() => { vi.useFakeTimers(); definirDicionario(falso); });
  afterEach(() => { vi.useRealTimers(); definirDicionario(null); });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(PavioGame, 3, 's', { pavio: 'x' })).toEqual([]);
  });

  it('passa a vez, recusa com motivo e não repete', () => {
    const c = nova();
    expect(c.j('1', 'palavra', 'casa')).toBe(false);
    c.j('0', 'palavra', 'bola');
    expect(c.G.recusa.motivo).toContain('CA');
    c.j('0', 'palavra', 'Caçada');
    expect([c.G.vez, c.G.ultima.palavra]).toEqual(['1', 'caçada']);
    c.j('1', 'palavra', 'cacada');
    expect(c.G.recusa.motivo).toContain('usada');
    c.j('1', 'palavra', 'caxx');
    expect(c.G.recusa.motivo).toContain('dicionário');
    expect(c.G.vez).toBe('1');
  });

  it('pavio não reinicia, garante 5 s a quem recebe e estourar custa vida', () => {
    const c = nova(2, { vidas: 1 });
    const prazo = c.G.estoura;
    expect(c.j('1', 'tique')).toBe(false);
    c.j('0', 'palavra', 'casa');
    expect(c.G.estoura).toBe(prazo);
    vi.setSystemTime(prazo - 100);
    c.j('1', 'palavra', 'cama');
    expect(c.G.estoura).toBe(prazo - 100 + 5000);
    vi.setSystemTime(c.G.estoura);
    c.j('1', 'tique');
    expect(c.G.vidas['0']).toBe(0);
    expect(c.ctx.gameover.vencedores).toEqual(['1']);
  });

  it('alfabeto completo dá 1 vida', () => {
    const c = nova(2, undefined, (G) => { G.letras['0'] = [...ALFABETO].filter((l) => l !== 'z').join(''); });
    c.j('0', 'palavra', 'cazar');
    expect([c.G.vidas['0'], c.G.letras['0']]).toEqual([4, '']);
  });

  it('o prazo não vai ao navegador', () => {
    const c = nova();
    expect((PavioGame.playerView as any)({ G: c.G, ctx: c.ctx, playerID: '0' }).estoura).toBe(0);
  });
});

describe('dicionário real', () => {
  it('aceita flexões sem acento, recusa lixo e tem trechos', () => {
    const d = carregarDicionario();
    for (const p of ['casa', 'casas', 'falamos', 'cantando', 'comeu', 'fiz', 'acoes', 'arvore', 'maca', 'cachorros', 'refazer', 'felizmente', 'pavio']) expect(d.existe(p), p).toBe(true);
    for (const p of ['xqzt', 'casx', 'qwerty', 'falamosss']) expect(d.existe(p), p).toBe(false);
    expect(d.trechos.length).toBeGreaterThan(300);
  });
});
