// Invariantes checadas a cada jogada das partidas inteiras.
import { describe, expect, it } from 'vitest';
import { jogar, semRepetir } from '../_teste/util';
import { BangGame } from './game';
import type { BangState } from './game';
import { candidatos, todasCartas, todosEquipsEm } from './apoio-teste';
import { ehVagao } from './trem';

export const checar = (total: number) => (G: BangState) => {
  const todas = todasCartas(G);
  if (G.trem) {
    // os 16 vagoes nunca se perdem nem entram no baralho comum
    const v = [...todas.filter(ehVagao), ...G.trem.vagoes, ...G.trem.monte];
    expect([v.length, semRepetir(v)]).toEqual([16, true]);
  }
  const c = todas.filter((x) => !ehVagao(x));
  expect(c.length).toBe(total);
  expect(semRepetir(c)).toBe(true);
  if (G.ouro) {
    const e = todosEquipsEm(G);
    expect([e.length, semRepetir(e)]).toEqual([24, true]);
    expect(Object.values(G.ouro).every((n) => n >= 0)).toBe(true);
  }
  for (const p of G.ordem) {
    const j = G.jog[p];
    if (!G.vencedor) expect(j.vivo ? j.vida >= -3 : j.mao.length + j.mesa.length === 0).toBe(true);
  }
};
export const visao = (v: BangState, G: BangState, p: string | null) => {
  if (G.vencedor) return;
  expect(v.baralho.every((c) => c === 'x')).toBe(true);
  for (const q of G.ordem) if (q !== p) {
    if (G.wws !== 'cartasabertas') expect(v.jog[q].mao.every((c) => c === 'x')).toBe(true);
    if (!G.trio && G.jog[q].vivo && G.jog[q].papel !== 'xerife') expect(v.jog[q].papel).toBe('?');
  }
};

/** Cartas em jogo com estas expansoes. */
const total = (exp: string[]) => 80 + (exp.includes('dodge') ? 40 : 0) + (exp.includes('vale') ? 16 : 0) + (exp.includes('perigo') ? 28 : 0) + (exp.includes('trem') ? 15 : 0);

/** Um grupo de partidas inteiras por combinacao de expansoes ("" = base). */
export function partidas(grupos: string[], de: number, ate: number, sementes: number) {
  describe('bang: partidas inteiras', () => {
    it.each(grupos)('[%s]', (nomes) => {
      const expansoes = nomes ? nomes.split(' ') : [];
      for (let n = de; n <= ate; n++) for (let s = 0; s < sementes; s++) {
        const { G } = jogar({ game: BangGame, n, seed: `p-${nomes}-${n}-${s}`, setup: { expansoes }, candidatos, checar: checar(total(expansoes)), visao });
        expect(G.vencedor).toBeTruthy();
      }
    });
  });
}
