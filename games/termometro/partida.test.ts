import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cena } from '../_teste/util';
import { chave } from '../festa';
import { ESCALAS } from './escalas';
import { TermometroGame, pontuar, timeDaVez, type TermometroState } from './game';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

function iniciar(n: number, setup?: unknown) {
  const c = cena(TermometroGame, n, undefined, setup);
  expect(c.j('0', 'comecar')).toBe(true);
  return c;
}
/** Dica, ponteiro em cima do alvo e, nas equipes, a aposta da rival. */
function rodada(c: ReturnType<typeof iniciar>) {
  const G = () => c.G as TermometroState;
  const { guia, alvo, times } = G();
  const t = timeDaVez(G());
  const parceiro = c.ctx.playOrder.find((p: string) => p !== guia && (!times || times[p] === t))!;
  expect(c.j(guia, 'dica', 'pastel de feira')).toBe(true);
  expect(c.j(guia, 'travar', alvo)).toBe(false);
  expect(c.j(parceiro, 'travar', alvo)).toBe(true);
  if (times) {
    expect(c.j(parceiro, 'apostar', 'mais')).toBe(false);
    expect(c.j(c.ctx.playOrder.find((p: string) => times[p] !== t)!, 'apostar', 'mais')).toBe(true);
  }
}

describe('termometro', () => {
  it('150 escalas próprias sem repetição', () => {
    expect(ESCALAS.length).toBeGreaterThanOrEqual(150);
    expect(ESCALAS.every((e) => e.length === 2 && e[0] && e[1])).toBe(true);
    expect(new Set(ESCALAS.map((e) => chave(e.join(' ')))).size).toBe(ESCALAS.length);
  });
  it('pontua pela distância', () => {
    expect([0, 3, 4, 9, 10, 16, 17].map((d) => pontuar(50, 50 + d))).toEqual([5, 5, 3, 3, 1, 1, 0]);
  });
  it('só o guia vê o alvo', () => {
    const c = iniciar(4);
    for (const p of [...c.ctx.playOrder, null]) {
      const v = TermometroGame.playerView!({ G: c.G, ctx: c.ctx, playerID: p }) as TermometroState;
      expect(v.alvo).toBe(p === c.G.guia ? c.G.alvo : null);
      expect(v.baralho).toEqual([]);
    }
  });
  it('cooperativo com 2 vai até o fim', () => {
    const c = iniciar(2, { rodadas: 3 });
    for (let i = 0; i < 3; i++) rodada(c);
    expect(c.G.total).toBe(15);
    expect(c.ctx.gameover).toEqual({ vencedores: ['0', '1'] });
  });
  it('equipes jogam o mesmo número de vezes antes do fim', () => {
    const c = iniciar(4, { meta: 5 });
    rodada(c);
    expect(c.ctx.gameover).toBeUndefined();
    rodada(c); // 5 a 5: segue
    expect(c.ctx.gameover).toBeUndefined();
    rodada(c);
    c.j(c.G.guia, 'dica', 'x');
    vi.advanceTimersByTime(121_000);
    vi.setSystemTime(Date.now() + 121_000);
    expect(c.j('0', 'tempo')).toBe(true);
    vi.setSystemTime(Date.now() + 121_000);
    expect(c.j('0', 'tempo')).toBe(true);
    expect(c.G.rodada).toBeGreaterThanOrEqual(4);
  });
});
