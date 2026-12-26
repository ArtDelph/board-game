import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { HEXES, VERTICES } from './mapa';
import { ArraialGame, MAX_FESTAS, MAX_TURNOS, PECAS, erguiveis, povoaveis, tem, trilhaveis, vitimas, type ArraialState } from './game';

const um = (i: number) => [0, 1, 2, 3, 4].map((r) => (r === i ? 1 : 0));
const candidatos = (G: ArraialState, ctx: any, p: string, r: Rng): Cand[][] => {
  const o = G.oferta;
  if (p !== ctx.currentPlayer) return o && !(p in o.resp) ? [[['responder', true, o.n], ['responder', false, o.n]]] : [];
  if (G.fase === 'inicio') return [[...povoaveis(G, p).map((v) => ['povoar', v]), ...trilhaveis(G, p).map((e) => ['trilhar', e])]];
  if (G.fase === 'rolar') return [[['rolar']]];
  if (G.fase === 'saci') return [HEXES.flatMap((_, h) => (vitimas(G, h, p).length ? vitimas(G, h, p).map((q) => ['saci', h, q]) : [['saci', h, null]]))];
  if (o) return r.r() < 0.2 ? [[['cancelar']]] : [ctx.playOrder.map((q: string) => ['fechar', q]), r.r() < 0.1 ? [['cancelar']] : [], [['cancelar']]];
  const obras = [...erguiveis(G, p).map((v) => ['erguer', v]), ...povoaveis(G, p).map((v) => ['povoar', v]), ['festejar']];
  const troca: Cand[] = [0, 1, 2, 3, 4].flatMap((a) => [0, 1, 2, 3, 4].map((b) => ['banco', a, b]));
  const oferta: Cand[] = G.maos[p].length ? [['propor', um(G.maos[p][0]), um((G.maos[p][0] + 1 + r.int(4)) % 5)]] : [];
  return [obras, r.r() < 0.5 ? trilhaveis(G, p).map((e) => ['trilhar', e]) : [], r.r() < 0.4 ? troca : [], r.r() < 0.3 ? oferta : [], [['passar']]];
};

describe('arraial estresse', () => {
  it.each([3, 4])('%i pessoas: limites de peças, distância e mãos escondidas', (n) => {
    for (const seed of SEMENTES.slice(0, 4)) {
      const res = jogar({
        game: ArraialGame, n, seed, candidatos, limite: 20000,
        ilegais: lixo(['povoar', 'trilhar', 'saci', 'erguer', 'banco', 'propor', 'responder', 'fechar']),
        checar: (G: ArraialState, ctx) => {
          G.predios.forEach((x, v) => { if (x) expect(VERTICES[v].vizinhos.some((w) => G.predios[w])).toBe(false); });
          for (const p of ctx.playOrder) {
            expect(G.trilhas.filter((d) => d === p).length).toBeLessThanOrEqual(PECAS.trilha);
            expect(G.predios.filter((x) => x?.p === p && !x!.vila).length).toBeLessThanOrEqual(PECAS.povoado);
            expect(G.predios.filter((x) => x?.p === p && x!.vila).length).toBeLessThanOrEqual(PECAS.vila);
            expect(G.festas[p]).toBeLessThanOrEqual(MAX_FESTAS);
            expect(G.maos[p].every((c) => c >= 0 && c <= 4)).toBe(true);
            expect(tem(G.maos[p], [0, 0, 0, 0, 0])).toBe(true);
          }
          expect(G.turnos).toBeLessThanOrEqual(MAX_TURNOS);
        },
        visao: (v: ArraialState, G: ArraialState, p) => {
          for (const [q, m] of Object.entries(v.maos)) if (q !== p) expect(m).toEqual(G.maos[q].map(() => -1));
        },
      });
      expect(res.ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });
  it('lixo no começo', () => expect(malformados(ArraialGame, 3, 's')).toEqual([]));
});
