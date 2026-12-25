import type { ReactNode } from 'react';
import { CASAS } from '../../../games/imobiliaria/casas';

const A = '#1b2250', P = '#fffaf0', V = '#d8432a', O = '#f2b632', G = '#4f8f72', M = '#4a9cc9', T = '#b8734a', C = '#f3dfb4', R = '#f4b8a8';

const TREM = <><path d="M9 14h14v18H9zM23 20h14l3 12H23z" fill={V} /><path d="M12 18h8v6h-8z" fill={P} /><path d="M31 20v-7h5v7" fill={O} /><circle cx="15" cy="35" r="4" fill={P} /><circle cx="26" cy="35" r="4" fill={P} /><circle cx="36" cy="35" r="4" fill={P} /></>;
const GRADE = <path d="M10 10h28v28H10zM17 10v28M24 10v28M31 10v28" fill={P} />;

/** Um desenho por casa (48x48, contorno azul herdado do <svg>). */
const LUGARES: Record<number, ReactNode> = {
  0: <path d="M40 18H22V9L6 24l16 15v-9h18z" fill={V} />,
  1: <><path d="M10 24h28v16H10z" fill={M} /><path d="M6 40V20l4-10 4 10v20zM34 40V20l4-10 4 10v20z" fill={P} /><path d="M20 40v-9h8v9z" fill={O} /></>,
  3: <><path d="M8 24h32v16H8z" fill={R} /><path d="M14 24c0-18 20-18 20 0z" fill={G} /><path d="M24 11V6M14 40V29M20 40V29M28 40V29M34 40V29" /><path d="M14 24l5-9M24 24V11M34 24l-5-9" stroke={O} /></>,
  5: TREM,
  6: <><circle cx="34" cy="13" r="6" fill={O} /><path d="M4 40c8-18 14-20 22-8 5-7 10-8 18 8z" fill={C} /><path d="M26 32c-3 3-4 5-4 8" /></>,
  8: <><circle cx="24" cy="29" r="6" fill={O} stroke="none" /><path d="M7 38c0-20 6-28 18-28 11 0 16 10 16 28h-9c0-10-3-15-8-15s-7 5-7 15z" fill={T} /><path d="M4 40h40" stroke={M} /></>,
  9: <><path d="M4 40V26c8-8 14-8 20-2 6-8 12-8 20-1v17z" fill={P} /><path d="M9 34c4-4 11-4 14 0-3 4-11 4-14 0zM28 32c3-3 9-3 12 0-3 3-9 3-12 0z" fill={M} /></>,
  11: <><path d="M6 25a18 18 0 0136 0z" fill={O} /><path d="M6 25a18 18 0 019-16l3 16zM24 7c5 4 6 10 6 18H18c0-8 1-14 6-18z" fill={V} /><path d="M33 9a18 18 0 019 16H30c0-6 0-12 3-16z" fill={G} /><path d="M24 25v14c0 4 6 4 6 0" fill="none" /></>,
  12: <><path d="M5 22h38l-4 18H9z" fill="#c9cede" /><path d="M13 22v18M21 22v18M29 22v18" /><path d="M27 5l-9 14h6l-3 11 11-15h-7z" fill={O} /></>,
  13: <><path d="M5 40V20l6-6 6 6v20z" fill={O} /><path d="M17 40V16l7-6 7 6v24z" fill={M} /><path d="M31 40V20l6-6 6 6v20z" fill={R} /><path d="M11 40v-7M24 40v-8M37 40v-7M21 23h6M9 25h4M35 25h4" /></>,
  14: <><path d="M9 36c1-14 3-22 8-22 4 0 5 7 7 13 2-8 4-15 9-15 5 0 6 13 7 24z" fill={G} /><path d="M4 36c4-3 7 3 10 0s7 3 10 0 7 3 10 0 7 3 10 0v6H4z" fill={M} /></>,
  15: <><path d="M12 8h9v34h-9z" fill={P} /><path d="M21 12h20v6H21z" fill={O} /><path d="M35 18h7v24h-7z" fill={T} /><path d="M16.5 13v24" stroke={V} /></>,
  16: <><path d="M12 22c6-6 18-6 24 3-5 7-17 8-24-3z" fill={P} /><path d="M14 23c-3-4-3-8 0-12" stroke={V} strokeWidth="5" /><circle cx="14" cy="10" r="4" fill={A} /><path d="M11 11L4 17M22 30v11M27 30v11M6 41h36" /></>,
  18: <><path d="M8 25c6-11 20-12 27-1l7-6v14l-7-6c-7 11-21 10-27-1z" fill={O} /><path d="M20 17c3 5 3 11 0 16" /><circle cx="14" cy="23" r="1.5" fill={A} /><path d="M8 10h.1M14 7h.1M8 41c5-3 8 3 13 0s8 3 13 0" stroke={M} /></>,
  19: <><path d="M5 40V12h13l3 6h7l3-6h12v28z" fill={T} /><path d="M20 17h9l2 23H18z" fill={M} /><path d="M23 21v14M27 21v14" stroke={P} /><path d="M5 12h13M31 12h12" stroke={G} strokeWidth="4" /></>,
  20: <><path d="M6 24C8 8 34 4 42 18z" fill={V} /><path d="M17 20.5c0-6 2-10 6-13 4 2 7 5 8 10z" fill={P} /><path d="M24 19l4 21" /><path d="M5 41h38" stroke={O} strokeWidth="4" /></>,
  21: <><path d="M16 40V18l8-7 8 7v22z" fill={P} /><path d="M8 40V18h8v22zM32 40V18h8v22z" fill={O} /><path d="M8 18l4-8 4 8zM32 18l4-8 4 8z" fill={V} /><path d="M24 11V5M21.5 7h5M21 40v-9h6v9" /></>,
  23: <><path d="M4 36c0-12 8-12 8-2 0-24 20-24 20 0 0-10 6-10 6 0 0-7 6-7 6 2z" fill={M} /><path d="M17 34c0-14 10-14 10 0" fill={P} /><path d="M4 37h40" /></>,
  24: <><path d="M15 41c1-10 1-16-1-24" /><path d="M14 17C8 11 5 14 4 20c4-4 7-4 10-3zM14 17c0-8 4-10 9-8-4 2-7 4-9 8zM14 17c7-3 11 0 12 6-4-4-8-5-12-6z" fill={G} /><circle cx="33" cy="32" r="8" fill={V} /><path d="M5 41h38" /></>,
  25: <><circle cx="38" cy="7" r="4" fill={P} /><circle cx="30" cy="8" r="3" fill={P} /><g transform="translate(0 3)">{TREM}</g></>,
  26: <><path d="M19 38l2-24h7l2 24z" fill={P} /><path d="M20 27h9M20.5 21h8" stroke={V} strokeWidth="4" /><path d="M20 14V9l4.5-4L29 9v5z" fill={O} /><path d="M7 41c2-6 32-6 34 0z" fill={G} /></>,
  27: <><path d="M10 22h28v18H10z" fill={C} /><path d="M4 25L24 7l20 18z" fill={T} /><path d="M21 40V30h6v10M14 27h5v5h-5zM29 27h5v5h-5z" fill={P} /></>,
  28: <><path d="M24 5c8 10 12 15 12 22a12 12 0 01-24 0c0-7 4-12 12-22z" fill={M} /><path d="M17 27c0 4 2 7 6 7" stroke={P} fill="none" /></>,
  29: <><path d="M6 22a18 17 0 0136 0" stroke={O} strokeWidth="3" fill="none" /><path d="M5 20h11v20H5zM18 24h12v16H18zM32 20h11v20H32z" fill={M} /><path d="M9 24v12M22 28v9M26 28v9M37 24v12" stroke={P} /><path d="M4 20h13M17 24h14M31 20h13" stroke={G} strokeWidth="4" /></>,
  30: <>{GRADE}<path d="M6 24h20M19 16l9 8-9 8" stroke={V} strokeWidth="4" fill="none" /></>,
  31: <><path d="M23 6v26H8z" fill={P} /><path d="M27 11v21h13z" fill={V} /><path d="M7 34h34l-5 7H12z" fill={T} /></>,
  32: <><circle cx="15" cy="17" r="9" fill={G} /><circle cx="33" cy="20" r="8" fill="#8dbb7a" /><path d="M15 20v14M33 22v12" /><path d="M5 37c4-5 34-5 38 0-4 6-34 6-38 0z" fill={M} /></>,
  34: <><path d="M11 18h26v12H11z" fill="#c9d8e6" /><path d="M17 18v12M24 18v12M31 18v12" /><path d="M8 41V12h32v29" stroke={V} strokeWidth="5" fill="none" /><path d="M4 42h40" /></>,
  35: <><path d="M4 9l40 6" /><path d="M24 12v8" /><path d="M11 20h26c2 9 0 14-4 14H15c-4 0-6-5-4-14z" fill={O} /><path d="M15 24h7v5h-7zM26 24h7v5h-7z" fill={P} /><path d="M4 42c6-8 12-3 16 0" fill={G} /></>,
  37: <><path d="M5 8h38v32H5z" fill={P} /><path d="M5 18c6-8 13-8 19 0s13 8 19 0v7c-6 8-13 8-19 0s-13-8-19 0zM5 33c6-8 13-8 19 0 5 6 12 8 19 1v6H5z" fill={A} stroke="none" /></>,
  39: <><path d="M4 42c6-12 34-12 40 0z" fill={G} /><path d="M20 34l1.5-14L6 18v-4l16-1h4l16 1v4l-15.5 2L28 34z" fill={P} /><circle cx="24" cy="9" r="4" fill={P} /></>,
};

