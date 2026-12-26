import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { DraculaGame, VIDA, vencedorDoDuelo, type DraculaState, type Carta } from './game';

const c = (v: number, n: number): Carta => ({ v, n });
const mao = (cs: Carta[]) => cs.map((x) => ({ c: x, aberta: false }));
const fixa = (G: DraculaState) => { G.drac = '0'; G.quadro = [0, 1, 2, 3]; };

describe('dracula', () => {
  it('duelo: trunfo, valor e desempate pelo quadro', () => {
    const q = [0, 1, 2, 3];
    expect(vencedorDoDuelo(c(1, 0), c(8, 1), q)).toBe('dracula');
    expect(vencedorDoDuelo(c(2, 0), c(5, 0), q)).toBe('helsing');
    expect(vencedorDoDuelo(c(7, 1), c(3, 2), q)).toBe('dracula');
    expect(vencedorDoDuelo(c(4, 3), c(4, 2), q)).toBe('helsing');
  });
  it('8 só sai com 6 no descarte e encerra a rodada', () => {
    const m = cena(DraculaGame, 2, (G: DraculaState) => { fixa(G); G.monte = [c(1, 0), c(8, 3)]; G.descarte = []; });
    expect(m.j('0', 'comprar')).toBe(true);
    expect(m.j('0', 'colocar', -1)).toBe(false);
    const n = cena(DraculaGame, 2, (G: DraculaState) => { fixa(G); G.monte = [c(1, 0), c(8, 3)]; G.descarte = Array(6).fill(c(1, 1)); });
    n.j('0', 'comprar');
    expect(n.j('0', 'colocar', -1)).toBe(true);
    expect(n.G.relatorio.duelos).toHaveLength(5);
    expect(n.G.rodada).toBe(2);
    expect(n.ctx.currentPlayer).toBe('0');
  });
  it('pedir o fim dá um último turno ao outro', () => {
    const m = cena(DraculaGame, 2, (G: DraculaState) => { fixa(G); G.descarte = Array(6).fill(c(1, 1)); G.monte = [c(3, 3), c(2, 2), c(2, 1)]; });
    expect(m.j('0', 'chamarFim')).toBe(true);
    expect(m.G.relatorio).toBeNull();
    m.j('1', 'comprar');
    m.j('1', 'colocar', -1);
    expect(m.G.relatorio.rodada).toBe(1);
    expect(m.ctx.currentPlayer).toBe('0');
  });
  it('4 vampiros num distrito e vida zerada encerram', () => {
    const forte = mao([c(8, 0), c(7, 0), c(6, 0), c(5, 0), c(4, 0)]), fraca = mao([c(1, 1), c(2, 1), c(3, 1), c(4, 1), c(5, 1)]);
    for (const [drac, helsing, motivo] of [[forte, fraca, 'distrito'], [fraca, forte, 'vida']] as const) {
      const m = cena(DraculaGame, 2, (G: DraculaState) => {
        fixa(G); G.maos = { '0': structuredClone(drac), '1': structuredClone(helsing) };
        G.vampiros = [3, 0, 0, 0, 0]; G.vida = 1; G.monte = [c(2, 2)];
      });
      m.j('0', 'comprar'); m.j('0', 'colocar', -1);
      expect(m.G.fim.motivo).toBe(motivo);
      expect(m.ctx.gameover.winner).toBe(motivo === 'vida' ? '1' : '0');
    }
  });
  it('poderes 4, 6 e 7', () => {
    for (const [v, args] of [[4, [0, 1]], [6, [2]], [7, [0, 3]]] as const) {
      const m = cena(DraculaGame, 2, (G: DraculaState) => { fixa(G); G.monte = [c(1, 0), c(v, 3)]; });
      const antes = structuredClone(m.G);
      m.j('0', 'comprar'); m.j('0', 'colocar', -1);
      expect(m.G.poder).toBe(v);
      expect(m.j('0', 'usarPoder', ...args)).toBe(true);
      if (v === 4) expect(m.G.maos['0'][0].c).toEqual(antes.maos['0'][1].c);
      if (v === 6) expect(m.G.maos['1'][2]).toEqual({ c: antes.maos['0'][2].c, aberta: true });
      if (v === 7) expect(m.G.quadro).toEqual([3, 1, 2, 0]);
      expect(m.ctx.currentPlayer).toBe('1');
    }
  });
  it('poderes 1 e 3 abrem a carta; sem alvo, a vez passa direto', () => {
    for (const v of [1, 3]) {
      const m = cena(DraculaGame, 2, (G: DraculaState) => { fixa(G); G.monte = [c(1, 0), c(v, 3)]; });
      m.j('0', 'comprar'); m.j('0', 'colocar', -1);
      expect(m.j('0', 'usarPoder', 2)).toBe(true);
      expect(m.G.maos[v === 1 ? '0' : '1'][2].aberta).toBe(true);
      const n = cena(DraculaGame, 2, (G: DraculaState) => {
        fixa(G); G.monte = [c(1, 0), c(v, 3)];
        for (const s of G.maos[v === 1 ? '0' : '1']) s.aberta = true;
      });
      n.j('0', 'comprar'); n.j('0', 'colocar', -1);
      expect(n.G.poder).toBeNull();
      expect(n.ctx.currentPlayer).toBe('1');
    }
  });
  it('2 revela o topo até alguém comprar; 5 dá outro turno', () => {
    const m = cena(DraculaGame, 2, (G: DraculaState) => { fixa(G); G.monte = [c(1, 0), c(3, 1), c(2, 3)]; });
    m.j('0', 'comprar'); m.j('0', 'colocar', -1);
    expect(m.G.topo).toBe(true);
    expect(m.ctx.currentPlayer).toBe('1');
    m.j('1', 'comprar');
    expect(m.G.topo).toBe(false);
    const n = cena(DraculaGame, 2, (G: DraculaState) => { fixa(G); G.monte = [c(1, 0), c(5, 3)]; });
    n.j('0', 'comprar'); n.j('0', 'colocar', -1);
    expect(n.ctx.currentPlayer).toBe('0');
    expect(n.j('0', 'comprar')).toBe(true);
  });
  it('monte vazio fecha a rodada; na 5ª Drácula vence sobrevivendo', () => {
    const m = cena(DraculaGame, 2, (G: DraculaState) => { fixa(G); G.rodada = 5; G.monte = [c(2, 2)]; });
    m.j('0', 'comprar'); m.j('0', 'colocar', -1);
    expect(m.G.fim).toEqual({ vencedor: '0', motivo: 'rodadas' });
  });
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(DraculaGame, 2, 's')).toEqual([]);
  });
  it('partidas simuladas terminam e nada escondido vaza', () => {
    const fins: Record<string, number> = {};
    for (let i = 0; i < 300; i++) {
      const fim = jogar({
        game: DraculaGame, n: 2, seed: 's' + i,
        candidatos: (G: DraculaState, _ctx, p, r) => {
          const slots = [0, 1, 2, 3, 4];
          if (G.poder !== null) return [[...slots.map((a): Cand => ['usarPoder', a]), ...slots.flatMap((a) => slots.map((b): Cand => ['usarPoder', a, b]))]];
          if (G.compra) return [[...slots, -1].map((s): Cand => ['colocar', s])];
          void p;
          return r.r() < 0.2 ? [[['chamarFim']], [['comprar']]] : [[['comprar']], [['chamarFim']]];
        },
        checar: (G: DraculaState) => {
          expect(G.vida).toBeGreaterThanOrEqual(0);
          expect(Math.max(...G.vampiros)).toBeLessThanOrEqual(4);
          expect(G.rodada).toBeLessThanOrEqual(5);
          const cartas = [...G.monte, ...G.descarte, G.compra, ...Object.values(G.maos).flat().map((s) => s.c)].filter(Boolean) as Carta[];
          if (!G.fim) expect(new Set(cartas.map((x) => x.v * 10 + x.n)).size).toBe(32);
          expect(G.vida).toBeLessThanOrEqual(VIDA);
        },
        visao: (v: DraculaState, G: DraculaState, p, ctx) => {
          for (const [q, m] of Object.entries(v.maos)) m.forEach((s, k) => { if (q !== p && !G.maos[q][k].aberta) expect(s.c).toBeNull(); });
          expect(v.monte.filter(Boolean).length).toBeLessThanOrEqual(G.topo ? 1 : 0);
          if (p !== ctx.currentPlayer) expect(v.compra).toBeNull();
        },
      });
      const g = fim.G as DraculaState;
      fins[g.fim!.motivo] = (fins[g.fim!.motivo] ?? 0) + 1;
    }
    console.info('fins', JSON.stringify(fins));
  });
});
