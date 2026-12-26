import { describe, expect, it } from 'vitest';
import { cena, jogar, malformados, type Cand } from '../_teste/util';
import { FileiraGame, TETO_TURNOS, alvos, fecharLinhas, membros, timeDe, timesPossiveis, type FileiraState } from './game';
import { meta } from './meta';
import { CANTO, TABULEIRO } from './tabuleiro';

const vazio = () => ({ fichas: Array(100).fill(null) as (number | null)[], linhas: [] as FileiraState['linhas'] });
const por = (G: ReturnType<typeof vazio>, casas: number[], time = 0) => {
  for (const i of casas) { G.fichas[i] = time; fecharLinhas(G, i); }
  return G.linhas.length;
};

describe('fileira', () => {
  it('tabuleiro: 4 cantos e cada carta sem valete duas vezes', () => {
    const n: Record<string, number> = {};
    for (const c of TABULEIRO) n[c] = (n[c] ?? 0) + 1;
    expect(n[CANTO]).toBe(4);
    delete n[CANTO];
    expect(Object.keys(n)).toHaveLength(48);
    expect(Object.values(n).every((x) => x === 2)).toBe(true);
    expect(Object.keys(n).some((c) => c.endsWith('jack'))).toBe(false);
  });
  it('linhas: canto, sobreposição e linha dupla', () => {
    expect(por(vazio(), [1, 2, 3, 4])).toBe(1);
    expect(por(vazio(), [11, 12, 13, 14, 15, 16])).toBe(1);
    expect(por(vazio(), [10, 11, 12, 13, 14, 15, 16, 17, 18])).toBe(2);
    expect(por(vazio(), [11, 12, 13, 14, 16, 17, 18, 19, 15])).toBe(2);
  });
  it('valetes: coringa em casa livre, remoção só fora de linha', () => {
    const G = vazio();
    por(G, [11, 12, 13, 14, 15], 1);
    G.fichas[50] = 1;
    expect(alvos(G, 'heart_jack', 0)).toEqual([50]);
    expect(alvos(G, 'spade_jack', 1)).toEqual([]);
    expect(alvos(G, 'club_jack', 0)).toHaveLength(90);
  });
  it('argumentos malformados não lançam exceção, na escolha de times e na partida', () => {
    expect(malformados(FileiraGame, 6, 's')).toEqual([]);
    const jaComecou = { ...FileiraGame, setup: (c: any, d: any) => ({ ...FileiraGame.setup!(c, d), fase: 'jogo' as const }) };
    expect(malformados(jaComecou, 2, 's')).toEqual([]);
  });
  it('times: só o assento 0 começa, com times iguais, e só então há cartas', () => {
    const c = cena(FileiraGame, 4);
    expect(c.G.maos['0']).toEqual([]);
    expect(c.j('0', 'jogar', 'club_jack', 1)).toBe(false);
    expect(c.j('1', 'sortear')).toBe(false);
    expect(c.j('2', 'numTimes', 3)).toBe(false);
    expect(c.j('1', 'entrar', 2)).toBe(false);
    expect(c.j('1', 'entrar', 0)).toBe(true);
    expect(c.j('0', 'comecar')).toBe(false);
    expect(c.j('2', 'entrar', 1)).toBe(true);
    expect(c.j('1', 'comecar')).toBe(false);
    expect(c.j('0', 'comecar')).toBe(true);
    expect(c.G.maos['3']).toHaveLength(6);
    expect(c.G.ordem).toEqual(['0', '2', '1', '3']);
    expect(c.j('1', 'entrar', 1)).toBe(false);
  });
  it('a vez alterna entre os times', () => {
    const c = cena(FileiraGame, 6);
    expect(c.j('0', 'numTimes', 3)).toBe(true);
    for (const [p, t] of [['1', 0], ['3', 1]] as const) c.j(p, 'entrar', t);
    expect(c.j('0', 'comecar')).toBe(true);
    const vistos: number[] = [];
    for (let i = 0; i < 7; i++) {
      const p = c.ctx.currentPlayer;
      vistos.push(timeDe(c.G, p));
      const carta = c.G.maos[p].find((x: string) => alvos(c.G, x, timeDe(c.G, p)).length);
      expect(c.j(p, 'jogar', carta, alvos(c.G, carta, timeDe(c.G, p))[0])).toBe(true);
    }
    expect(vistos).toEqual([0, 1, 2, 0, 1, 2, 0]);
  });
  it('sortear deixa os times iguais', () => {
    const c = cena(FileiraGame, 12);
    expect(c.j('0', 'sortear')).toBe(true);
    expect([0, 1].map((t) => membros(c.G, t).length)).toEqual([6, 6]);
  });
  it('não passa nem troca com jogada disponível', () => {
    const c = cena(FileiraGame, 2, (G) => { G.maos['0'] = ['club_jack']; G.fase = 'jogo'; });
    expect(c.j('0', 'passar')).toBe(false);
    expect(c.j('0', 'trocar', 'club_jack')).toBe(false);
  });
  it('partidas simuladas nunca travam', () => {
    for (const n of meta.numeros!) for (const times of timesPossiveis(n)) for (const seed of ['a', 'b', 'c']) {
      const fim = jogar({
        game: FileiraGame, n, seed, setup: { times }, limite: TETO_TURNOS * 3,
        candidatos: (G: FileiraState, _ctx, p) => {
          if (G.fase === 'times') return [[['comecar']]];
          const mao = G.maos[p], time = timeDe(G, p);
          return [
            mao.flatMap((c): Cand[] => alvos(G, c, time).map((i) => ['jogar', c, i])),
            mao.map((c): Cand => ['trocar', c]),
            [['passar']],
          ];
        },
        checar: (G: FileiraState) => {
          if (G.fase === 'jogo') expect(G.monte.length + G.descarte.length + Object.values(G.maos).flat().length).toBe(104);
          for (const l of G.linhas) expect(l.casas.every((i) => TABULEIRO[i] === CANTO || G.fichas[i] === l.time)).toBe(true);
        },
        visao: (v: FileiraState, _G, p) => {
          expect(v.monte.every((c) => c === 'x')).toBe(true);
          for (const [q, mao] of Object.entries(v.maos)) if (q !== p) expect(mao.every((c) => c === 'x')).toBe(true);
        },
      });
      expect(fim.ctx.gameover).toBeTruthy();
    }
  });
});
