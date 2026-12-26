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

type Fim = { winner?: unknown; vencedor?: unknown; vencedores?: unknown; ganhadores?: unknown; draw?: unknown; venceu?: unknown };

/** A pessoa ganhou? Lê os formatos de fim de partida usados nos jogos; sem vencedor por jogador (cooperativo), vale o resultado da mesa. */
export function ganhou(fim: unknown, eu: string): boolean {
  const f = (fim ?? {}) as Fim;
  const lista = Array.isArray(f.vencedores) ? f.vencedores : Array.isArray(f.ganhadores) ? f.ganhadores : undefined;
  if (lista) return lista.map(String).includes(eu);
  const um = f.winner ?? f.vencedor;
  if (typeof um === 'string') return um === eu;
  return !f.draw && f.venceu !== false;
}

/** Festeja a vitória quando a partida termina diante da pessoa (não ao abrir uma partida já encerrada). */
export function Comemoracao({ fim, eu }: { fim: unknown; eu: string }) {
  const acabou = fim !== undefined;
  const antes = useRef(acabou);
  useEffect(() => {
    if (acabou && !antes.current && ganhou(fim, eu)) festejar();
    antes.current = acabou;
  }, [acabou, fim, eu]);
  return null;
}
