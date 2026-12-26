import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cena } from '../_teste/util';
import { chave } from '../festa';
import { PALAVRAS } from './palavras';
import { PistaUnicaGame, erroPista, escritores, porPessoa, type PistaUnicaState } from './game';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

function iniciar(n: number, setup?: unknown) {
  const c = cena(PistaUnicaGame, n, undefined, setup);
  expect(c.j('0', 'comecar')).toBe(true);
  return c;
}
const G = (c: ReturnType<typeof iniciar>) => c.G as PistaUnicaState;
const ver = (c: ReturnType<typeof iniciar>, p: string | null) => PistaUnicaGame.playerView!({ G: c.G, ctx: c.ctx, playerID: p }) as PistaUnicaState;
/** Todos mandam pistas; a primeira de cada um é igual (no plural para o primeiro). */
function pistas(c: ReturnType<typeof iniciar>) {
  escritores(G(c), c.ctx).forEach((p, i) => {
    const l = [i ? 'zzqx' : 'zzqxs', `unica${p}`].slice(0, porPessoa(c.ctx.numPlayers));
    expect(c.j(p, 'pistas', l)).toBe(true);
  });
}

describe('pistaunica', () => {
  it('lista grande e sem repetição', () => {
    expect(PALAVRAS.length).toBeGreaterThanOrEqual(800);
    expect(new Set(PALAVRAS.map(chave)).size).toBe(PALAVRAS.length);
  });
  it('recusa pista com a palavra ou com mais de uma', () => {
    expect(erroPista('chuva', 'chuvas')).toBeTruthy();
    expect(erroPista('chuva', 'molhado')).toBeNull();
    expect(erroPista('flor', 'flores')).toBeTruthy();
    expect(erroPista('bola', 'jogo de')).toBeTruthy();
    expect(erroPista('bola', 'jogo')).toBeNull();
  });
  it('quem adivinha não vê a palavra nem as anuladas', () => {
    const c = iniciar(4);
    const adv = G(c).adivinhador;
    expect(ver(c, adv).palavra).toBeNull();
    expect(ver(c, null).palavra).toBeNull();
    pistas(c);
    expect(G(c).fase).toBe('conferir');
    expect(ver(c, adv).pistas).toEqual({});
    expect(c.j(adv, 'liberar')).toBe(false);
    expect(c.j(escritores(G(c), c.ctx)[0], 'liberar')).toBe(true);
    for (const p of [adv, null]) {
      const v = ver(c, p);
      expect(v.palavra).toBeNull();
      expect(v.baralho).toEqual([]);
      expect(Object.values(v.pistas).flat()).toEqual([]); // as três eram repetidas
    }
  });
  it('com 3, duas pistas cada e só a repetida cai', () => {
    const c = iniciar(3);
    pistas(c);
    const w = escritores(G(c), c.ctx);
    expect(c.j(w[0], 'riscar', w[0], 0)).toBe(false);
    c.j(w[0], 'liberar');
    expect(Object.values(ver(c, G(c).adivinhador).pistas).flat().map((x) => x.t).sort()).toEqual(w.map((p) => `unica${p}`).sort());
  });
  it.each([3, 5])('partida com %i até o fim', (n) => {
    const c = iniciar(n);
    while (!c.ctx.gameover) {
      const adv = G(c).adivinhador;
      const palavra = G(c).palavra!;
      pistas(c);
      c.j(escritores(G(c), c.ctx)[0], 'liberar');
      expect(c.j(adv, 'palpitar', palavra)).toBe(true);
    }
    expect(G(c).acertos).toBe(13);
    expect(c.ctx.gameover.vencedores).toHaveLength(n);
  });
  it('erro gasta duas cartas e o tempo resolve cada etapa', () => {
    const c = iniciar(4, { cartas: 5 });
    const passa = () => { vi.setSystemTime(Date.now() + 91_000); expect(c.j('0', 'tempo')).toBe(true); };
    passa(); passa();
    c.j(G(c).adivinhador, 'palpitar', 'zzzz');
    expect(G(c).fase).toBe('julgar');
    passa();
    expect(G(c).restantes).toBe(3);
    while (!c.ctx.gameover) passa();
    expect(c.ctx.gameover).toEqual({ vencedores: [] });
  });
});
