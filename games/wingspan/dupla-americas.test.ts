import { describe, expect, it } from 'vitest';
import { BEIJAS, MARCAS, PONTOS_TRILHA } from './americas';
import { bicoDe } from './bico';
import { MAPA, METAS_DUET, casasPara, habDe, maiorBloco, vizinhas } from './duet';
import { montar, prepararMesa } from './game';
import { avancar, contarMeta, placarDe } from './motor';
import { bonus, meta } from './objetivos';
import { partidaAleatoria } from './simular';
import { sorte } from './teste-apoio';

describe('modo em dupla', () => {
  it('só liga com 2 jogadores; mapa de 36 casas', () => {
    expect(MAPA).toHaveLength(36);
    expect(prepararMesa(['0', '1', '2'], sorte(1), { duet: true }).duet).toBeNull();
    const G = prepararMesa(['0', '1'], sorte(1), { duet: true });
    expect(G.metasRodada.every((m) => m.startsWith('duo-'))).toBe(true);
    // a ficha fica na região do habitat em que a ave entrou
    expect(casasPara(G, 'b1', 'c', ['i', 'f']).every((i) => habDe(i) === 'c')).toBe(true);
  });
  it('mapa do manual: 12 casas por região, 9 com prêmio, casas ligadas pelas linhas', () => {
    for (const h of ['f', 'c', 'a'] as const) expect(MAPA.filter((_, i) => habDe(i) === h)).toHaveLength(12);
    expect(MAPA.filter((s) => s.premio)).toHaveLength(9);
    expect([habDe(8), habDe(17)]).toEqual(['a', 'c']);
    // casa 1 (linha 0) toca a 6 e a 7 da linha deslocada; a 1 não toca a 8
    expect(vizinhas(1).sort((a, b) => a - b)).toEqual([0, 2, 6, 7]);
    expect(vizinhas(7).sort((a, b) => a - b)).toEqual([1, 2, 6, 8, 13, 14]);
    const G = prepararMesa(['0', '1'], sorte(1), { duet: true });
    for (const i of [0, 6, 13, 35]) G.duet!.mapa[i] = '0';
    expect(maiorBloco(G, '0')).toBe(3);
    expect(placarDe(G, '0').mapa).toBe(3);
  });
  it('casas de bico seguem a ilustração; "menos fichas em prêmio" premia quem tem menos', () => {
    const G = prepararMesa(['0', '1'], sorte(1), { duet: true });
    expect([bicoDe('b1'), bicoDe('b2'), bicoDe('b50'), bicoDe('e11')]).toEqual(['d', 'e', '', 'e']);
    expect(casasPara(G, 'b2', 'a', [])).toContain(MAPA.findIndex((s) => s.bico === 'e' && !s.premio));
    expect(METAS_DUET).toHaveLength(12);
    G.metasRodada = ['duo-premio', 'duo-total', 'duo-linha', 'duo-borda'];
    G.duet!.mapa[1] = '0';
    G.fila = [{ t: 'fecharRodada', p: '0' }];
    avancar({ G, r: sorte(2) });
    expect([G.jogadores['0'].metas[0], G.jogadores['1'].metas[0]]).toEqual([0, 2]);
  });
  it('40 partidas completas', () => {
    let marcadas = 0;
    for (let s = 1; s <= 40; s++) {
      const G = partidaAleatoria(2, s * 32452843, { duet: true, asia: true, europa: s % 2 === 0 });
      marcadas += G.duet!.mapa.filter(Boolean).length;
    }
    expect(marcadas).toBeGreaterThan(0);
  }, 120000);
});

describe('beija-flores contam como aves', () => {
  it('metas e bônus que contam aves os incluem', () => {
    const j = prepararMesa(['0', '1'], sorte(4), { americas: true }).jogadores['0'];
    for (const m of ['aves', 'aves-c', 'fileira', 'semovo', 'brancas']) expect(contarMeta(meta(m), j), m).toBe(1);
    expect(bonus('miudos').conta(j)).toBe(1);
  });
  it('com o Oceania, o néctar que sobra se perde antes da meta de alimento', () => {
    const r = sorte(8);
    const G = prepararMesa(['0', '1'], r, { americas: true, europa: true, oceania: true });
    for (const p of G.ordem) montar({ G, r }, p, [], [], G.jogadores[p].inicial!.bonus[0]);
    G.metasRodada[0] = 'comida';
    for (const p of G.ordem) Object.assign(G.jogadores[p].comida, { i: 0, s: 0, p: 0, f: 0, r: 0, n: 3 });
    G.fila = [{ t: 'fecharRodada', p: '0' }];
    avancar({ G, r });
    expect(G.jogadores['0'].metas[0]).toBe(0);
  });
});

describe('pacote Americas', () => {
  it('marcas de ação extra como na figura do manual', () => {
    expect(MARCAS.map((c) => c.map((i) => PONTOS_TRILHA[i]))).toEqual([[3, 10], [1, 6], [0, 4], [2, 8], [3, 10]]);
  });
  it('40 cartas, 5 grupos, trilha de -3 a 10; todos começam com um no campo', () => {
    expect(BEIJAS).toHaveLength(40);
    expect([PONTOS_TRILHA[0], PONTOS_TRILHA.at(-1)]).toEqual([-3, 10]);
    const G = prepararMesa(['0', '1'], sorte(4), { americas: true });
    expect(G.jardim!.casas.filter(Boolean)).toHaveLength(5);
    expect(G.jogadores['0'].bf!.c).toBeTruthy();
    expect(placarDe(G, '0').beija).toBe(-15);
    expect(prepararMesa(['0'], sorte(4), { americas: true }).jardim).toBeNull();
  });
  for (const n of [2, 3, 5]) {
    it(`partidas completas com ${n}; nenhum beija-flor some ou duplica`, () => {
      for (let s = 1; s <= 30; s++) {
        const G = partidaAleatoria(n, s * 49979687 + n, { americas: true, europa: true, oceania: s % 2 === 0 });
        const em = [...G.jardim!.baralho, ...G.jardim!.descarte, ...G.jardim!.casas.filter(Boolean), ...G.ordem.flatMap((p) => Object.values(G.jogadores[p].bf!).filter(Boolean))];
        expect(em).toHaveLength(40);
        expect(new Set(em).size).toBe(40);
      }
    }, 120000);
  }
});
