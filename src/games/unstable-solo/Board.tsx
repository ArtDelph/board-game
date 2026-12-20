import type { BoardProps } from 'boardgame.io/react';
import type { SoloState } from '../../../games/unstable-solo/game';

// PLACEHOLDER: mesa real vem no passo 4 da skill novo-jogo (agente arte/frontend).
export function UnstableSoloBoard({ G }: BoardProps<SoloState>) {
  return (
    <div style={{ padding: 24 }}>
      <h2>Caça ao Unicórnio</h2>
      <p>Turno {G.turno} · Fase: {G.fase} · Baralho: {G.baralho.length}</p>
      <p>{G.log[G.log.length - 1] ?? 'Mesa em construção.'}</p>
    </div>
  );
}
