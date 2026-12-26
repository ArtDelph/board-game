import type { ReactNode } from 'react';
import { naipe, nomeCarta, valor } from '../../../games/igarape/cartas';

const ARTE: ReactNode[] = [
  <><path d="M6 22q10-10 20 0t20 0 14 0M6 38q10-10 20 0t20 0 14 0" fill="none" /><path d="M20 50q12-10 24 0-12 10-24 0zM44 50l10-7v14z" fill="#f2b632" /></>,
  <><path d="M32 6Q60 26 32 58 4 26 32 6z" fill="#8fbe6a" /><path d="M32 16v46M32 30l11-8M32 42l-11-8" fill="none" /></>,
  <><circle cx="42" cy="20" r="11" fill="#f2b632" /><path d="M6 46q12-18 24-2 12-18 28-6-14-2-26 16Q22 40 6 46z" fill="#d8432a" /></>,
  <><ellipse cx="19" cy="26" rx="13" ry="8" fill="#fffdf7" transform="rotate(30 19 26)" /><ellipse cx="45" cy="26" rx="13" ry="8" fill="#fffdf7" transform="rotate(-30 45 26)" /><circle cx="32" cy="42" r="15" fill="#f2b632" /><circle cx="32" cy="23" r="7" fill="#1b2250" /><path d="M29 17l-6-9M35 17l6-9M10 48l-5 3M54 48l5 3M32 60v4" fill="none" /></>,
];

export const Simbolo = ({ n }: { n: number }) => <svg viewBox="0 0 64 64" stroke="#1b2250" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ARTE[n]}</svg>;

export function Carta({ c, onClick, disabled }: { c: number; onClick?: () => void; disabled?: boolean }) {
  const corpo = <><b>{valor(c)}</b><Simbolo n={naipe(c)} /></>;
  return onClick
    ? <button type="button" className="ig-carta" data-naipe={naipe(c)} aria-label={nomeCarta(c)} title={nomeCarta(c)} disabled={disabled} onClick={onClick}>{corpo}</button>
    : <span className="ig-carta" data-naipe={naipe(c)} role="img" aria-label={nomeCarta(c)} title={nomeCarta(c)}>{corpo}</span>;
}
