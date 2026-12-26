import type { Carta as Valor } from '../../../games/ziquizira/game';

export const NOMES = { B: 'Benzedura', F: 'Figa', C: 'Chá' } as const;
export const nomeCarta = (v: Valor | null) => (v === null ? 'carta virada' : typeof v === 'number' ? String(v) : NOMES[v]);

const DESENHOS = {
  // ramo de arruda
  B: <path d="M20 34V8M20 16q-10 0-11-9 11 0 11 9zM20 23q10 0 11-9-11 0-11 9zM20 30q-10 0-11-9 11 0 11 9z" fill="#8fbe6a" />,
  // figa: punho com o polegar entre os dedos
  F: <path d="M13 36v-7q-5-4-5-12 0-5 4-5t4 5V9q0-5 4-5t4 5v8q2-6 6-5t2 8q0 8-6 12v4z" fill="#f2b632" />,
  // xícara de chá
  C: <><path d="M7 17h22v7q0 10-11 10T7 24zM29 20q7-1 6 4t-8 4" fill="#bfd6f2" /><path d="M13 12q-3-4 0-8M21 12q-3-4 0-8" fill="none" /></>,
};

/** Frente de uma carta; `v` null = verso. */
export function Carta({ v }: { v: Valor | null }) {
  if (v === null) return (
    <span className="zq-carta zq-verso" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none" stroke="#f2b632" strokeWidth="2.5" strokeLinecap="round"><circle cx="20" cy="20" r="8" /><path d="M20 4v6M20 30v6M4 20h6M30 20h6M9 9l4 4M27 27l4 4M31 9l-4 4M13 27l-4 4" /></svg>
    </span>
  );
  const esp = typeof v !== 'number';
  return (
    <span className="zq-carta" data-faixa={esp ? 'e' : v <= 3 ? 'b' : v <= 7 ? 'm' : 'a'} aria-hidden="true">
      {esp ? <svg viewBox="0 0 40 40" stroke="#1b2250" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{DESENHOS[v]}</svg> : <b>{v}</b>}
      <small>{esp ? NOMES[v] : '•'.repeat(v > 7 ? 3 : v > 3 ? 2 : 1)}</small>
    </span>
  );
}
