import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { baralho, FASES } from './cartas';
import { IgarapeGame, radios, validas, type IgarapeState } from './game';

const candidatos = (G: IgarapeState, _ctx: any, p: string, r: Rng): Cand[][] => {
  if (G.etapa === 'resultado') return [[['continuar']]];
  const carta = p === G.vez ? validas(G, p).map((c) => ['jogar', c]) : [];
  const radio = r.r() < 0.1 ? [0, 1, 2, 3].flatMap((s) => [['sinal', s, 'quantas'], ['sinal', s, 'altas']]) : [];
  return [[...carta, ...radio]];
};

describe('igarape estresse', () => {
  it.each([3, 4, 5])('%i pessoas, fases 1 a 10: nunca trava, baralho inteiro, nada vaza', (n) => {
    for (let fase = 1; fase <= FASES.length; fase++) for (const seed of SEMENTES.slice(0, 2)) jogar({
      game: IgarapeGame, n, seed: `${seed}${fase}`, setup: { fase }, candidatos,
      parar: (G: IgarapeState) => G.tentativa > 6,
      ilegais: lixo(['jogar', 'sinal']),
      checar: (G: IgarapeState) => {
        const todas = [...Object.values(G.maos).flat(), ...G.mesa.map((j) => j.c), ...G.vazas.flatMap((v) => v.cartas.map((j) => j.c))];
        expect([...todas].sort((a, b) => a - b)).toEqual(baralho(n));
        expect(radios(G, n)).toBeGreaterThanOrEqual(0);
      },
      visao: (v: IgarapeState, G: IgarapeState, p) => {
        for (const [q, m] of Object.entries(v.maos)) if (q !== p) expect(m).toEqual(G.maos[q].map(() => -1));
      },
    });
  });
  it('lixo no começo', () => expect(malformados(IgarapeGame, 4, 's')).toEqual([]));
});
