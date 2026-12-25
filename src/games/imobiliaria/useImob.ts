import { useEffect, useRef, useState } from 'react';
import type { ImobState } from '../../../games/imobiliaria/game';
import { playSom, precarregarSons } from '../coup/som';

const PASSO_MS = 150;

/** Posicao mostrada de cada peao: anda casa a casa ate a do estado (saltos longos vao direto). So visual. */
export function usePosicoes(G: ImobState): Record<string, number> {
  const alvo = Object.entries(G.jog).map(([p, j]) => `${p}:${j.pos}`).join();
  const [pos, setPos] = useState<Record<string, number>>(() => Object.fromEntries(Object.entries(G.jog).map(([p, j]) => [p, j.pos])));
  useEffect(() => {
    const fim: Record<string, number> = Object.fromEntries(alvo.split(',').map((x) => x.split(':')).map(([p, v]) => [p, Number(v)]));
    const longe = Object.keys(fim).filter((p) => fim[p] !== pos[p]);
    if (!longe.length) return;
    const seco = document.visibilityState === 'hidden' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => setPos(Object.fromEntries(Object.keys(fim).map((p) => {
      const d = (fim[p] - pos[p] + 40) % 40;
      return [p, d === 0 || d > 12 || seco ? fim[p] : (pos[p] + 1) % 40];
    }))), seco ? 0 : PASSO_MS);
    return () => clearTimeout(t);
  }, [alvo, pos]);
  return pos;
}

/** Sons: so compara o estado com o render anterior. */
export function useImobSom(G: ImobState, eu: string | undefined, fim: boolean) {
  const foto = { rolagens: G.rolagens, seq: G.seq, etapa: G.etapa, vez: G.vez, carta: G.carta?.n, lugares: Object.keys(G.posse).length, obras: Object.values(G.posse).reduce((s, o) => s + o.obras, 0), fim, din: eu ? G.jog[eu].din : 0 };
  const ant = useRef<typeof foto | null>(null);
  useEffect(() => { precarregarSons(); }, []);
  useEffect(() => {
    const a = ant.current;
    ant.current = foto;
    if (!a || a.seq === foto.seq) return;
    if (foto.fim && !a.fim) playSom('skVitoria');
    else if (foto.etapa === 'divida' && a.etapa !== 'divida') playSom('perder');
    else if (foto.rolagens !== a.rolagens) playSom(foto.carta && foto.carta !== a.carta ? 'virar' : 'skColocar');
    else if (foto.lugares > a.lugares) playSom('trAceita');
    else if (foto.obras > a.obras) playSom('bloqueio');
    if (foto.din > a.din) playSom('moeda');
  }, [G.seq, fim]); // eslint-disable-line react-hooks/exhaustive-deps
}
