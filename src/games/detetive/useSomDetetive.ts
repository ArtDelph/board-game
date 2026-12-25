import { useEffect, useRef } from 'react';
import type { DetetiveState } from '../../../games/detetive/game';
import { playSom, precarregarSons } from '../coup/som';

/** Sons da mesa: só compara o estado com o render anterior. */
export function useSomDetetive(G: DetetiveState, eu: string | undefined) {
  const foto = () => ({ rolagens: G.rolagens, lugar: G.lugar.join(), palpites: G.palpites.length, respondido: G.palpites.filter((p) => p.mostrou !== undefined).length, acusacoes: G.acusacoes.length, vencedor: G.vencedor });
  const ant = useRef<ReturnType<typeof foto> | null>(null);
  useEffect(() => { precarregarSons(); }, []);
  useEffect(() => {
    const a = ant.current, b = foto();
    ant.current = b;
    if (!a) return;
    if (b.vencedor !== null && a.vencedor === null) playSom(b.vencedor === eu ? 'skVitoria' : 'skSucesso');
    else if (b.acusacoes > a.acusacoes) playSom('skBaque');
    else if (b.palpites > a.palpites) playSom('ekNope');
    else if (b.respondido > a.respondido) playSom('ekCompra');
    else if (b.rolagens > a.rolagens) playSom('trTambor');
    else if (b.lugar !== a.lugar) playSom('ekJogar');
  });
}
