import { useEffect, useRef } from 'react';
import { prefs } from '../prefs';

const CORES_FESTA = ['#d8432a', '#f2b632', '#1f8a55', '#1f6fd6', '#d6458f', '#8a3fc0'];

/** Solta o enfeite escolhido. `onde`: a janela aberta (para aparecer por cima dela) ou a página. */
export function festejar(onde: HTMLElement = document.body) {
  const { festa, calma } = prefs();
  if (!festa || calma || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const caixa = document.createElement('div');
  caixa.className = 'fx-festa';
  caixa.dataset.tipo = festa;
  caixa.setAttribute('aria-hidden', 'true');
  const n = festa === 'baloes' ? 18 : 60;
  for (let k = 0; k < n; k++) {
    const i = document.createElement('i');
    i.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * 0.9}s;--c:${CORES_FESTA[k % CORES_FESTA.length]};--dx:${(Math.random() - 0.5) * 160}px;--giro:${(Math.random() - 0.5) * 900}deg`;
    caixa.append(i);
  }
  onde.append(caixa);
  setTimeout(() => caixa.remove(), 3800);
}

/** Festeja quando a partida termina diante da pessoa (não ao abrir uma partida já encerrada). */
export function Comemoracao({ acabou, empate }: { acabou: boolean; empate: boolean }) {
  const antes = useRef(acabou);
  useEffect(() => {
    if (acabou && !antes.current && !empate) festejar();
    antes.current = acabou;
  }, [acabou, empate]);
  return null;
}
