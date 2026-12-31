import { describe, expect, it } from 'vitest';
import { jogar, malformados } from '../_teste/util';
import { CatanGame } from './game';
import { candidatos, checar, visao } from './teste-apoio';

describe('sesmaria: partidas inteiras (base)', () => {
  for (const n of [3, 4]) for (const mapa of ['sorteado', 'primeira'] as const) {
    it(`${n} jogadores, mapa ${mapa}`, () => {
      const r = jogar({ game: CatanGame, n, seed: `base-${mapa}`, setup: { mapa }, candidatos, checar, visao, limite: 8000 });
      expect(r.ctx.gameover?.winner).toBeDefined();
    });
  }
  for (const n of [5, 6]) {
    it(`extensao: ${n} jogadores`, () => {
      const r = jogar({ game: CatanGame, n, seed: 'ext', candidatos, checar, visao, limite: 12000 });
      expect(r.ctx.gameover?.winner).toBeDefined();
      expect(r.G.tiles.length).toBe(30);
    });
  }
  it('argumentos malformados nao quebram', () => {
    expect(malformados(CatanGame, 3, 'lixo')).toEqual([]);
  });
});
