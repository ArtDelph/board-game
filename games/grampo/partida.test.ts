import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { argsNoLog, cena, jogar, malformados, mesa } from '../_teste/util';
import { chave } from '../festa';
import { GrampoGame, TIMES, outro, type GrampoState, type Time } from './game';
import { PALAVRAS_GRAMPO } from './palavras';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 }); });
afterEach(() => { vi.useRealTimers(); });

const errado = (c: number[]) => [c[1], c[0], c[2]];
function iniciar(n = 4, setup?: unknown) {
  const c = cena(GrampoGame, n, undefined, setup);
  expect(c.j('0', 'comecar')).toBe(true);
  return c;
}
/** Joga uma rodada inteira; diz quem erra o próprio código e quem intercepta o rival. */
function rodada(c: ReturnType<typeof iniciar>, { erra = [] as Time[], acerta = [] as Time[] } = {}) {
  const G = () => c.G as GrampoState;
  const n = G().rodada;
  for (const t of TIMES) expect(c.j(G().codificador[t], 'dicas', [`um${n}`, `dois${n}`, `três${n}`])).toBe(true);
  const codigo = { ...G().codigo } as Record<Time, number[]>;
  const quem = (t: Time) => Object.keys(G().times).find((p) => G().times[p] === t && p !== G().codificador[t])!;
  const [a, b] = [quem('vermelha'), quem('azul')];
  const id = { vermelha: a, azul: b };
  if (n > 1) for (const t of TIMES) expect(c.j(id[t], 'interceptar', acerta.includes(t) ? codigo[outro(t)] : errado(codigo[outro(t)]))).toBe(true);
  for (const t of TIMES) expect(c.j(id[t], 'decifrar', erra.includes(t) ? errado(codigo[t]) : codigo[t])).toBe(true);
}

describe('grampo', () => {
  it('cerca de 300 palavras sem repetição', () => {
    expect(PALAVRAS_GRAMPO.length).toBeGreaterThanOrEqual(300);
    expect(PALAVRAS_GRAMPO.filter((w, i) => PALAVRAS_GRAMPO.findIndex((x) => chave(x) === chave(w)) !== i)).toEqual([]);
  });
  it('esconde palavras, códigos, dicas e palpites', () => {
    const c = iniciar();
    const ver = (p: string | null, G = c.G) => GrampoGame.playerView!({ G, ctx: c.ctx, playerID: p }) as GrampoState;
    const cod = c.G.codificador.vermelha as string;
    expect(c.j(cod, 'dicas', ['a1', 'b1', 'c1'])).toBe(true);
    for (const p of ['0', '1', '2', '3', null]) {
      const v = ver(p);
      for (const t of TIMES) {
        expect(v.palavras[t]).toEqual(p != null && c.G.times[p] === t ? c.G.palavras[t] : []);
        expect(v.codigo[t]).toEqual(p === c.G.codificador[t] ? c.G.codigo[t] : null);
      }
      if (p === null || c.G.times[p] !== 'vermelha') expect(v.dicas.vermelha).toEqual([]);
      expect(ver(p, v)).toEqual(v);
    }
    const estado = { ...mesa(GrampoGame, 4, 'x').inicial, G: c.G, ctx: c.ctx };
    expect(argsNoLog(GrampoGame, estado, c.G.codificador.azul, ['dicas', ['x', 'y', 'z']], cod)).toBeNull();
  });
  it('rejeita dica igual à palavra secreta, código inválido e codificador decifrando', () => {
    const c = iniciar();
    const cod = c.G.codificador.vermelha as string;
    expect(c.j(cod, 'dicas', [c.G.palavras.vermelha[0].toUpperCase(), 'b', 'c'])).toBe(false);
    expect(c.j(cod, 'dicas', ['a', 'a', 'c'])).toBe(false);
    expect(c.j(cod, 'dicas', ['a', 'b', 'c'])).toBe(true);
    expect(c.j(c.G.codificador.azul, 'dicas', ['a', 'b', 'c'])).toBe(true);
    expect(c.j(cod, 'decifrar', [1, 2, 3])).toBe(false);
    expect(c.j(cod, 'interceptar', [1, 2, 3])).toBe(false); // 1ª rodada
    const outroDaEquipe = Object.keys(c.G.times).find((p) => c.G.times[p] === 'vermelha' && p !== cod)!;
    for (const x of [[1, 1, 2], [0, 1, 2], [1, 2], [1, 2, 5]]) expect(c.j(outroDaEquipe, 'decifrar', x)).toBe(false);
  });
  it('duas interceptações vencem', () => {
    const c = iniciar();
    rodada(c);
    rodada(c, { acerta: ['azul'] });
    rodada(c, { acerta: ['azul'] });
    expect(c.G.venceu).toBe('azul');
  });
  it('dois erros perdem', () => {
    const c = iniciar();
    rodada(c, { erra: ['azul'] });
    rodada(c, { erra: ['azul'] });
    expect(c.G.venceu).toBe('vermelha');
  });
  it('para na 8ª rodada e desempata pelo saldo', () => {
    const c = iniciar();
    rodada(c);
    rodada(c, { acerta: ['vermelha'] });
    for (let i = 3; i <= 8; i++) rodada(c);
    expect([c.G.fase, c.G.rodada, c.G.venceu]).toEqual(['fim', 8, 'vermelha']);
  });
  it('tempo esgotado sempre avança', () => {
    const c = iniciar(4, { segundos: 30 });
    expect(c.j('0', 'tempo')).toBe(false);
    vi.setSystemTime(Date.now() + 31_000);
    expect(c.j('0', 'tempo')).toBe(true);
    expect([c.G.fase, c.G.venceu, c.G.erros]).toEqual(['dicas', null, { vermelha: 1, azul: 1 }]);
  });
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(GrampoGame, 4, 's', { segundos: 'x' })).toEqual([]);
  });
  it.each([4, 5, 8])('partida aleatória com %i termina', (n) => {
    jogar({
      game: GrampoGame, n, seed: `g${n}`,
      candidatos: (G, _ctx, p, r) => {
        if (G.fase === 'espera') return [[['comecar']]];
        const c = () => r.mistura([1, 2, 3, 4]).slice(0, 3);
        const certo = r.r() < 0.6 ? G.codigo[G.times[p]] : c();
        return [[['dicas', ['um', 'dois', 'três']], ['decifrar', certo], ['interceptar', c()]]];
      },
    });
  });
});
