import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { argsNoLog, jogar, malformados, mesa, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { PistaUnicaGame, erroPista, escritores, porPessoa, type PistaUnicaState } from './game';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

const palavras = ['agua', 'ceu', 'verde', 'grande', 'festa', 'zzqx', 'zzqxs'];
const candidatos = (G: PistaUnicaState, ctx: any, p: string, r: Rng): Cand[][] => {
  if (G.segundos && r.r() < 0.02) { vi.setSystemTime(Date.now() + 1_000_000); return [[['tempo']]]; }
  if (G.fase === 'espera') return [[['comecar']]];
  const adv = p === G.adivinhador;
  if (G.fase === 'dica' && !adv) return [[['pistas', Array.from({ length: porPessoa(ctx.numPlayers) }, () => palavras[r.int(palavras.length)])], ...(r.r() < 0.1 ? [['trocarPalavra']] : [])]];
  if (G.fase === 'conferir' && !adv) return [[['liberar'], ...escritores(G, ctx).map((q) => ['riscar', q, 0])]];
  if (G.fase === 'palpite' && adv) return [[['palpitar', G.palavra], ['palpitar', 'zzzz'], ['passar']]];
  if (G.fase === 'julgar' && !adv) return [[['julgar', true], ['julgar', false]]];
  return [];
};

describe('pistaunica estresse', () => {
  it.each([3, 4, 5, 6, 7])('%i pessoas: termina, sem vazar', (n) => {
    for (const seed of SEMENTES) for (const setup of [undefined, { cartas: 5, segundos: 0 }]) {
      jogar({
        game: PistaUnicaGame, n, seed, setup, candidatos,
        ilegais: lixo(['pistas', 'riscar', 'palpitar', 'julgar'], ['palpitar']),
        checar: (G: PistaUnicaState) => {
          expect(G.restantes).toBeGreaterThanOrEqual(0);
          expect(G.historico.length + G.restantes).toBeLessThanOrEqual(G.cartas);
          expect(G.acertos).toBeLessThanOrEqual(G.cartas);
        },
        visao: (v: PistaUnicaState, G: PistaUnicaState, p) => {
          expect(v.baralho).toEqual([]);
          const cego = p === null || p === G.adivinhador;
          if (cego) {
            expect(v.palavra).toBeNull();
            const vistas = Object.values(v.pistas).flat();
            if (G.fase === 'palpite' || G.fase === 'julgar') expect(vistas.some((x) => x.fora)).toBe(false);
            else expect(vistas).toEqual([]);
          } else if (G.fase === 'dica') expect(Object.keys(v.pistas).every((q) => q === p)).toBe(true);
        },
      });
    }
  });
  it('lixo no começo e pistas fora do histórico alheio', () => {
    expect(malformados(PistaUnicaGame, 4, 's')).toEqual([]);
    const m = mesa(PistaUnicaGame, 4, 's');
    const { s } = m.mover(m.inicial, '0', ['comecar']);
    expect(argsNoLog(PistaUnicaGame, s, '1', ['pistas', ['zzqx']], '0')).toBeNull();
  });
  // Falhas conhecidas: passam a quebrar quando a regra for corrigida (trocar `it.fails` por `it`).
  it.fails('ajuda passo 2: pista é uma palavra; "-" não é palavra', () => expect(erroPista('bola', '-')).toBeTruthy());
  it.fails('ajuda passo 4: nem parte da palavra secreta (girassol / sol)', () => expect(erroPista('girassol', 'sol')).toBeTruthy());
});
