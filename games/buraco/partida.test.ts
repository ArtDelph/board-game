import { describe, it, expect } from 'vitest';
import { cabe } from '../types';
import { meta } from './meta';
import { BuracoGame, analisar, anexo, equipe, type Carta } from './game';
import { jogar, malformados, semRepetir, type Cand, type Partida } from '../_teste/util';

export const cands = (G: any, _ctx: any, p: string): Cand[][] => {
  if (G.etapa === 'fimMao') return [[['proximaMao']]];
  if (G.etapa === 'comprar') return [[['pegarLixo'], ['comprar'], ['comprar'], ['comprar']]];
  const mao = G.maos[p] as Carta[];
  const jogos: Cand[] = [];
  G.jogos[equipe(p)].forEach((j: any, i: number) => { for (const c of mao) if (anexo(j, [c])) jogos.push(['anexar', i, [c.id]]); });
  for (let a = 0; a < mao.length; a++) for (let b = a + 1; b < mao.length; b++) for (let c = b + 1; c < mao.length; c++) {
    if (analisar([mao[a], mao[b], mao[c]]).ok) jogos.push(['baixar', [mao[a].id, mao[b].id, mao[c].id]]);
  }
  // Descarta de preferencia a carta com menos vizinhas, sem jogar curinga fora.
  const util = (x: Carta) => (x.v === 0 || x.v === 2 ? 99 : mao.filter((y) => y !== x && ((y.n === x.n && Math.abs(y.v - x.v) <= 2) || y.v === x.v)).length);
  const desc = [...mao].sort((a, b) => util(a) - util(b)).map((c) => ['descartar', c.id] as Cand);
  return [jogos, desc.slice(0, 3), desc];
};

const ids = (G: any): number[] => [...Object.values<any>(G.maos).flat(), ...G.monte, ...G.lixo, ...G.mortos.flat(), ...G.jogos.flat().flatMap((j: any) => j.cartas)].map((c: Carta) => c.id);

const base = (n: number, seed: string, meta: number): Omit<Partida, 'candidatos'> => ({
  game: BuracoGame, n, seed, setup: { meta }, limite: 20000,
  checar: (G: any) => {
    expect(ids(G).length).toBe(108);
    expect(semRepetir(ids(G))).toBe(true);
    for (const j of G.jogos.flat()) expect(analisar(j.cartas).ok).toBe(true);
  },
  visao: (v: any, _G: any, p: string | null) => {
    for (const q of Object.keys(v.maos)) if (q !== p) expect(v.maos[q].every((c: Carta) => c.id < 0)).toBe(true);
    expect([...v.monte, ...v.mortos.flat()].every((c: Carta) => c.id < 0)).toBe(true);
  },
  ilegais: (G: any, ctx: any): [string, ...any[]][] => {
    const outro = G.maos[String((Number(ctx.currentPlayer) + 1) % ctx.numPlayers)][0]?.id ?? -1;
    return [[ctx.currentPlayer, 'descartar', outro], [ctx.currentPlayer, 'baixar', [outro, outro, outro]]];
  },
});

// Sem pegarLixo: cobre a partida so com compras do monte.
const semLixo: Partida['candidatos'] = (G, ctx, p, r) => cands(G, ctx, p).map((camada) => camada.filter((c) => c[0] !== 'pegarLixo'));

function inteira(n: number, meta: number, candidatos: Partida['candidatos']) {
  for (let k = 0; k < 3; k++) {
    const { G, ctx } = jogar({ ...base(n, `bur-${k}`, meta), candidatos });
    expect(Math.max(...G.pontos)).toBeGreaterThanOrEqual(meta);
    expect(ctx.gameover.vencedores).toHaveLength(n / 2);
  }
}

describe('buraco: partidas inteiras', () => {
  for (const n of [2, 4]) for (const meta of [500, 3000]) it(`${n} jogadores meta=${meta}, comprando do monte`, () => inteira(n, meta, semLixo));
  // Ja travou uma vez (a carta do lixo ficava sem uso). Casos minimos em regras.test.ts.
  for (const n of [2, 4]) it(`${n} jogadores pegando o lixo: a partida chega ao fim`, () => inteira(n, 3000, cands));
  // docs: so 2 ou 4. O servidor recusa pela lista meta.numeros (server/jogos.ts).
  it('so aceita 2 ou 4 jogadores', () => expect([1, 2, 3, 4, 5].filter((n) => cabe(meta, n))).toEqual([2, 4]));
  it('argumentos malformados nao lancam excecao', () => expect(malformados(BuracoGame, 4, 's')).toEqual([]));
});
