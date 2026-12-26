import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, mesa, type Cand } from '../_teste/util';
import { BARALHO, CORES, VALORES } from './cartas';
import { VaralGame, pontosDe, tamanhoMao, type VaralState } from './game';

const candidatos = (G: VaralState, ctx: any, p: string): Cand[][] => {
  const eu = G.maos[p].map((_, i) => i);
  return [[
    ...eu.map((i) => ['pendurar', i]), ...eu.map((i) => ['descartar', i]),
    ...ctx.playOrder.flatMap((q: string) => [...CORES.map((c) => ['dica', q, 'cor', c]), ...VALORES.map((v) => ['dica', q, 'valor', v])]),
  ]];
};
const segredo = (v: VaralState, G: VaralState, p: string | null) => {
  expect(v.monte).toHaveLength(G.monte.length);
  expect(v.monte.every((c) => c === -1)).toBe(true);
  for (const [q, m] of Object.entries(v.maos)) {
    if (p === null || q === p) expect(m.every((c) => c.cor === null && c.valor === null)).toBe(true);
    else expect(m).toEqual(G.maos[q]);
  }
};

describe('varal', () => {
  it('baralho tem 50 cartas', () => expect(BARALHO).toHaveLength(50));

  it('própria mão e monte escondidos (e toda mão do espectador)', () => {
    const m = mesa(VaralGame, 3, 's');
    for (const p of ['0', '1', '2', null]) segredo(m.vista(m.inicial, p), m.inicial.G, p);
  });

  it('argumentos malformados não lançam exceção', () => expect(malformados(VaralGame, 3, 's')).toEqual([]));

  it('partidas completas terminam sem perder cartas nem vazar', () => {
    for (const n of [2, 3, 4, 5]) for (const seed of ['a', 'b', 'c']) {
      const r = jogar({
        game: VaralGame, n, seed, candidatos, visao: segredo,
        checar: (G: VaralState) => {
          expect(G.monte.length + G.descarte.length + pontosDe(G) + Object.values(G.maos).flat().length).toBe(50);
          for (const m of Object.values(G.maos)) expect(m.length).toBeLessThanOrEqual(tamanhoMao(n));
        },
      });
      expect(r.ctx.gameover.pontos).toBe(pontosDe(r.G));
    }
  });

  const carta = (uid: number, cor: (typeof CORES)[number], valor: number) => ({ uid, cor, valor, sabe: { naoCor: [], naoValor: [] } });

  it('dica marca o que é e o que não é; não vale para si nem sem carta', () => {
    const c = cena(VaralGame, 2, (G: VaralState) => { G.maos['1'] = [carta(1, 'azul', 1), carta(2, 'verde', 3)]; });
    expect(c.j('0', 'dica', '0', 'cor', 'azul')).toBe(false);
    expect(c.j('0', 'dica', '1', 'cor', 'roxo')).toBe(false);
    expect(c.j('0', 'descartar', 0)).toBe(false); // 8 bilhetes cheios
    expect(c.j('0', 'dica', '1', 'cor', 'azul')).toBe(true);
    expect(c.G.maos['1'].map((x: any) => x.sabe)).toEqual([{ cor: 'azul', naoCor: [], naoValor: [] }, { naoCor: ['azul'], naoValor: [] }]);
    expect(c.G.dicas).toBe(7);
  });

  it('terceiro pingo encerra', () => {
    const c = cena(VaralGame, 2, (G: VaralState) => { G.chuvas = 2; G.maos['0'] = [carta(1, 'azul', 4)]; });
    c.j('0', 'pendurar', 0);
    expect(c.ctx.gameover).toEqual({ vencedores: [], pontos: 0 });
  });

  it('monte vazio: cada um joga mais uma vez', () => {
    const c = cena(VaralGame, 2, (G: VaralState) => { G.monte = [0]; G.dicas = 4; });
    c.j('0', 'descartar', 0);
    c.j('1', 'descartar', 0);
    expect(c.ctx.gameover).toBeUndefined();
    c.j('0', 'descartar', 0);
    expect(c.ctx.gameover).toBeDefined();
  });
});