const TIPOS: Record<string, ReactNode> = {
  visita: GRADE,
  sorte: <><path d="M24 24c-14 4-15-12-6-11 0-10 14-10 12 0 10-1 9 15-6 11z" fill={G} /><path d="M24 24c-10-1-12 11-4 11 6 0 5-6 4-11zM24 24c10-1 12 11 4 11" fill={G} /><path d="M24 26c0 7 2 12 7 16" fill="none" /></>,
  taxa: <><circle cx="24" cy="24" r="18" fill={T} /><circle cx="24" cy="25" r="11" fill={O} /><path d="M21 28h6l-3 3zM24 31v2" fill={A} /><path d="M20 23h.1M28 23h.1" strokeWidth="4" /></>,
};

export function Desenho({ casa }: { casa: number }) {
  return (
    <svg viewBox="0 0 48 48" className="im-des" aria-hidden="true" fill="none" stroke={A} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {LUGARES[casa] ?? TIPOS[CASAS[casa].tipo]}
    </svg>
  );
}

/** Cor e desenho do peao de cada assento. */
export const PEOES: { cor: string; nome: string; d: ReactNode }[] = [
  { cor: '#d8432a', nome: 'Fusca', d: <><path d="M4 15c0-3 2-4 4-4 1-4 8-4 9 0 2 0 3 1 3 4z" /><circle cx="8" cy="16" r="2" fill={A} /><circle cx="16" cy="16" r="2" fill={A} /></> },
  { cor: '#2f8f83', nome: 'Jangada', d: <path d="M11 4v11H5zM4 16h16l-3 4H7z" /> },
  { cor: '#7a4fa3', nome: 'Pipa', d: <path d="M12 3l6 7-6 7-6-7zM12 17c-3 2 3 3 0 5" /> },
  { cor: '#e08a1e', nome: 'Bola', d: <><circle cx="12" cy="12" r="8" /><path d="M12 8l4 3-1.5 4h-5L8 11z" fill={A} /></> },
  { cor: '#2d6fb5', nome: 'Chapéu', d: <path d="M3 16c1-9 5-11 9-11s8 2 9 11c-5-3-13-3-18 0z" /> },
  { cor: '#5c7a2c', nome: 'Coco', d: <><circle cx="12" cy="14" r="7" /><path d="M13 9l4-6" /></> },
];
export const Peao = ({ p }: { p: string }) => {
  const x = PEOES[Number(p) % PEOES.length];
  return <svg viewBox="0 0 24 24" className="im-peao" style={{ background: x.cor }} aria-hidden="true" fill={P} stroke={A} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">{x.d}</svg>;
};

const PONTOS: Record<number, [number, number][]> = {
  1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[6, 6], [12, 12], [18, 18]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]],
  5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6], [17, 6], [7, 12], [17, 12], [7, 18], [17, 18]],
};
export const Dado = ({ n }: { n: number }) => (
  <svg viewBox="0 0 24 24" className="im-dado" role="img" aria-label={`Dado: ${n}`}>
    <rect x="1" y="1" width="22" height="22" rx="5" fill={P} stroke={A} strokeWidth="2" />
    {PONTOS[n].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.3" fill={n === 1 ? V : A} />)}
  </svg>
);
