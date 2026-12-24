import { expect, it } from 'vitest';
import { games } from './index';
import { catalogo } from './metas';
import { cabe, faixa } from './types';
import { ajuda } from './ajuda';

it('catálogo leve do front lista os mesmos jogos do servidor', () => {
  expect(catalogo.map((c) => c.meta)).toEqual(games.map((g) => g.meta));
  expect(new Set(games.map((g) => g.game.name)).size).toBe(games.length);
  for (const g of games) { expect(g.game.name).toBe(g.meta.id); expect(ajuda[g.meta.id], g.meta.id).toBeTruthy(); }
});
it('Buraco e Escopa só aceitam 2 ou 4', () => {
  for (const id of ['buraco', 'escopa']) {
    const m = catalogo.find((c) => c.meta.id === id)!.meta;
    expect([1, 2, 3, 4, 5].filter((n) => cabe(m, n))).toEqual([2, 4]);
    expect(faixa(m)).toBe('2 ou 4 jogadores');
  }
});
