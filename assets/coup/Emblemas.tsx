import type { ReactElement } from 'react';
import type { CartaId } from '../../games/coup/content/cartas';

// Emblemas desenhados em caixa ~100x100 centrada em (0,0); cor via prop.
type Emblema = (p: { cor: string; fundo: string }) => ReactElement;

export const Coroa: Emblema = ({ cor, fundo }) => (
  <g fill={cor}>
    <path d="M-36 20 L-42 -24 L-20 -6 L0 -34 L20 -6 L42 -24 L36 20 Z" />
    <rect x="-38" y="24" width="76" height="9" rx="2" />
    <circle cx="-42" cy="-26" r="5" />
    <circle cx="0" cy="-37" r="5" />
    <circle cx="42" cy="-26" r="5" />
    <circle cx="0" cy="4" r="6" fill={fundo} />
  </g>
);

const Adaga: Emblema = ({ cor, fundo }) => (
  <g fill={cor}>
    <path d="M0 -44 L10 -2 L0 10 L-10 -2 Z" />
    <path d="M0 -40 L0 6" stroke={fundo} strokeWidth="2" />
    <rect x="-24" y="10" width="48" height="7" rx="3" />
    <rect x="-4.5" y="17" width="9" height="20" rx="2" />
    <circle cx="0" cy="42" r="6" />
  </g>
);

const Ancora: Emblema = ({ cor }) => (
  <g fill="none" stroke={cor} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="0" cy="-34" r="8" />
    <path d="M0 -26 V36" />
    <path d="M-17 -14 H17" />
    <path d="M-34 10 Q-34 38 0 38 Q34 38 34 10" />
    <path d="M-42 16 L-34 8 L-26 16 M26 16 L34 8 L42 16" strokeWidth="5" />
  </g>
);

const Pergaminho: Emblema = ({ cor, fundo }) => (
  <g>
    <rect x="-28" y="-38" width="56" height="64" rx="4" fill={cor} />
    <g stroke={fundo} strokeWidth="3" strokeLinecap="round">
      <path d="M-18 -26 H18 M-18 -16 H18 M-18 -6 H8" />
    </g>
    <circle cx="10" cy="14" r="12" fill="#c0392b" stroke={fundo} strokeWidth="2" />
    <path d="M10 8 V20 M4 14 H16" stroke={cor} strokeWidth="3" />
    <path d="M-12 26 L-6 44 L0 30 L6 44 L12 26" fill="#c0392b" />
  </g>
);

const Lupa: Emblema = ({ cor, fundo }) => (
  <g>
    <circle cx="-6" cy="-8" r="26" fill="none" stroke={cor} strokeWidth="8" />
    <path d="M13 11 L38 36" stroke={cor} strokeWidth="10" strokeLinecap="round" />
    <path d="M-20 -14 Q-14 -24 -4 -22" stroke={fundo} strokeWidth="4" fill="none" strokeLinecap="round" />
  </g>
);

const Rosa: Emblema = ({ cor, fundo }) => (
  <g>
    <path d="M0 8 Q-4 30 0 46" stroke={cor} strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M0 30 Q-22 20 -26 34 Q-8 40 0 30 Z" fill={cor} />
    <g fill={cor}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="0" cy="-16" rx="11" ry="19" transform={`translate(0 0) rotate(${a} 0 0)`} />
      ))}
    </g>
    <circle r="12" fill={fundo} />
    <circle r="5" fill={cor} />
  </g>
);

export const EMBLEMAS: Record<CartaId, Emblema> = {
  duque: Coroa,
  assassino: Adaga,
  capitao: Ancora,
  embaixador: Pergaminho,
  condessa: Rosa,
  inquisidor: Lupa,
  bufao: Rosa,
  burocrata: Pergaminho,
  burgues: Coroa,
  benfeitor: Ancora,
};
