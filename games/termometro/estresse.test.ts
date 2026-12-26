import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { ESCALAS } from './escalas';
import { TermometroGame, erroDica, podeMarcar, timeDaVez, type TermometroState } from './game';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

const candidatos = (G: TermometroState, _ctx: any, p: string, r: Rng): Cand[][] => {
  if (G.segundos && r.r() < 0.03) { vi.setSystemTime(Date.now() + 1_000_000); return [[['tempo']]]; }
  if (G.fase === 'espera') return [[['comecar'], ...(r.r() < 0.3 ? [['trocarTime']] : [])], [['trocarTime']]];
  if (G.fase === 'dica' && p === G.guia) return [[['dica', 'pastel de feira'], ['trocarEscala']]];
  if (G.fase === 'palpite' && podeMarcar(G, p)) {
    const v = r.r() < 0.6 ? G.alvo! : r.int(101);
    return [[['apontar', v], ['travar', v]]];
  }
  if (G.fase === 'lado' && G.times![p] !== timeDaVez(G)) return [[['apostar', 'menos'], ['apostar', 'mais']]];
  return [];
};

describe('termometro estresse', () => {
  it.each([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])('%i pessoas: termina, sem vazar', (n) => {
    for (const seed of SEMENTES.slice(0, 3)) {
      const r = jogar({
        game: TermometroGame, n, seed, candidatos,
        ilegais: lixo(['apontar', 'travar', 'apostar', 'dica'], ['dica'], { dica: '[999]' }),
        visao: (v: TermometroState, G: TermometroState, p) => {
          expect(v.baralho).toEqual([]);
          expect(v.alvo).toBe(p !== null && p === G.guia && G.fase !== 'fim' ? G.alvo : null);
        },
      });
      const G = r.G as TermometroState;
      if (G.times) expect(G.historico.length % 2).toBe(0);
      else expect(G.historico).toHaveLength(G.rodadas);
    }
  });
  it('lixo no começo', () => expect(malformados(TermometroGame, 4, 's')).toEqual([]));
  // Falha conhecida: ao corrigir, trocar `it.fails` por `it`.
  it.fails('ajuda passo 3: sem repetir os extremos, nem dentro de uma frase', () => {
    const [a, b] = ESCALAS[0];
    expect(erroDica([a, b], `bem ${b}`)).toBeTruthy();
  });
});
