import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { ArraialGame, erguiveis, povoaveis, trilhaveis, vitimas, type ArraialState } from './game';
import { ALTURA, ARESTAS, FEIRAS, HEXES, LARGURA, S, VERTICES, meio } from './mapa';

const um = (i: number) => [0, 1, 2, 3, 4].map((r) => (r === i ? 1 : 0));
const candidatos = (G: ArraialState, ctx: any, p: string): Cand[][] => {
  if (p !== ctx.currentPlayer) return G.oferta && !(p in G.oferta.resp) ? [[['responder', true, G.oferta.n], ['responder', false, G.oferta.n]]] : [];
  if (G.fase === 'rolar') return [[['rolar']]];
  if (G.fase === 'saci') return [HEXES.flatMap((_, h) => [...vitimas(G, h, p).map((q) => ['saci', h, q]), ['saci', h, null]])];
  const povoar = povoaveis(G, p).map((v) => ['povoar', v]);
  const trilhar = trilhaveis(G, p).map((e) => ['trilhar', e]);
  if (G.fase === 'inicio') return [povoar, trilhar];
  if (G.oferta) return [Object.keys(G.oferta.resp).map((q) => ['fechar', q]), [], [['cancelar']]];
  const trocas = [0, 1, 2, 3, 4].flatMap((a) => [0, 1, 2, 3, 4].map((b) => ['banco', a, b]));
  return [[...erguiveis(G, p).map((v) => ['erguer', v]), ['festejar']], povoar, povoar.length ? [] : trilhar, [...trocas, ['propor', um(0), um(1)], ['passar']], [['passar']]];
};

describe('arraial: mapa', () => {
  it('17 terrenos, sem alvos de 40px sobrepostos no menor celular', () => {
    expect(HEXES.length).toBe(17);
    // O SVG tem largura mínima de 1px por unidade, então 40px = 40 unidades.
    const longe = (pts: { x: number; y: number }[]) => Math.min(...pts.flatMap((a, i) => pts.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y))));
    expect(longe(VERTICES)).toBeGreaterThanOrEqual(42);
    expect(longe(ARESTAS.map((_, e) => meio(e)))).toBeGreaterThanOrEqual(42);
    expect(longe(HEXES)).toBeGreaterThanOrEqual(S);
    expect(VERTICES.every((v) => v.x >= 0 && v.x <= LARGURA && v.y >= 0 && v.y <= ALTURA)).toBe(true);
    expect(new Set(FEIRAS).size).toBe(4);
  });
});

describe('arraial: partidas', () => {
  it('argumentos malformados não lançam exceção', () => expect(malformados(ArraialGame, 3, 's')).toEqual([]));

  it('partidas completas terminam sem vazar as mãos', () => {
    for (const n of [3, 4]) for (const seed of ['a', 'b', 'c']) {
      const r = jogar({
        game: ArraialGame, n, seed, candidatos, limite: 20000,
        checar: (G: ArraialState) => expect(Object.values(G.maos).flat().every((c) => c >= 0 && c < 5)).toBe(true),
        visao: (v: ArraialState, G, p) => {
          for (const [q, l] of Object.entries(v.maos)) {
            expect(l.length).toBe(G.maos[q].length);
            if (q !== p) expect(l.every((c) => c === -1)).toBe(true);
          }
        },
      });
      expect(r.ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });

  it('fora da vez só dá para responder; a troca fecha com quem aceitou', () => {
    const c = cena(ArraialGame, 3, (G: ArraialState) => { G.fase = 'agir'; G.maos = { '0': [0], '1': [1], '2': [] }; });
    expect(c.j('1', 'passar')).toBe(false);
    expect(c.j('1', 'responder', true, c.G.oferta?.n)).toBe(false);
    expect(c.j('0', 'propor', um(0), um(1))).toBe(true);
    const velha = c.G.oferta.n;
    expect(c.j('0', 'cancelar')).toBe(true);
    expect(c.j('0', 'propor', um(0), um(1))).toBe(true);
    expect(c.j('1', 'responder', true, velha)).toBe(false);
    expect(c.j('0', 'responder', true, c.G.oferta?.n)).toBe(false);
    expect(c.j('2', 'responder', true, c.G.oferta?.n)).toBe(false);
    expect(c.j('2', 'responder', false, c.G.oferta.n)).toBe(true);
    expect(c.j('1', 'responder', true, c.G.oferta?.n)).toBe(true);
    expect(c.j('1', 'fechar', '1')).toBe(false);
    expect(c.j('0', 'fechar', '2')).toBe(false);
    expect(c.j('0', 'fechar', '1')).toBe(true);
    expect(c.G.maos).toEqual({ '0': [1], '1': [0], '2': [] });
  });

  it('o começo vai e volta, e o segundo povoado rende', () => {
    const c = cena(ArraialGame, 3);
    for (const p of ['0', '1', '2', '2', '1', '0']) {
      expect(c.ctx.currentPlayer).toBe(p);
      expect(c.j(p, 'povoar', povoaveis(c.G, p)[0])).toBe(true);
      expect(c.j(p, 'trilhar', trilhaveis(c.G, p)[0])).toBe(true);
    }
    expect(c.G.fase).toBe('rolar');
    expect(c.ctx.currentPlayer).toBe('0');
    expect(c.G.maos['0'].length).toBeGreaterThan(0);
  });
});
