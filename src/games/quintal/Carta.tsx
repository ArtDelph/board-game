import type { ReactNode } from 'react';
import { BARALHO, NOMES, type Cor, type Tipo } from '../../../games/quintal/cartas';

export const PAPEL: Record<Cor, string> = { vermelho: '#f4b8a8', azul: '#bfd6f2', verde: '#c9e2c0', amarelo: '#ffe08a', roxo: '#e0cbea' };

const pote = (dentro: ReactNode) => <><path d="M16 20h32v6q6 4 6 12v14q0 6-6 6H16q-6 0-6-6V38q0-8 6-12z" fill="#fffdf7" /><path d="M14 14h36v7H14z" fill="#f2b632" /><g transform="translate(17 27) scale(.47)">{dentro}</g></>;
const ARTE: Record<string, ReactNode> = {
  minhoca: <><path d="M10 48q2-18 14-14t12 6q10 4 12-16" fill="none" stroke="#1b2250" strokeWidth="13" /><path d="M10 48q2-18 14-14t12 6q10 4 12-16" fill="none" stroke="#e8879a" strokeWidth="7" /><circle cx="48" cy="22" r="1.5" fill="#1b2250" /></>,
  passaro: <><path d="M10 36q4-20 24-20 14 0 14 14 0 20-22 20-14 0-16-14z" fill="#d8432a" /><path d="M48 24l12 5-12 5z" fill="#f2b632" /><path d="M20 34q12-6 20 6-14 8-20-6zM26 50v9M36 49v10" fill="#fffdf7" /><circle cx="39" cy="26" r="2.5" fill="#1b2250" /></>,
  regador: <><path d="M16 28h28v28H16z" fill="#6fa3d8" /><path d="M44 44l14-22 5 4-19 30M16 34q-14 2 0 18M22 28q8-18 18 0" fill="none" /><path d="M55 18l12 10" /></>,
  gato: <><path d="M12 14l12 10h16l12-10v26q0 18-20 18T12 40z" fill="#f2b632" /><path d="M23 36v3M41 36v3M29 46l3 3 3-3M6 44l14 2M6 54l14-4M58 44l-14 2M58 54l-14-4" fill="none" /></>,
  gude: <><circle cx="32" cy="34" r="22" fill="#6fa3d8" /><path d="M14 40q14-22 36-8-14 2-18 12t-18-4z" fill="#f2b632" /><circle cx="24" cy="24" r="4" fill="#fffdf7" stroke="none" /></>,
  pena: <><path d="M14 56q0-34 38-48 6 30-24 40z" fill="#8fbe6a" /><path d="M8 62q14-22 36-42M24 40h12M30 32h10" fill="none" /></>,
  vagalume: <><circle cx="32" cy="46" r="16" fill="#f2b632" /><ellipse cx="18" cy="26" rx="13" ry="8" fill="#fffdf7" transform="rotate(30 18 26)" /><ellipse cx="46" cy="26" rx="13" ry="8" fill="#fffdf7" transform="rotate(-30 46 26)" /><circle cx="32" cy="24" r="8" fill="#1b2250" /><path d="M28 18l-6-10M36 18l6-10M8 52l-4 2M56 52l4 2M32 64v2" /></>,
};
const desenho = (t: Tipo) => (t.startsWith('pote-') ? pote(ARTE[t.slice(5)]) : ARTE[t]);

export function Desenho({ tipo }: { tipo: Tipo }) {
  return <svg viewBox="0 0 64 68" stroke="#1b2250" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{desenho(tipo)}</svg>;
}

export function Carta({ id, marcada, par, onClick, rotulo }: { id: number; marcada?: boolean; par?: boolean; onClick?: () => void; rotulo?: string }) {
  const { tipo, cor } = BARALHO[id];
  const nome = `${NOMES[tipo]}, ${cor}`;
  const corpo = <><Desenho tipo={tipo} /><span>{NOMES[tipo]}</span><small>{cor}</small></>;
  return onClick
    ? <button type="button" className="qt-carta" style={{ background: PAPEL[cor] }} data-marcada={marcada || undefined} data-par={par || undefined} aria-pressed={marcada} aria-label={rotulo ? `${rotulo}: ${nome}` : nome} title={nome} onClick={onClick}>{corpo}</button>
    : <span className="qt-carta" style={{ background: PAPEL[cor] }} role="img" aria-label={nome} title={nome}>{corpo}</span>;
}
