import type { ReactNode } from 'react';
import type { Face } from '../../../games/encantados/game';

export const NOMES_FACE: Record<Face, string> = { garra: 'garra', erva: 'erva', axe: 'axé', tambor: 'tambor' };

const FACE: Record<Face, ReactNode> = {
  garra: <path d="M16 50q4-24 18-38-3 22-18 38zM29 54q6-22 20-34-4 22-20 34zM43 55q4-13 13-20-1 14-13 20z" fill="#d8432a" />,
  erva: <><path d="M32 56V30" fill="none" /><path d="M32 40Q10 40 12 16q22 0 20 24zM32 32Q32 8 54 10q2 22-22 22z" fill="#8fbe6a" /></>,
  axe: <path d="M36 7L15 36h13l-4 21 25-32H34z" fill="#f2b632" />,
  tambor: <><path d="M16 22l5 28q11 9 22 0l5-28" fill="#e0a95c" /><ellipse cx="32" cy="22" rx="16" ry="7" fill="#fffdf7" /><path d="M18 30l9 20 5-20 5 20 9-20" fill="none" /></>,
};

export function Dado({ f }: { f?: Face }) {
  return (
    <svg viewBox="0 0 64 64" className="en-face" aria-hidden="true" stroke="#1b2250" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {f ? FACE[f] : <circle cx="32" cy="32" r="4" fill="#1b2250" />}
    </svg>
  );
}

// Saci, Curupira, Iara, Boitatá, Boto, Mula sem Cabeça.
const BICHOS: ReactNode[] = [
  <><circle cx="32" cy="38" r="17" fill="#8a5a3c" /><path d="M14 31q4-27 38-22-9 3-3 20-16-9-35 2z" fill="#d8432a" /><path d="M25 39h1M39 39h1M26 47q6 4 12 0" fill="none" /></>,
  <><path d="M12 36q-6-22 10-20 2-14 12-6 12-8 13 6 14 0 7 20z" fill="#d8432a" /><circle cx="32" cy="38" r="15" fill="#e0a95c" /><path d="M26 37h1M37 37h1M27 46h10" fill="none" /></>,
  <><path d="M14 56q-4-48 18-48t18 48z" fill="#2f7d6b" /><circle cx="32" cy="32" r="13" fill="#e0a95c" /><path d="M27 31h1M36 31h1M27 38q5 3 10 0" fill="none" /><path d="M10 54q11-8 22 0t22 0" fill="none" stroke="#4a74b4" /></>,
  <><path d="M12 54q26 6 30-10t-16-14q-10-2-6-14 6-12 24-6l8 10-12 4q-14-6-14 2 24 0 24 18-2 20-38 10z" fill="#f2b632" /><circle cx="42" cy="17" r="3" fill="#d8432a" /></>,
  <><path d="M8 46q6-30 34-26l16 12-14 2q-4 18-22 14l-12 8 2-10z" fill="#f4a8b8" /><path d="M17 24q4-16 24-14l4 10z" fill="#fffdf7" /><path d="M40 29h1" fill="none" /></>,
  <><path d="M16 58q0-22 14-28h16l6 28z" fill="#8a5a3c" /><path d="M30 30q-12-6-4-14 0 7 6 6-4-12 8-18-2 9 6 12 10 8-2 14z" fill="#d8432a" /><path d="M38 28q-6-5 1-11 7 8-1 11z" fill="#f2b632" /></>,
];

export function Criatura({ p }: { p: number }) {
  return <svg viewBox="0 0 64 64" className="en-bicho" aria-hidden="true" stroke="#1b2250" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{BICHOS[p % BICHOS.length]}</svg>;
}
