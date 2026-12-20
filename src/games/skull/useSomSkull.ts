import { useEffect, useRef } from 'react';
import type { Ctx } from 'boardgame.io';
import type { SkullState } from '../../../games/skull/game';
import { playSom, precarregarSons } from '../coup/som';

/** Sons do Skull: so leem G/ctx (diff com o render anterior); nunca alteram regras. */
type Foto = {
  etapa: SkullState['etapa'];
  colocados: number;
  aposta: number;
  passaram: number;
  reveladas: number;
  caveiraDe: string | null;
  sucesso: boolean | null;
  discos: Record<string, number>;
  vez: string;
  fim: boolean;
};

const soma = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
function foto(G: SkullState, ctx: Ctx): Foto {
  const discos: Record<string, number> = {};
  for (const p of Object.keys(G.discos)) discos[p] = G.discos[p].length;
  return {
    etapa: G.etapa,
    colocados: Object.values(G.pilha).reduce((a, s) => a + s.length, 0),
    aposta: G.aposta,
    passaram: Object.values(G.passou).filter(Boolean).length,
    reveladas: soma(G.reveladas),
    caveiraDe: G.caveiraDe,
    sucesso: G.sucesso,
    discos,
    vez: ctx.currentPlayer,
    fim: !!ctx.gameover,
  };
}

export function useSomSkull(G: SkullState, ctx: Ctx, eu: string | null | undefined) {
  const ant = useRef<Foto | null>(null);
  useEffect(() => { precarregarSons(); }, []);

  useEffect(() => {
    const a = ant.current;
    const n = foto(G, ctx);
    ant.current = n;
    if (!a) return;

    if (n.fim && !a.fim) {
      playSom('skVitoria', { atraso: 0.4 });
      return;
    }
    // Revelar: rosa (tom sobe a cada uma) ou caveira (grave + baque).
    if (n.caveiraDe && !a.caveiraDe) {
      playSom('skCaveira', { tom: 0.75 });
      playSom('skBaque', { tom: 0.6, atraso: 0.15 });
    } else if (n.reveladas > a.reveladas) {
      playSom('skRosa', { tom: 1 + Math.min(n.reveladas, 8) * 0.03 });
    }
    if (n.sucesso === true && a.sucesso !== true) playSom('skSucesso', { atraso: 0.3 });

    // Perda de disco / eliminacao.
    for (const p of Object.keys(n.discos)) {
      const antes = a.discos[p] ?? n.discos[p];
      if (n.discos[p] >= antes) continue;
      if (n.discos[p] === 0) playSom('skBaque', { tom: 0.5, vol: 1.1, atraso: 0.2 });
      else playSom('skPerda', { atraso: 0.1 });
    }

    if (n.colocados > a.colocados) playSom('skColocar');
    if (n.aposta > a.aposta) playSom('skAposta', { tom: 0.9 + Math.min(n.aposta, 12) * 0.03 });
    if (n.passaram > a.passaram) playSom('skPassar');

    if (eu != null && n.vez === eu && a.vez !== eu && !n.fim && n.etapa !== 'fim') {
      playSom('skVez', { tom: 1.4, atraso: 0.35 });
    }
  }, [G, ctx, eu]);
}
