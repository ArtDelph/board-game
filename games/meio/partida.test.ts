import { describe, expect, it } from 'vitest';
import { argsNoLog, cena, jogar, malformados, mesa, type Cand, type Rng } from '../_teste/util';
import { BARALHO_MUDAS, BARALHO_PEDIDOS, NA_MAO, PEDIDOS } from './cartas';
import { apurar, canteiroDe, MeioGame, type MeioState } from './game';

const candidatos = (G: MeioState, _c: unknown, p: string, r: Rng): Cand[][] =>
  G.escolhas[p] || !G.maos[p].length ? [] : [[['plantar', G.maos[p][r.int(G.maos[p].length)], r.r() < 0.5 ? 'e' : 'd']]];

describe('meio a meio', () => {
  it('baralho basta para 8 jogadores, sem carta repetida', () => {
    expect(BARALHO_MUDAS.length).toBeGreaterThanOrEqual(8 * 9);
    expect(BARALHO_PEDIDOS.length).toBeGreaterThanOrEqual(8 * 4);
    expect(new Set([...BARALHO_MUDAS, ...BARALHO_PEDIDOS]).size).toBe(BARALHO_MUDAS.length + BARALHO_PEDIDOS.length);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(MeioGame, 3, 's')).toEqual([]);
  });

  it('não joga carta alheia, lado inválido nem duas vezes no turno', () => {
    const c = cena(MeioGame, 3);
    const [a, b] = c.G.maos['0'];
    expect(c.j('0', 'plantar', c.G.maos['1'][0], 'e')).toBe(false);
    expect(c.j('0', 'plantar', a, 'x')).toBe(false);
    expect(c.j('0', 'plantar', a, 'e')).toBe(true);
    expect(c.j('0', 'plantar', b, 'd')).toBe(false);
  });

  it('escolha e mão ficam escondidas, inclusive no histórico', () => {
    const m = mesa(MeioGame, 3, 'v');
    const carta = m.inicial.G.maos['0'][0];
    const s = m.mover(m.inicial, '0', ['plantar', carta, 'e']).s;
    for (const p of ['1', '2', null]) {
      expect(m.vista(s, p).escolhas['0']).toBe(true);
      expect(JSON.stringify(m.vista(s, p))).not.toContain(`"${carta}"`);
    }
    expect(JSON.stringify(argsNoLog(MeioGame, m.inicial, '0', ['plantar', carta, 'e'], '1') ?? null)).not.toContain(carta);
  });

  it('o último canteiro liga o último ao primeiro, pontua os dois e empate não dá maioria', () => {
    expect([canteiroDe(0, 'e', 4), canteiroDe(3, 'd', 4)]).toEqual([3, 3]);
    const poe = (...c: string[]) => c.map((carta) => ({ carta, dono: '0' }));
    const r = apurar([poe('m0-9-a', 'p-campea-0'), poe('m1-9-a'), poe('m2-1-a', 'p-miuda-0')], ['0', '1', '2']);
    expect(r.resultado.map((x) => x.cumpriu)).toEqual([false, true]);
    expect(r.pontos).toEqual({ '0': 3, '1': 0, '2': 3 });
  });

  it('partidas completas de 3 a 8 jogadores', () => {
    for (let n = 3; n <= 8; n++) {
      const { G } = jogar({
        game: MeioGame, n, seed: `p${n}`, candidatos,
        checar: (G: MeioState) => expect(Object.values(G.maos).flat().length + G.canteiros.flat().length).toBe(n * NA_MAO),
        visao: (v: MeioState, G: MeioState, p) => {
          for (const q of Object.keys(G.maos)) if (q !== p) {
            expect(v.maos[q].every((c) => c === '?')).toBe(true);
            if (G.escolhas[q]) expect(v.escolhas[q]).toBe(true);
          }
        },
      });
      expect(G.resultado).not.toBeNull();
      expect(G.canteiros.flat().length).toBe(n * NA_MAO);
    }
  });

  it('todo pedido é atingível e nenhum é garantido', () => {
    const vezes: Record<string, [number, number]> = Object.fromEntries(Object.keys(PEDIDOS).map((k) => [k, [0, 0]]));
    for (let k = 0; k < 120; k++) {
      const { G } = jogar({ game: MeioGame, n: 3 + (k % 6), seed: `a${k}`, candidatos });
      for (const x of G.resultado) vezes[x.carta.split('-')[1]][x.cumpriu ? 0 : 1] += 1;
    }
    for (const [k, [sim, nao]] of Object.entries(vezes)) {
      expect(sim, `${k} nunca cumprido`).toBeGreaterThan(0);
      expect(nao, `${k} sempre cumprido`).toBeGreaterThan(0);
    }
  });
});
