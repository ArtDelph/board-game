import { useEffect, useRef } from 'react';
import { playSom, precarregarSons } from '../coup/som';

/** Sons das mesas Vitrine e Vira-Vira: so compara o estado com o render anterior. */
export function useSomDuasFaces(G: { rodada: number; seq: number; etapa: string; vez: string }, eu: string | undefined, fimDeJogo: boolean) {
  const ant = useRef<{ rodada: number; seq: number; etapa: string; vez: string } | null>(null);
  useEffect(() => { precarregarSons(); }, []);
  useEffect(() => {
    const a = ant.current;
    ant.current = { rodada: G.rodada, seq: G.seq, etapa: G.etapa, vez: G.vez };
    if (!a) return;
    if (G.rodada !== a.rodada) { playSom('ekEmbaralhar'); return; }
    if (G.etapa === 'fim' && a.etapa !== 'fim') { playSom(fimDeJogo ? 'skVitoria' : 'skSucesso'); return; }
    if (G.seq !== a.seq) playSom('ekJogar');
    if (G.vez !== a.vez && G.vez === eu) playSom('ekCompra');
  });
}
