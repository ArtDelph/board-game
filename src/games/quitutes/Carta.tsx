import type { ReactNode } from 'react';
import { BARALHO, NOMES, type Tipo } from '../../../games/quitutes/cartas';

export const PAPEL: Record<Tipo, string> = { pipoca: '#ffe08a', canjica: '#bfd6f2', canela: '#f6d0a0', quentao: '#f4b8a8', milho: '#c9e2c0', moleque: '#e0cbea' };

const ARTE: Record<Tipo, ReactNode> = {
  pipoca: <><path d="M16 30h32l-5 34H21z" fill="#fffdf7" /><path d="M24 30l3 34M32 30v34M40 30l-3 34" stroke="#d8432a" strokeWidth="5" /><path d="M14 30q-6-10 6-12 0-12 12-9 10-7 14 6 12 2 4 15z" fill="#fff3c4" /></>,
  canjica: <><path d="M8 30h48q-2 28-24 28T8 30z" fill="#d8432a" /><ellipse cx="32" cy="30" rx="24" ry="9" fill="#fffdf7" /><path d="M22 29h1M31 33h1M40 28h1M26 12q-5 4 0 9M38 9q-5 5 0 11" /></>,
  canela: <><g transform="rotate(-30 32 34)"><rect x="8" y="24" width="48" height="10" rx="4" fill="#a9673a" /><rect x="8" y="36" width="48" height="10" rx="4" fill="#8a5a3b" /><path d="M28 22v26M36 22v26" stroke="#d8432a" /></g></>,
  quentao: <><path d="M14 24h30v28q0 10-10 10h-10q-10 0-10-10z" fill="#d8432a" /><path d="M44 30q16 0 10 14-4 8-10 6M22 6q-6 6 0 12M34 6q-6 6 0 12" fill="none" /><path d="M14 32h30" stroke="#f2b632" /></>,
  milho: <><ellipse cx="32" cy="30" rx="14" ry="26" fill="#f2b632" /><path d="M24 12l16 8M20 22l24 12M20 34l22 10M40 12l-16 8M44 22l-24 12" /><path d="M12 30q2 28 20 34Q14 62 12 30zM52 30q-2 28-20 34 18-2 20-34z" fill="#8fbe6a" /></>,
  moleque: <><path d="M10 26l34-14 12 26-34 16z" fill="#a9673a" /><g fill="#f6d0a0"><ellipse cx="24" cy="30" rx="6" ry="4" /><ellipse cx="40" cy="24" rx="5" ry="4" /><ellipse cx="31" cy="42" rx="6" ry="4" /><ellipse cx="45" cy="36" rx="4" ry="5" /></g></>,
};

export const Desenho = ({ tipo }: { tipo: Tipo }) => <svg viewBox="0 0 64 68" stroke="#1b2250" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ARTE[tipo]}</svg>;

export function Carta({ id, marcada, onClick }: { id: number; marcada?: boolean; onClick?: () => void }) {
  const tipo = BARALHO[id], nome = NOMES[tipo];
  const corpo = <><Desenho tipo={tipo} /><span>{nome}</span></>;
  return onClick
    ? <button type="button" className="qu-carta" style={{ background: PAPEL[tipo] }} data-marcada={marcada || undefined} aria-pressed={marcada} aria-label={nome} title={nome} onClick={onClick}>{corpo}</button>
    : <span className="qu-carta" style={{ background: PAPEL[tipo] }} role="img" aria-label={nome} title={nome}>{corpo}</span>;
}
