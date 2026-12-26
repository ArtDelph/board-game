import { describe, it, expect } from 'vitest';
import { Client } from 'boardgame.io/client';
import { UnstableSoloGame, pontuar, nivel, type SoloState } from './game';

// Fonte: docs/manuais/unstable-solo.md. Setup embrulhado para fixar baralho/campo.
function novo(ajuste?: (G: SoloState) => void): any {
  const game = { ...UnstableSoloGame, setup: (a: any) => { const G = (UnstableSoloGame.setup as any)(a); ajuste?.(G); return G; } };
  return Client({ game: game as any, numPlayers: 1, playerID: '0' });
}
const G = (c: any): SoloState => c.store.getState().G;
function jogar(c: any, tipo: string, ...args: any[]): boolean {
  const antes = c.store.getState()._stateID;
  c.store.dispatch({ type: 'MAKE_MOVE', payload: { type: tipo, args, playerID: '0', credentials: undefined } });
  return c.store.getState()._stateID !== antes;
}

describe('Caça ao Unicórnio', () => {
  it('setup 5x6 com 22 Básicos + 8 Nitridos, 30 Mágicos, começa na Ação', () => {
    const c = novo();
    expect(G(c).campo.length).toBe(30);
    expect(G(c).campo.filter((x) => x!.tipo === 'basico').length).toBe(22);
    expect(G(c).campo.filter((x) => x!.tipo === 'nitrido').length).toBe(8);
    expect(G(c).baralho.length).toBe(30);
    expect(G(c).fase).toBe('acao');
    const vista = c.getState().G as SoloState;
    expect(vista.campo.every((x) => x!.tipo === 'x')).toBe(true);
    expect(vista.baralho.every((x) => x === 'x')).toBe(true);
  });

  it('DESTROY + compra de Instantânea com alvo', () => {
    const c = novo((g) => { g.baralho = ['shark-with-a-horn', 'rhinocorn']; });
    expect(jogar(c, 'comprar')).toBe(false); // antes da ação
    expect(jogar(c, 'acaoDestruir', 0)).toBe(true);
    expect(G(c).campo[0]).toBeNull();
    expect(G(c).cemiterio.length).toBe(1);
    expect(jogar(c, 'comprar')).toBe(true);
    expect(G(c).fila[0].t).toBe('destruir');
    expect(jogar(c, 'destruir', 0)).toBe(false); // vazio
    expect(jogar(c, 'destruir', 1)).toBe(true);
    expect(G(c).descarte).toEqual(['shark-with-a-horn']);
    expect(G(c).fase).toBe('acao');
    expect(G(c).turno).toBe(2);
  });

  it('REVEAL marca a carta conhecida; Câmara substitui a anterior; ADJACENT', () => {
    const c = novo((g) => { g.baralho = ['zombie-unicorn', 'greedy-flying-unicorn', 'americorn', 'alluring-narwhal']; });
    jogar(c, 'acaoRevelar', 5);
    expect(G(c).conhecidas[5]).toBe(G(c).campo[5]!.tipo);
    jogar(c, 'comprar');
    expect(G(c).camara).toBe('zombie-unicorn');
    jogar(c, 'acaoRevelar', 6);
    jogar(c, 'comprar');
    expect(G(c).camara).toBe('greedy-flying-unicorn');
    expect(G(c).descarte).toEqual(['zombie-unicorn']);
    jogar(c, 'acaoRevelar', 7);
    expect(G(c).fila[0]).toMatchObject({ t: 'revelar', opcional: true });
    expect(jogar(c, 'pular')).toBe(true);
    jogar(c, 'comprar'); // Americórnio
    expect(jogar(c, 'destruir', 0)).toBe(true);
    expect(jogar(c, 'destruir', 2)).toBe(false); // não adjacente
    expect(jogar(c, 'destruir', 6)).toBe(true); // abaixo de 0
  });

  it('fim quando o baralho acaba, com pontuação e nível', () => {
    const c = novo((g) => { g.baralho = ['rhinocorn']; });
    jogar(c, 'acaoRevelar', 0);
    jogar(c, 'comprar');
    const go = c.getState().ctx.gameover;
    expect(G(c).fase).toBe('fimDeJogo');
    expect(go.pontos).toBe(22 - 44 + 16); // 22 Básicos -1, 8 Nitridos +2
    expect(go.venceu).toBe(false);
  });

  it('pontuação oficial e níveis', () => {
    const b = { id: 'b', tipo: 'basico' as const }, n = { id: 'n', tipo: 'nitrido' as const };
    expect(pontuar({ campo: Array(8).fill(n), cemiterio: Array(22).fill(b) })).toBe(38);
    expect(nivel(38)).toBe('Perfeito');
    expect(nivel(24)).toBe('Normal');
    expect(nivel(15)).toBeNull();
  });
});

describe('Caça ao Unicórnio: campo vazio', () => {
  it('turno com campo vazio vai direto para a compra', () => {
    const c = novo((g) => { g.campo = g.campo.map((x, i) => (i ? null : x)); g.baralho = ['shark-with-a-horn', 'rhinocorn']; });
    jogar(c, 'acaoDestruir', 0);
    jogar(c, 'comprar');
    expect(G(c).turno).toBe(2);
    expect(G(c).fase).toBe('compra');
  });
});
