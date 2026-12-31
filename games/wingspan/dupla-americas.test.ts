import { describe, expect, it } from 'vitest';
import { BEIJAS, PONTOS_TRILHA } from './americas';
import { MAPA, casasPara, maiorBloco } from './duet';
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
    expect(casasPara(G, 'b1', 'c', ['i', 'f']).every((i) => i >= 12 && i < 24)).toBe(true);
  });
  it('pontua o maior bloco ligado por lado', () => {
    const G = prepararMesa(['0', '1'], sorte(1), { duet: true });
    for (const i of [0, 1, 7, 20, 35]) G.duet!.mapa[i] = '0';
    expect(maiorBloco(G, '0')).toBe(3);
    expect(placarDe(G, '0').mapa).toBe(3);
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
  it('o néctar que sobra se perde antes da meta de alimento', () => {
    const r = sorte(8);
    const G = prepararMesa(['0', '1'], r, { americas: true, europa: true });
    for (const p of G.ordem) montar({ G, r }, p, [], [], G.jogadores[p].inicial!.bonus[0]);
    G.metasRodada[0] = 'comida';
    for (const p of G.ordem) Object.assign(G.jogadores[p].comida, { i: 0, s: 0, p: 0, f: 0, r: 0, n: 3 });
    G.fila = [{ t: 'fecharRodada', p: '0' }];
    avancar({ G, r });
    expect(G.jogadores['0'].metas[0]).toBe(0);
  });
});

describe('pacote Americas', () => {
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
