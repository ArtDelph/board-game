import { describe, expect, it } from 'vitest';
import { malformados } from '../_teste/util';
import { BangGame } from './game';

describe('bang: servidor', () => {
  it('argumentos adulterados nao derrubam o servidor', () => {
    for (const expansoes of [[], ['dodge', 'hn', 'fof', 'wws', 'ouro', 'sombra'], ['vale', 'perigo', 'trem'], ['hn', 'promo']]) expect(malformados(BangGame, 4, 'lixo', { expansoes })).toEqual([]);
  });
});
