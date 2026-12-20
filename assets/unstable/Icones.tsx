import type { ReactNode } from 'react';
import type { Tipo } from '../../games/unstable/cartas';

export type IconeUnstable =
  | Tipo
  | 'comprar' | 'terminar' | 'passar' | 'nitrido' | 'pular' | 'voltar' | 'ok' | 'estrela' | 'jogar' | 'mao' | 'coroa';

// Icones de traco (24x24, currentColor) para tipos de carta, botoes e selos da mesa.
const P: Record<IconeUnstable, ReactNode> = {
  // tipos
  bebe: <><circle cx="12" cy="13" r="6" /><path d="M12 7l1.5-4" /><circle cx="10" cy="12.5" r=".8" fill="currentColor" /><circle cx="14" cy="12.5" r=".8" fill="currentColor" /><path d="M10.5 15.5c.8.6 2.2.6 3 0" /></>,
  basico: <><path d="M6 20v-6c0-4 3-7 7-7l3-3 1 4c2 1 3 3 2 5l-2 .5-1.5-1-2 1V20" /><path d="M16 4l3-3" /></>,
  magico: <><path d="M6 20v-6c0-4 3-7 7-7l3-3 1 4c2 1 3 3 2 5l-2 .5-1.5-1-2 1V20" /><path d="M4 5l.8 1.7L6.5 7.5l-1.7.8L4 10l-.8-1.7L1.5 7.5l1.7-.8Z" /></>,
  magia: <><path d="M5 19L15 9" /><path d="M15 9l2-2" /><path d="M18 2l.9 2.1L21 5l-2.1.9L18 8l-.9-2.1L15 5l2.1-.9Z" /><path d="M8 4l.5 1.2L9.7 5.7l-1.2.5L8 7.4l-.5-1.2-1.2-.5 1.2-.5Z" /></>,
  upgrade: <><path d="M12 20V5" /><path d="M6 11l6-6 6 6" /><path d="M7 20h10" /></>,
  downgrade: <><path d="M12 4v15" /><path d="M6 13l6 6 6-6" /><path d="M7 4h10" /></>,
  instant: <><path d="M13 2L5 13h6l-1 9 8-11h-6Z" /></>,
  // acoes
  comprar: <><rect x="5" y="3" width="11" height="15" rx="2" /><path d="M19 10v8M15 14h8" /></>,
  terminar: <><path d="M5 12h12" /><path d="M13 7l5 5-5 5" /><path d="M20 5v14" /></>,
  passar: <><path d="M5 12h12" /><path d="M13 7l5 5-5 5" /><path d="M4 5v14" /></>,
  nitrido: <><circle cx="12" cy="12" r="8.5" /><path d="M6 6l12 12" /></>,
  pular: <><path d="M4 12h10" /><path d="M10 7l5 5-5 5" /><path d="M19 6v12" /></>,
  voltar: <><path d="M19 12H6" /><path d="M11 6l-6 6 6 6" /></>,
  ok: <path d="M5 12.5l4.5 4.5L19 7" />,
  estrela: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7Z" />,
  jogar: <><rect x="4" y="6" width="11" height="15" rx="2" /><path d="M12 3h6a2 2 0 0 1 2 2v11" /></>,
  mao: <><rect x="3" y="7" width="8" height="12" rx="1.5" transform="rotate(-12 7 13)" /><rect x="9" y="5" width="8" height="12" rx="1.5" /><rect x="14" y="6" width="8" height="12" rx="1.5" transform="rotate(12 18 12)" /></>,
  coroa: <><path d="M3 18l2-10 5 5 2-7 2 7 5-5 2 10Z" /><path d="M4 21h16" /></>,
};

export function Icone({ id, className = 'un-ico' }: { id: IconeUnstable; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[id]}
    </svg>
  );
}
