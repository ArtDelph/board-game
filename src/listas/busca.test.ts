import { describe, expect, it } from 'vitest';
import { LISTAS } from './dados';
import { buscar } from './Lista';

describe('busca de cartas no Como jogar', () => {
  it('Bang: acha sem acento e traz a ação', async () => {
    const g = await LISTAS.bang();
    expect(buscar(g, 'bencao')[0]).toEqual(expect.arrayContaining(['Bênção', 'Todas as cartas são de copas.']));
    expect(buscar(g, 'CERVEJA')[0][0]).toBe('Cerveja');
    expect(buscar(g, '  ')).toEqual([]);
    expect(buscar(g, 'xyzw')).toEqual([]);
  });
});
