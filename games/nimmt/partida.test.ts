import { describe, expect, it } from 'vitest';
import { bois, destino, NimmtGame, novoBaralho, soma, type NimmtState } from './game';

const ctx = { playOrder: ['0', '1', '2'] } as any;
const random = { Shuffle: <T,>(a: T[]) => [...a] };
const mv = (G: NimmtState, nome: 'escolher' | 'pegar', p: string, a: number) => (NimmtGame.moves as any)[nome].move({ G, ctx, random, playerID: p }, a);
const novo = () => (NimmtGame.setup as any)({ ctx, random }) as NimmtState;

describe('6 nimmt!', () => {
  it('baralho tem 171 bois', () => expect(soma(novoBaralho())).toBe(171));
  it('valores especiais', () => expect([55, 22, 30, 15, 7].map(bois)).toEqual([7, 5, 3, 2, 1]));
  it('carta entra no final mais próximo abaixo', () => {
    expect(destino([[10], [40], [30], [90]], 35)).toBe(2);
    expect(destino([[10], [40], [30], [90]], 5)).toBe(-1);
  });
  it('sexta carta recolhe a fila', () => {
    const G = novo();
    G.filas = [[1, 2, 3, 4, 5], [50], [60], [70]];
    G.maos = { '0': [6, 100], '1': [51, 101], '2': [61, 102] };
    mv(G, 'escolher', '0', 6); mv(G, 'escolher', '1', 51); mv(G, 'escolher', '2', 61);
    expect(G.filas[0]).toEqual([6]);
    expect(G.pontos['0']).toBe(soma([1, 2, 3, 4, 5]));
  });
  it('carta baixa pausa até escolher a fila', () => {
    const G = novo();
    G.filas = [[20], [50], [60], [70]];
    G.maos = { '0': [6, 100], '1': [51, 101], '2': [61, 102] };
    mv(G, 'escolher', '0', 6); mv(G, 'escolher', '1', 51); mv(G, 'escolher', '2', 61);
    expect(G.escolhendo).toBe('0');
    mv(G, 'pegar', '0', 1);
    expect(G.filas).toEqual([[20, 51], [6], [60, 61], [70]]);
    expect(G.escolhendo).toBe(null);
  });
  it('partida inteira termina', () => {
    const G = novo();
    for (let i = 0; i < 5000 && !G.acabou; i++) {
      if (G.escolhendo !== null) mv(G, 'pegar', G.escolhendo, 0);
      else for (const p of ctx.playOrder) mv(G, 'escolher', p, G.maos[p][0]);
    }
    expect(G.acabou).toBe(true);
    expect(Math.max(...Object.values(G.pontos))).toBeGreaterThan(66);
  });
});
