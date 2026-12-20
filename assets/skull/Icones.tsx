import type { ReactNode } from 'react';

export type IconeSkull = 'regras' | 'apostar' | 'passar' | 'revelar' | 'continuar' | 'mais' | 'menos' | 'alvo' | 'colocar' | 'perder' | 'voltar';

// Icones de traco (24x24, currentColor) para botoes e selos da mesa do Skull.
const P: Record<IconeSkull, ReactNode> = {
  regras: <><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5Z" /><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5Z" /><path d="M6.5 8h2.5M6.5 11h2.5M15 8h2.5M15 11h2.5" /></>,
  apostar: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></>,
  alvo: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /><circle cx="12" cy="12" r=".8" fill="currentColor" /></>,
  passar: <><path d="M5 12h12" /><path d="M13 7l5 5-5 5" /><path d="M4 5v14" /></>,
  revelar: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>,
  continuar: <><path d="M5 12h13" /><path d="M13 6l6 6-6 6" /></>,
  voltar: <><path d="M19 12H6" /><path d="M11 6l-6 6 6 6" /></>,
  mais: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  colocar: <><ellipse cx="12" cy="16" rx="8" ry="3" /><path d="M12 3v8M8.5 7.5 12 11l3.5-3.5" /></>,
  perder: <><circle cx="12" cy="12" r="8" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" /></>,
};

export function Icone({ id, className = 'sk-ico' }: { id: IconeSkull; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[id]}
    </svg>
  );
}
