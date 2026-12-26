import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { CARTAS, ID } from './cartas';
import { BarracaoGame, tamanhos, type BarracaoState } from './game';

const ids = CARTAS.map((_, i) => i);
const candidatos = (G: BarracaoState, _ctx: any, p: string, r: Rng): Cand[][] => {
  if (G.pendente === 'ganhar') return [ids.map((i) => ['ganhar', i])];
  if (G.pendente) return [[[], [0], [0, 1], [0, 1, 2]].map((l) => ['escolher', l])];
  const acoes = G.mao[p].map((_, i) => ['jogar', i]);
  const compras = ids.filter((i) => CARTAS[i].custo >= 2 || r.r() < 0.1).map((i) => ['comprar', i]);
  return [acoes, compras, [['terminar']]];
};

describe('barracão estresse', () => {
  it.each([2, 3, 4])('%i pessoas: cartas se conservam, nada vaza', (n) => {
    for (const seed of SEMENTES) jogar({
      game: BarracaoGame, n, seed, candidatos,
      ilegais: lixo(['jogar', 'escolher', 'ganhar', 'comprar'], [], { escolher: '[[]]' }),
      checar: (G: BarracaoState) => {
        const conta = [...G.banca];
        for (const z of [G.monte, G.mao, G.descarte, G.mesa]) for (const l of Object.values(z)) for (const id of l) conta[id] += 1;
        for (const id of G.lixo) conta[id] += 1;
        expect(conta).toEqual(tamanhos(n).map((q, i) => q + n * (i === ID.vaquinha ? 8 : i === ID.ala ? 2 : 0))); // mais o baralho inicial
        expect(G.banca.every((q) => q >= 0)).toBe(true);
      },
      visao: (v: BarracaoState, G: BarracaoState, p) => {
        if (G.fim) return;
        expect(Object.values(v.monte).flat().every((x) => x === -1)).toBe(true);
        for (const [q, l] of Object.entries(v.mao)) expect(l).toEqual(q === p ? G.mao[q] : G.mao[q].map(() => -1));
      },
    });
  });
  it('lixo no começo', () => expect(malformados(BarracaoGame, 3, 's')).toEqual([]));
});
