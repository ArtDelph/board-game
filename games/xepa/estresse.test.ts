import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { CARTAS, FIADO } from './cartas';
import { ESTOQUE, FIADOS, LIMITE, MAX_RESERVA, XepaGame, soma, type XepaState } from './game';

const tres = [[0], [1], [2], [3], [4]].flatMap(([a]) => [[a], ...[1, 2, 3, 4].filter((b) => b > a).flatMap((b) => [[a, b], ...[2, 3, 4].filter((c) => c > b).map((c) => [a, b, c])])]);
const candidatos = (G: XepaState, _ctx: any, p: string, r: Rng): Cand[][] => {
  if (G.fase === 'devolver') return [[0, 1, 2, 3, 4, 5].map((b) => ['devolver', b])];
  const comprar = [0, 1, 2].flatMap((n) => [0, 1, 2, 3].map((i) => ['comprar', n, i])).concat([['comprarReserva', 0], ['comprarReserva', 1]]);
  const resto = [...tres.map((t) => ['pegar', t]), ...[0, 1, 2, 3, 4].map((b) => ['par', b]),
    ...[0, 1, 2].flatMap((n) => [-1, 0, 1, 2, 3].map((i) => ['reservar', n, i]))];
  return r.r() < 0.9 ? [comprar, resto, [['passar']]] : [resto, comprar, [['passar']]];
};

describe('xepa estresse', () => {
  it.each([2, 3, 4])('%i pessoas: fichas e cartas se conservam, nada vaza', (n) => {
    for (const seed of SEMENTES) jogar({
      game: XepaGame, n, seed, candidatos,
      ilegais: lixo(['pegar', 'par', 'reservar', 'comprar', 'comprarReserva', 'devolver']),
      checar: (G: XepaState, ctx) => {
        for (let b = 0; b <= FIADO; b++) {
          expect(G.banca[b] + Object.values(G.fichas).reduce((s, f) => s + f[b], 0)).toBe(b === FIADO ? FIADOS : ESTOQUE[n]);
          expect(G.banca[b]).toBeGreaterThanOrEqual(0);
        }
        const cartas = [...G.montes.flat(), ...G.vitrine.flat().filter((c) => c !== null), ...Object.values(G.compradas).flat(), ...Object.values(G.reservas).flat().map((x) => x.id)];
        expect([...cartas].sort((a, b) => a! - b!)).toEqual(CARTAS.map((_, i) => i));
        for (const p of ctx.playOrder) {
          if (G.fase !== 'devolver' || p !== ctx.currentPlayer) expect(soma(G.fichas[p])).toBeLessThanOrEqual(LIMITE);
          expect(G.reservas[p].length).toBeLessThanOrEqual(MAX_RESERVA);
        }
      },
      visao: (v: XepaState, G: XepaState, p) => {
        expect(v.montes.flat().every((c) => c === -1)).toBe(true);
        for (const [q, l] of Object.entries(v.reservas)) l.forEach((x, k) => expect(x.id).toBe(q !== p && G.reservas[q][k].secreta ? -1 : G.reservas[q][k].id));
      },
    });
  });
  it('lixo no começo', () => expect(malformados(XepaGame, 3, 's')).toEqual([]));
  // Falha conhecida: ao corrigir regra ou texto, trocar `it.fails` por `it`.
  it.fails('ajuda passo 3: reservar dá 1 fiado (pilha de 4 esgotada não dá)', () => {
    const c = cena(XepaGame, 2, (G: XepaState) => { G.banca[FIADO] = 0; G.fichas['1'][FIADO] = FIADOS; });
    expect(c.j('0', 'reservar', 0, 0)).toBe(true);
    expect(c.G.fichas['0'][FIADO]).toBe(1);
  });
});
