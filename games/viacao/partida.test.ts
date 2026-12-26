import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { BONUS, LIVRES, POR_COR, ViacaoGame, coresPara, type ViacaoState } from './game';
import { BILHETES, CIDADES, CORES, LIVRE, MEIA, ROTAS, ROTULOS, TRACOS, batem, caixaCidade, noSegmento } from './mapa';

const candidatos = (G: ViacaoState, _c: unknown, p: string): Cand[][] => {
  if (G.ofertas[p].length) return [[['ficar', [0, 1]], ['ficar', [0]]]];
  const ocupar = ROTAS.flatMap((_, i) => coresPara(G.maos[p], i).map((c) => ['ocupar', i, c]));
  const comprar = [-1, 0, 1, 2, 3].map((i) => ['comprar', i]);
  return G.maos[p].length > 7 ? [ocupar, comprar, [['passar']]] : [[...comprar, ['pedirBilhetes']], ocupar, [['passar']]];
};

describe('viacao: mapa', () => {
  const cruzam = (a: number, b: number) => {
    const p = ROTAS[a], q = ROTAS[b];
    if ([p.a, p.b].some((c) => c === q.a || c === q.b)) return false;
    const lado = (i: number, j: number, k: number) => Math.sign((CIDADES[j][1] - CIDADES[i][1]) * (CIDADES[k][2] - CIDADES[i][2]) - (CIDADES[j][2] - CIDADES[i][2]) * (CIDADES[k][1] - CIDADES[i][1]));
    return lado(p.a, p.b, q.a) !== lado(p.a, p.b, q.b) && lado(q.a, q.b, p.a) !== lado(q.a, q.b, p.b);
  };
  it('nada se sobrepõe', () => {
    const ruins: string[] = [];
    ROTAS.forEach((r, i) => {
      ROTAS.forEach((_, j) => { if (j > i && cruzam(i, j)) ruins.push(`rotas ${i} x ${j}`); });
      CIDADES.forEach((c, k) => { if (k !== r.a && k !== r.b && noSegmento(caixaCidade(k), r, 6)) ruins.push(`rota ${i} passa em ${c[0]}`); });
    });
    // Os retângulos desenhados de duas linhas não se tocam, e cada trecho tem tamanho visível.
    const eixo = ROTAS.map((r) => {
      const [, x1, y1] = CIDADES[r.a], [, x2, y2] = CIDADES[r.b], d = Math.hypot(x2 - x1, y2 - y1);
      return { x1, y1, cos: (x2 - x1) / d, sen: (y2 - y1) / d };
    });
    ROTAS.forEach((r, i) => {
      const { ini, fim } = TRACOS[i], e = eixo[i];
      if ((fim - ini) / r.n < 16) ruins.push(`trecho curto na rota ${i}: ${Math.round((fim - ini) / r.n)}`);
      ROTAS.forEach((_, j) => {
        if (j === i) return;
        const o = eixo[j];
        const toca = Array.from({ length: 101 }, (_, k) => ini + 2 + (fim - ini - 4) * (k / 100)).some((u) => [-MEIA, 0, MEIA].some((v) => {
          const x = e.x1 + u * e.cos - v * e.sen - o.x1, y = e.y1 + u * e.sen + v * e.cos - o.y1;
          const uj = x * o.cos + y * o.sen, vj = -x * o.sen + y * o.cos;
          return uj > TRACOS[j].ini + 2 && uj < TRACOS[j].fim - 2 && Math.abs(vj) < MEIA;
        }));
        if (toca) ruins.push(`rotas coladas ${i} e ${j}`);
      });
    });
    ROTULOS.forEach((r, i) => { if (!r.livre) ruins.push(`nome sem lugar: ${CIDADES[i][0]}`); });
    ROTULOS.forEach((r, i) => ROTULOS.forEach((s, j) => { if (j > i && batem(r, s)) ruins.push(`nomes ${i} x ${j}`); }));
    expect(ruins).toEqual([]);
  });
  it('toda cidade tem linha e todo bilhete é alcançável', () => {
    CIDADES.forEach((_, i) => expect(ROTAS.some((r) => r.a === i || r.b === i)).toBe(true));
    for (const b of BILHETES) expect(Number.isFinite(b.v) && b.v > 1).toBe(true);
  });
});

describe('viacao: partidas', () => {
  it('argumentos malformados não lançam exceção', () => expect(malformados(ViacaoGame, 3, 's')).toEqual([]));

  it('partidas completas terminam, sem perder cartas nem vazar segredos', () => {
    for (const n of [2, 3, 4, 5]) for (const seed of ['a', 'b', 'c']) {
      const r = jogar({
        game: ViacaoGame, n, seed, candidatos,
        checar: (G: ViacaoState) => {
          expect(G.monte.length + G.descarte.length + G.vitrine.length + Object.values(G.maos).flat().length).toBe(CORES.length * POR_COR + LIVRES);
          const t = [...G.monteBilhetes, ...Object.values(G.ofertas).flat(), ...Object.values(G.bilhetes).flat()];
          expect(new Set(t).size).toBe(BILHETES.length);
          expect(Object.values(G.pecas).every((x) => x >= 0)).toBe(true);
        },
        visao: (v: ViacaoState, _G, p) => {
          expect([...v.monte, ...v.monteBilhetes].every((c) => c === -1)).toBe(true);
          for (const campo of [v.maos, v.bilhetes, v.ofertas]) for (const [q, l] of Object.entries(campo)) if (q !== p) expect(l.every((c) => c === -1)).toBe(true);
        },
      });
      expect(r.ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });

  it('bilhete cumprido soma, não cumprido tira, e há bônus', () => {
    const i = BILHETES.findIndex((b) => b.a === 0 && b.b === 3);
    const c = cena(ViacaoGame, 2, (G: ViacaoState) => {
      G.inicio = false; G.ofertas = { '0': [], '1': [] };
      G.bilhetes = { '0': [i], '1': [i + 1] };
      G.donos[1] = '0'; // Boa Vista - Macapá
      G.maos['0'] = Array(5).fill(LIVRE);
      G.restam = 1;
    });
    expect(c.j('0', 'ocupar', 2, LIVRE)).toBe(true); // Macapá - Belém
    expect(c.G.resultado['0'].bonus).toBe(BONUS);
    expect(c.G.pontos['0']).toBe(c.G.resultado['0'].rotas + BILHETES[i].v + BONUS);
    expect(c.G.pontos['1']).toBe(-BILHETES[i + 1].v);
  });
});
