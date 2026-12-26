import { describe, expect, it } from 'vitest';
import { cena } from '../_teste/util';
import { ID } from './cartas';
import { BarracaoGame, type BarracaoState } from './game';

const com = (mao: string[], ajuste?: (G: BarracaoState) => void) => cena(BarracaoGame, 2, (G: BarracaoState) => {
  G.mao['0'] = mao.map((k) => ID[k]);
  ajuste?.(G);
});

describe('barracão', () => {
  it('comprar usa as moedas da mão e fecha a fase de ações', () => {
    const c = com(['vaquinha', 'vaquinha', 'vaquinha', 'passista', 'ala']);
    expect(c.j('0', 'comprar', ID.rifa)).toBe(true);
    expect(c.G.descarte['0']).toEqual([ID.rifa]);
    expect(c.G.mesa['0']).toHaveLength(3);
    expect(c.j('0', 'jogar', 0)).toBe(false);
    expect(c.j('0', 'terminar')).toBe(true);
    expect(c.G.mao['0']).toHaveLength(5);
    expect(c.ctx.currentPlayer).toBe('1');
  });
  it('mutirão destrói até 2 e rende 1', () => {
    const c = com(['mutirao', 'ala', 'ala', 'ala']);
    expect(c.j('0', 'jogar', 0)).toBe(true);
    expect(c.j('0', 'terminar')).toBe(false);
    expect(c.j('0', 'escolher', [0, 1, 2])).toBe(false);
    expect(c.j('0', 'escolher', [0, 1])).toBe(true);
    expect(c.G.lixo).toHaveLength(2);
    expect(c.G.dinheiro).toBe(1);
  });
  it('fofoca dá vaia aos rivais', () => {
    const c = com(['fofoca']);
    expect(c.j('0', 'jogar', 0)).toBe(true);
    expect(c.G.descarte['1']).toEqual([ID.vaia]);
  });
  it('sem abre-alas o jogo acaba no fim da vez', () => {
    const c = com([], (G) => { G.banca[ID.abrealas] = 0; });
    expect(c.j('0', 'terminar')).toBe(true);
    expect(c.ctx.gameover).toBeTruthy();
  });
});
