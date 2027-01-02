// O aviso "Sua vez" lê o G de cada jogo: um campo errado derrubaria a mesa inteira.
import { describe, expect, it } from 'vitest';
import { mesa } from './_teste/util';
import { vezNaFesta } from './festa';
import { catalogo } from './metas';

const motores = import.meta.glob('./*/game.ts') as Record<string, () => Promise<Record<string, unknown>>>;

describe('aviso de vez no começo de cada jogo', () => {
  it.each(catalogo.map((c) => [c.meta.id, c.meta.minPlayers] as const))('%s', async (id, n) => {
    const carregar = motores[`./${id}/game.ts`];
    if (!carregar) return; // jogo sem motor próprio em games/<id>
    const game = Object.values(await carregar()).find((x): x is { setup: unknown } => !!x && typeof x === 'object' && 'moves' in x) as any;
    if (!game) return;
    const t = mesa(game, n, 'vez');
    for (let p = 0; p < n; p++) {
      const eu = String(p);
      const r = vezNaFesta(id, t.vista(t.inicial, eu), eu, t.inicial.ctx.currentPlayer);
      expect([true, false, null]).toContain(r);
    }
  });
});
