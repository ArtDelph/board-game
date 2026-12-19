import type { ReactElement } from 'react';

// Icones de linha 24x24 (currentColor) para acoes e respostas. Sem texto: o rotulo vem do tema.
export type IconeId =
  | 'renda' | 'ajudaExterna' | 'golpe' | 'taxar' | 'assassinar' | 'extorquir' | 'trocar' | 'trocarInq' | 'examinar'
  | 'conversao' | 'corrupcao' | 'subverter' | 'desordem' | 'cooperacao' | 'redistribuicao' | 'dividendos'
  | 'contestar' | 'bloquear' | 'passar' | 'confirmar' | 'alvo';

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const CAMINHOS: Record<IconeId, ReactElement> = {
  conversao: (
    <g {...S}><path d="M12 3v18M7 8h10" /><circle cx="12" cy="12" r="9" /></g>
  ),
  corrupcao: (
    <g {...S}><circle cx="12" cy="12" r="4" /><path d="M4 20c2-3 5-4 8-4s6 1 8 4M12 3v3" /></g>
  ),
  subverter: (
    <g {...S}><path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5" /></g>
  ),
  desordem: (
    <g {...S}><circle cx="12" cy="12" r="9" /><path d="M8.5 10h.01M15.5 10h.01M7.5 14c1.2 2.6 7.8 2.6 9 0" /></g>
  ),
  cooperacao: (
    <g {...S}><circle cx="8" cy="9" r="4" /><path d="M14 14h6M17 11v6M4 20h9" /></g>
  ),
  redistribuicao: (
    <g {...S}><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" /></g>
  ),
  dividendos: (
    <g {...S}><circle cx="12" cy="12" r="4" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></g>
  ),
  renda: (
    <g {...S}>
      <circle cx="10" cy="14" r="7" fill="currentColor" fillOpacity=".18" />
      <circle cx="10" cy="14" r="4.2" />
      <path d="M10 12v4M8.6 13.3h2.2a.9.9 0 0 1 0 1.8H9.2" />
      <path d="M19 3v6M16 6h6" />
    </g>
  ),

  ajudaExterna: (
    <g {...S}>
      <circle cx="7.5" cy="8" r="4.5" fill="currentColor" fillOpacity=".18" />
      <circle cx="16.5" cy="8" r="4.5" fill="currentColor" fillOpacity=".18" />
      <path d="M7.5 6.3v3.4M16.5 6.3v3.4" />
      <path d="M3 16h4.5l3 2.5h4a1.6 1.6 0 0 0 0-3.2H11M14.5 18.5l4.5-1.8 2-.2M3 14v7" />
    </g>
  ),

  golpe: (
    <g {...S}>
      <path d="M12 3l2.2 5.3 5.8.6-4.4 3.8 1.3 5.6L12 15.3 7.1 18.3l1.3-5.6L4 8.9l5.8-.6z" />
    </g>
  ),
  taxar: (
    <g {...S}>
      <path d="M4 18l-1-10 5 4 4-7 4 7 5-4-1 10z" />
      <path d="M5 21h14" />
    </g>
  ),
  assassinar: (
    <g {...S}>
      <path d="M12 2.5l3 5.5v6.5h-6V8z" fill="currentColor" fillOpacity=".18" />
      <path d="M12 2.5v12M7 14.5h10M12 14.5v4.5M10 21h4" />
      <path d="M19.5 3.5c1.2 1.6 2 2.7 2 3.7a2 2 0 0 1-4 0c0-1 .8-2.100 2-3.700z" fill="currentColor" />
    </g>
  ),

  extorquir: (
    <g {...S}>
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v13M8 11h8M5 14a7 7 0 0 0 14 0M3.5 14.5L5 13l1.5 1.5M17.5 14.5L19 13l1.5 1.5" />
    </g>
  ),
  trocar: (
    <g {...S}>
      <path d="M4 8h13l-3-3M20 16H7l3 3" />
    </g>
  ),
  trocarInq: (
    <g {...S}>
      <path d="M4 8h13l-3-3M20 16H7l3 3" />
    </g>
  ),
  examinar: (
    <g {...S}>
      <circle cx="10" cy="10" r="6" />
      <path d="M15 15l5 5M8 8.5a3 3 0 0 1 3-1.5" />
    </g>
  ),
  contestar: (
    <g {...S}>
      <path d="M12 4v10M12 18v2" strokeWidth="2.6" />
    </g>
  ),
  bloquear: (
    <g {...S}>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </g>
  ),
  passar: (
    <g {...S}>
      <path d="M5 12h12M13 7l5 5-5 5" />
    </g>
  ),
  confirmar: (
    <g {...S}>
      <path d="M5 12.5l4.5 4.5L19 7" strokeWidth="2.4" />
    </g>
  ),
  alvo: (
    <g {...S}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </g>
  ),
};

export function Icone({ id, tamanho = 22 }: { id: IconeId; tamanho?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden="true" focusable="false">
      {CAMINHOS[id]}
    </svg>
  );
}
