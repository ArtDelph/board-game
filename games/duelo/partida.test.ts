import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { CARTAS, FORMATOS, MARAVILHAS } from './cartas';
import { DueloGame, comercio, custoCarta, livre, opcoesPendentes, type DueloState } from './game';

describe('duelo', () => {
  it('baralhos e formatos com as contagens do manual', () => {
    expect([1, 2, 3].map((e) => CARTAS.filter((c) => c.era === e && c.cor !== 'roxa').length)).toEqual([23, 23, 20]);
    expect(CARTAS.filter((c) => c.cor === 'roxa')).toHaveLength(7);
    expect(MARAVILHAS).toHaveLength(12);
    expect([1, 2, 3].map((e) => FORMATOS[e as 1].flat().length)).toEqual([20, 20, 20]);
    for (const c of CARTAS) if (c.elo) expect(CARTAS.some((x) => x.id === c.elo && x.era < c.era)).toBe(true);
  });
  it('compra: preço sobe com a produção do rival, paiol fixa em 1, elo é de graça', () => {
    const c = cena(DueloGame, 2);
    c.G.cidades['1'].cartas = ['cantaria'];
    expect(comercio(c.G, '0', 'PM')).toBe(4 + 2);
    c.G.cidades['0'].cartas = ['paiolpedra', 'lenha'];
    expect(comercio(c.G, '0', 'PPM')).toBe(2);
    c.G.cidades['0'].cartas = ['teatro'];
    expect(custoCarta(c.G, '0', 'estatua')).toEqual({ total: 0, troca: 0, elo: true });
  });
  it('argumentos malformados não lançam exceção', () => {
    expect(malformados(DueloGame, 2, 's')).toEqual([]);
  });
  it('partidas simuladas terminam e não revelam cartas viradas', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      const fim = jogar({
        game: DueloGame, n: 2, seed, limite: 600,
        candidatos: (G: DueloState, _ctx, p) => {
          if (G.fase === 'sorteio') return [G.oferta.map((m): Cand => ['escolherMaravilha', m])];
          if (G.fase === 'inicio') return [[['comecar', p]]];
          if (G.pendentes.length) return [opcoesPendentes(G).map((o): Cand => ['escolher', o])];
          const livres = G.mesa.map((_, i) => i).filter((i) => livre(G.mesa, i));
          return [
            livres.flatMap((i): Cand[] => [['jogar', i, 'construir'], ...G.cidades[p].maravilhas.map((m): Cand => ['jogar', i, 'maravilha', m.id])]),
            livres.map((i): Cand => ['jogar', i, 'descartar']),
          ];
        },
        checar: (G: DueloState) => {
          expect(G.cidades['0'].moedas).toBeGreaterThanOrEqual(0);
          expect(G.cidades['1'].moedas).toBeGreaterThanOrEqual(0);
        },
        visao: (v: DueloState) => expect(v.mesa.every((x) => x.aberta || x.tirada || x.id === null)).toBe(true),
      });
      expect(fim.ctx.gameover).toBeTruthy();
    }
  });
});
