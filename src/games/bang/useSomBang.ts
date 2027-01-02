import { useEffect, useRef } from 'react';
import type { BangState } from '../../../games/bang/motor';
import { playSom, precarregarSons } from '../coup/som';

/** Sons: so leem G (diff com o render anterior). Carta, tiro, desvio e dano soam no Palco. */
export function useSomBang(G: BangState, eu?: string) {
  const ant = useRef<{ seq: number; lance: number; vivos: number; vez: string; fim: boolean } | null>(null);
  useEffect(() => { precarregarSons(); }, []);
  useEffect(() => {
    const a = ant.current;
    const js = Object.values(G.jog);
    const f = { seq: G.seq, lance: G.lances?.[G.lances.length - 1]?.n ?? 0, vivos: js.filter((j) => j.vivo).length, vez: G.vez, fim: !!G.vencedor };
    ant.current = f;
    if (!a) return;
    if (f.fim && !a.fim) { playSom(eu && G.vencedor!.ids.includes(eu) ? 'skVitoria' : 'skSucesso'); return; }
    if (f.vivos < a.vivos) playSom('skPerda');
    else if (f.seq !== a.seq && f.lance === a.lance) playSom('ekJogar');
  });
}
