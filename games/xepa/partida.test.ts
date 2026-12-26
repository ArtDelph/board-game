import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, semRepetir, todos, type Cand } from '../_teste/util';
import { CARTAS, FIADO, FREGUESES } from './cartas';
import { ESTOQUE, FIADOS, LIMITE, META, pagamento, soma, XepaGame, type XepaState } from './game';

const candidatos = (G: XepaState, _ctx: unknown, p: string): Cand[][] => {
  if (G.fase === 'devolver') return [[0, 1, 2, 3, 4, FIADO].map((b) => ['devolver', b])];
  const lugares = [0, 1, 2].flatMap((n) => [0, 1, 2, 3].map((i) => [n, i]));
  const trios = todos([0, 1, 2, 3, 4]).filter((s) => s.length === 3 && s.every((b) => G.banca[b]));
  return [
    [...lugares.map((l) => ['comprar', ...l]), ...G.reservas[p].map((_, k) => ['comprarReserva', k])],
    trios.map((s) => ['pegar', s]),
    [0, 1, 2, 3, 4].flatMap((b) => [['par', b], ['pegar', [b]]]),
    [...lugares.map((l) => ['reservar', ...l]), ['reservar', 0, -1]],
    [['passar']],
  ];
};

describe('xepa', () => {
  it('60 cartas, nenhuma repetida', () => {
    expect(CARTAS).toHaveLength(60);
    expect(semRepetir(CARTAS.map((c) => JSON.stringify([c.nivel, c.bem, c.custo])))).toBe(true);
  });

  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(XepaGame, 3, 's')).toEqual([]);
  });

  it('partidas completas terminam e conservam fichas e cartas', () => {
    for (const n of [2, 3, 4]) for (const seed of ['a', 'b', 'c', 'd']) {
      const r = jogar({
        game: XepaGame, n, seed, candidatos,
        checar: (G: XepaState) => {
          for (let b = 0; b <= FIADO; b++) expect(G.banca[b] + soma(Object.values(G.fichas).map((f) => f[b]))).toBe(b === FIADO ? FIADOS : ESTOQUE[n]);
          if (G.fase === 'agir') for (const f of Object.values(G.fichas)) expect(soma(f)).toBeLessThanOrEqual(LIMITE);
          const cartas = [...G.montes.flat(), ...G.vitrine.flat().filter((c) => c !== null), ...Object.values(G.compradas).flat(), ...Object.values(G.reservas).flat().map((x) => x.id)];
          expect(cartas).toHaveLength(60);
          expect(semRepetir(cartas)).toBe(true);
        },
        visao: (v: XepaState, G: XepaState, p) => {
          expect(v.montes.flat().every((c) => c === -1)).toBe(true);
          for (const [q, l] of Object.entries(v.reservas)) l.forEach((x, k) => expect(x.id).toBe(q !== p && G.reservas[q][k].secreta ? -1 : G.reservas[q][k].id));
        },
      });
      expect(r.ctx.gameover.vencedores.length).toBeGreaterThan(0);
    }
  });

  it('desconto e fiado entram no pagamento', () => {
    const c = cena(XepaGame, 2, (G: XepaState) => { G.fichas['0'] = [0, 0, 0, 0, 0, 3]; });
    // Banca de tomate, molde "3 couves"; a primeira carta comprada dá desconto de couve.
    const alvo = CARTAS.findIndex((x) => x.nivel === 0 && x.custo[2] === 3 && soma(x.custo) === 3);
    expect(pagamento(c.G, '0', alvo)).toEqual([0, 0, 0, 0, 0, 3]);
    const couve = CARTAS.findIndex((x) => x.bem === 2);
    c.G.compradas['0'].push(couve);
    expect(pagamento(c.G, '0', alvo)).toEqual([0, 0, 0, 0, 0, 2]);
  });

  it('a rodada é completada depois da meta e o freguês vem sozinho', () => {
    const c = cena(XepaGame, 2, (G: XepaState) => {
      G.total['0'] = META - 3;
      G.compradas['0'] = [0, 5, 10, 1, 6, 11];
      G.fregueses = [FREGUESES.findIndex((f) => f.nome === 'Dona Cida')];
    });
    expect(c.j('0', 'pegar', [0])).toBe(true);
    expect(c.G.total['0']).toBe(META);
    expect(c.ctx.gameover).toBeUndefined();
    expect(c.j('1', 'pegar', [1])).toBe(true);
    expect(c.ctx.gameover.vencedores).toEqual(['0']);
  });

  it('acima do limite é preciso devolver antes de passar a vez', () => {
    const c = cena(XepaGame, 2, (G: XepaState) => { G.fichas['0'] = [3, 3, 3, 0, 0, 0]; });
    expect(c.j('0', 'pegar', [3])).toBe(true);
    expect(c.G.fase).toBe('devolver');
    expect(c.j('0', 'pegar', [4])).toBe(false);
    expect(c.j('0', 'devolver', 0)).toBe(true);
    expect(c.ctx.currentPlayer).toBe('1');
  });
});
