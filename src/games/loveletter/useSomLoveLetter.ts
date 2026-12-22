import { useEffect, useRef } from 'react';
import type { LoveState } from '../../../games/loveletter/game';
import { playSom, precarregarSons } from '../coup/som';

/** Sons: so leem G (diff com o render anterior). */
export function useSomLoveLetter(G: LoveState, eu?: string) {
  const ant = useRef<{ rodada: number; jogada: number; fora: number; etapa: string; vez: string } | null>(null);
  useEffect(() => { precarregarSons(); }, []);
  useEffect(() => {
    const a = ant.current;
    const f = { rodada: G.rodada, jogada: G.ultima?.n ?? 0, fora: Object.values(G.fora).filter(Boolean).length, etapa: G.etapa, vez: G.vez };
    ant.current = f;
    if (!a) return;
    if (f.rodada !== a.rodada) { playSom('ekEmbaralhar'); return; }
    if (f.jogada !== a.jogada) playSom('ekJogar');
    if (f.fora > a.fora) playSom('skPerda');
    if (f.etapa === 'fim' && a.etapa !== 'fim') playSom(G.vencedor ? 'skVitoria' : 'skSucesso');
    else if (f.vez !== a.vez && f.vez === eu) playSom('ekCompra');
  });
}
