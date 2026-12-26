import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand, type Rng } from '../_teste/util';
import { SEMENTES, lixo } from '../_teste/lixo';
import { CIDADES } from './mapa';
import { AceiroGame, COPIAS, ESTIAGENS, FOCOS, MAO, destinos, podeBase, podeConter, podeDar, type AceiroState } from './game';

const candidatos = (G: AceiroState, ctx: any, p: string, r: Rng): Cand[][] => {
  if (p !== ctx.currentPlayer) return [];
  if (G.fase === 'descartar') return [G.maos[p].map((_, i) => ['descartar', i])];
  const passar = ctx.playOrder.flatMap((q: string) => [[p, q], [q, p]].flatMap(([de, para]) => G.maos[de].flatMap((_, i) => (podeDar(G, de, para, i) ? [['passar', de, para, i]] : []))));
  return [
    [0, 1, 2, 3].filter((f) => podeConter(G, p, f)).map((f) => ['conter', f]),
    r.r() < 0.7 ? [0, 1, 2, 3].filter((f) => G.focos[G.onde[p]][f]).map((f) => ['apagar', f]) : [],
    r.r() < 0.2 && podeBase(G, p) ? [['base']] : [],
    r.r() < 0.15 ? passar : [],
    r.r() < 0.1 ? G.maos[p].map((_, i) => ['voar', i]) : [],
    r.r() < 0.9 ? destinos(G, p).map((c) => ['andar', c]) : [],
    [['encerrar']],
  ];
};

describe('aceiro estresse', () => {
  it.each([2, 3, 4])('%i pessoas: termina, focos e cartas se conservam, baralhos escondidos', (n) => {
    for (const seed of SEMENTES) jogar({
      game: AceiroGame, n, seed, candidatos,
      ilegais: lixo(['andar', 'voar', 'apagar', 'passar', 'conter', 'descartar']),
      checar: (G: AceiroState, ctx) => {
        for (let f = 0; f < 4; f++) expect(G.reserva[f] + G.focos.reduce((s, c) => s + c[f], 0)).toBe(FOCOS);
        expect(G.focos.flat().every((x) => x >= 0 && x <= 3)).toBe(true);
        expect([...G.baralho, ...G.descarte, ...Object.values(G.maos).flat()]).toHaveLength(COPIAS * CIDADES.length + ESTIAGENS);
        expect([...G.fogo, ...G.queimadas].sort((a, b) => a - b)).toEqual(CIDADES.map((_, i) => i));
        for (const p of ctx.playOrder) if (!G.fim && (p !== ctx.currentPlayer || G.fase !== 'descartar')) expect(G.maos[p].length).toBeLessThanOrEqual(MAO);
      },
      visao: (v: AceiroState, G: AceiroState) => {
        expect([...v.baralho, ...v.fogo].every((c) => c === -1)).toBe(true);
        expect(v.baralho).toHaveLength(G.baralho.length);
      },
    });
  });
  it('lixo no começo', () => expect(malformados(AceiroGame, 3, 's')).toEqual([]));
});
