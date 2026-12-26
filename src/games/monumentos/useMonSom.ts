import { useEffect, useRef } from 'react';
import type { MonState } from '../../../games/monumentos/game';
import { playSom, precarregarSons } from '../coup/som';

/** Sons: so compara o estado com o render anterior. */
export function useMonSom(G: MonState, eu: string | undefined) {
  const foto = { era: G.era, rodada: G.rodada, fim: !!G.vencedores, moedas: eu ? G.jog[eu].moedas : 0, escolhi: !!eu && !!G.escolhas[eu] };
  const ant = useRef<typeof foto | null>(null);
  useEffect(() => { precarregarSons(); }, []);
  useEffect(() => {
    const a = ant.current;
    ant.current = foto;
    if (!a) return;
    if (foto.fim && !a.fim) playSom('skVitoria');
    else if (foto.era !== a.era) playSom('trTambor');
    else if (foto.rodada !== a.rodada) playSom(eu && foto.moedas > a.moedas ? 'moeda' : 'virar');
    else if (foto.escolhi && !a.escolhi) playSom('skColocar');
  }, [G.seq, foto.escolhi, foto.fim]); // eslint-disable-line react-hooks/exhaustive-deps
}
