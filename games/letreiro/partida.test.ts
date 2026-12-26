import { describe, expect, it } from 'vitest';
import { analisar, BONUS, CENTRO, sacoCheio, type Nova, type Tabuleiro } from './regras';

const vazio = (): Tabuleiro => Array(225).fill(null);
const em = (casa: number, palavra: string, d = 1): Nova[] => [...palavra].map((l, i) => ({ casa: casa + i * d, l, coringa: false }));

describe('letreiro', () => {
  it('saco e bônus', () => {
    expect(sacoCheio()).toHaveLength(112);
    expect(BONUS[CENTRO]).toBe('P2');
    for (const [casa, b] of Object.entries(BONUS)) expect(BONUS[224 - Number(casa)]).toBe(b);
  });
  it('primeira palavra passa pelo centro e dobra', () => {
    expect(analisar(vazio(), em(0, 'casa'))).toHaveProperty('erro');
    expect(analisar(vazio(), em(CENTRO, 'casa'))).toMatchObject({ total: 10, palavras: [{ w: 'casa' }] });
  });
  it('cruza com o que está na mesa e recusa buraco ou ilha', () => {
    const tab = vazio();
    for (const n of em(CENTRO, 'casa')) tab[n.casa] = { l: n.l, coringa: false };
    expect(analisar(tab, em(CENTRO + 15, 'la', 15))).toMatchObject({ palavras: [{ w: 'cla' }] });
    expect(analisar(tab, em(0, 'oi'))).toHaveProperty('erro');
    expect(analisar(tab, [...em(CENTRO + 30, 'a'), ...em(CENTRO + 32, 'a')])).toHaveProperty('erro');
  });
});
