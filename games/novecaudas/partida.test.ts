import { describe, expect, it } from 'vitest';
import { jogar, malformados, type Cand } from '../_teste/util';
import { FICHAS, NoveCaudasGame, TETO_VAZAS, alvosKatana, apurar, baralho, claDe, fichaDe, fichaServe, fichasLivres, jogaveis, type NaMesa, type NoveCaudasState } from './game';
import { meta } from './meta';

const posta = (cor: 0 | 1 | null, valor: number, extra: Partial<NaMesa> = {}, tipo: 'num' | 'branca' = 'num'): NaMesa =>
  ({ p: '0', carta: { id: 0, tipo, cor, valor }, ficha: null, lado: null, oculta: false, destruida: false, ...extra });

describe('nove caudas', () => {
  it('baralho: 24 cartas com 2 ou 4, 30 com 6', () => {
    expect(baralho(2)).toHaveLength(24);
    expect(baralho(4)).toHaveLength(24);
    expect(baralho(6)).toHaveLength(30);
  });
  it('apuração: branca, inverter, +3 e carta destruída', () => {
    const base = [posta(0, 6), posta(1, 2)];
    expect(apurar(base).totais).toEqual([6, 2]);
    expect(apurar([...base, posta(null, 0, {}, 'branca')]).totais).toEqual([2, 6]);
    expect(apurar([posta(0, 6, { ficha: 'troca' }), posta(null, 0, {}, 'branca')]).totais).toEqual([6, 0]);
    expect(apurar([posta(0, 6, { destruida: true }), posta(1, 2, { ficha: 'mais3', lado: 1 })]).totais).toEqual([0, 5]);
  });
  it('argumentos malformados não lançam exceção', () => {
    for (const n of meta.numeros!) expect(malformados(NoveCaudasGame, n, 's')).toEqual([]);
  });
  it('partidas simuladas terminam e conservam o baralho', () => {
    for (const n of meta.numeros!) for (const seed of ['a', 'b', 'c', 'd']) {
      const fim = jogar({
        game: NoveCaudasGame, n, seed, limite: TETO_VAZAS * 20,
        candidatos: (G: NoveCaudasState, _ctx, p) => {
          if (G.fase === 'troca') return [G.maos[p].map((c): Cand => ['trocar', c.id])];
          if (G.fase === 'ficha') return [fichasLivres(G).map((f): Cand => ['escolherFicha', f, p])];
          const ficha = fichaDe(G, p);
          const lances = (usar: boolean) => jogaveis(G, p).flatMap((c): Cand[] => {
            if (usar && (!ficha || !fichaServe(G, ficha, c))) return [];
            const alvos = c.tipo === 'katana' ? alvosKatana(G, p) : [];
            return (alvos.length ? alvos : [undefined]).map((alvo): Cand => ['jogar', c.id, { alvo, ficha: usar, lado: claDe(p), pegar: G.recuperaveis[0]?.id }]);
          });
          return [lances(true), lances(false)];
        },
        checar: (G: NoveCaudasState) => {
          const todas = [...G.monte, ...G.descarte, ...Object.values(G.maos).flat(), ...Object.values(G.troca), ...G.mesa.map((m) => m.carta!)];
          expect(new Set(todas.map((c) => c.id)).size).toBe(baralho(n).length);
          expect(todas).toHaveLength(baralho(n).length);
          expect(G.fichas.filter(Boolean).every((f) => FICHAS.includes(f!.tipo))).toBe(true);
        },
        visao: (v: NoveCaudasState, _G, p) => {
          expect(v.monte.every((c) => c.id === -1)).toBe(true);
          for (const [q, mao] of Object.entries(v.maos)) if (q !== p) expect(mao.every((c) => c.id === -1)).toBe(true);
        },
      });
      expect(fim.ctx.gameover).toBeTruthy();
    }
  });
});
