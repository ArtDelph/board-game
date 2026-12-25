import { useEffect, useRef } from 'react';
import type { MochilaoState } from '../../../games/mochilao/game';
import { playSom, precarregarSons } from '../coup/som';

/** Só compara o estado com o render anterior. */
export function useSomMochilao(G: MochilaoState, eu: string | undefined) {
  const ant = useRef<MochilaoState | null>(null);
  useEffect(() => { precarregarSons(); }, []);
  useEffect(() => {
    const a = ant.current;
    ant.current = G;
    if (!a || a.seq === G.seq) return;
    if (G.etapa === 'fim') playSom('skVitoria');
    else if (G.fora.length > a.fora.length) playSom('skPerda');
    else if (G.oferta && G.oferta.para === eu) playSom('trSinal');
    else if (G.etapa === 'escolher') playSom('skColocar');
    else if (Object.keys(G.saldo).some((p) => G.saldo[p] !== a.saldo[p])) playSom('moeda');
    else playSom('ekJogar');
  }, [G, eu]);
}
