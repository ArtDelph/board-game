import { expect } from 'vitest';
import { todasVagas } from './apoio';
import { ave } from './cartas';
import { montar, prepararMesa } from './game';
import { responder } from './motor';
import { sorte } from './teste-apoio';
import type { Comida, Estado, Opcoes } from './tipos';

/** Joga uma partida inteira com escolhas aleatórias (preferindo pôr aves). */
export function partidaAleatoria(n: number, seed: number, opcoes: Opcoes = {}): Estado {
  const r = sorte(seed);
  const ordem = Array.from({ length: n }, (_, i) => String(i));
  const G = prepararMesa(ordem, r, opcoes);
  for (const p of ordem) {
    const j = G.jogadores[p];
    const ficam = j.mao.slice(0, 3);
    expect(montar({ G, r }, p, ficam, ['i', 's', 'p'] as Comida[], j.inicial!.bonus[0])).toBe(true);
  }
  let passos = 0;
  while (!G.fim) {
    const q = G.pergunta!;
    expect(q, `sem pergunta no passo ${passos}`).toBeTruthy();
    const jogar = q.opcoes.filter((o) => o.id.startsWith('jogar:'));
    const pool = q.tipo === 'acao' && jogar.length && r.D6() > 2 ? jogar : q.opcoes;
    const op = pool[Math.floor((r.D6() * 6 + r.D6() - 7) % pool.length)];
    expect(responder({ G, r }, q.p, op.id)).toBe(true);
    for (const p of ordem) {
      const j = G.jogadores[p];
      expect(Math.min(...Object.values(j.comida))).toBeGreaterThanOrEqual(0);
      for (const v of todasVagas(j)) expect(v.ovos >= 0 && v.ovos <= ave(v.ave).ovos).toBe(true);
    }
    expect(++passos).toBeLessThan(5000);
  }
  return G;
}
