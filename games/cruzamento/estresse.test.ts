import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { CruzamentoGame, type CruzamentoState } from './game';

const candidatos = (G: CruzamentoState, _ctx: any, p: string, r: Rng): Cand[][] => {
  if (G.fase === 'espera') return [[['comecar']]];
  if (p === G.vez) return [G.dica ? [] : [['dica', 'xyz']]];
  if (!G.dica) return [[], r.r() < 0.3 ? [['pular', G.rodada]] : []];
  const livres = Array.from({ length: G.grade * G.grade }, (_, i) => i).filter((i) => G.casas[i] === undefined);
  const marca = G.dica.marca;
  return [[...(marca != null ? [['confirmar', G.rodada, marca]] : []), ['marcar', G.rodada, livres[r.int(livres.length)]]]];
};

describe('cruzamento estresse', () => {
  it.each([2, 3, 4, 5, 6])('%i pessoas: nunca trava, cartas fecham, coordenada não vaza', (n) => {
    for (const grade of [3, 4, 5]) for (const seed of SEMENTES.slice(0, 3)) {
      const { G } = jogar({
        game: CruzamentoGame, n, seed: `${seed}${grade}`, setup: { grade }, candidatos,
        ilegais: lixo(['dica', 'marcar', 'confirmar', 'pular'], ['dica']),
        checar: (G: CruzamentoState) => expect(G.acertos + G.erros + G.restam + (G.carta === null ? 0 : 1)).toBe(grade * grade),
        visao: (v: CruzamentoState, G: CruzamentoState, p) => {
          expect(v.baralho).toEqual([]);
          expect(v.carta).toBe(p === G.vez ? G.carta : null);
        },
      });
      expect(G.acertos + G.erros).toBe(grade * grade);
    }
  });
  it('lixo no começo', () => expect(malformados(CruzamentoGame, 4, 's')).toEqual([]));
});
