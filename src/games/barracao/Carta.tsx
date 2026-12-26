import type { ReactNode } from 'react';
import { CARTAS } from '../../../games/barracao/cartas';

const PAPEL = { moeda: '#ffe08a', nota: '#c9e2c0', vaia: '#e0cbea', acao: '#bfd6f2' };
const moeda = (x: number, y: number) => <circle cx={x} cy={y} r="5.5" fill="#f2b632" />;
const ARTE: Record<string, ReactNode> = {
  vaquinha: <>{moeda(12, 8)}<path d="M4 13h16l-3 8H7z" fill="#d8432a" /></>,
  rifa: <><path d="M3 7h18v3q-3 2 0 4v3H3v-3q3-2 0-4z" fill="#f4b8a8" /><path d="M14 8v8" /></>,
  patrocinio: <>{moeda(8, 15)}{moeda(16, 15)}{moeda(12, 8)}</>,
  ala: <><circle cx="7" cy="8" r="3" fill="#d8432a" /><circle cx="17" cy="8" r="3" fill="#d8432a" /><path d="M2 20l5-8 5 8zM12 20l5-8 5 8z" fill="#f2b632" /></>,
  carro: <><path d="M3 14h18v5H3z" fill="#d8432a" /><path d="M7 14l5-11 5 11z" fill="#f2b632" /><circle cx="7" cy="20" r="2" fill="#1b2250" /><circle cx="17" cy="20" r="2" fill="#1b2250" /></>,
  abrealas: <><path d="M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#f2b632" /></>,
  vaia: <><circle cx="12" cy="12" r="9" fill="#e0cbea" /><path d="M8 17q4-4 8 0M8 9h1M15 9h1" /></>,
  mutirao: <><path d="M5 20L15 8M19 20L9 8" /><path d="M12 3l7 4-3 4zM12 3L5 7l3 4z" fill="#d8432a" /></>,
  passista: <><circle cx="12" cy="5" r="3" fill="#f2b632" /><path d="M12 8v5l-5 8M12 13l6 6M5 9l7 2 7-5" /></>,
  costureira: <><path d="M4 20L18 6" /><circle cx="18" cy="6" r="3" fill="#fffdf7" /><path d="M18 9q3 10-6 9t-9-7" stroke="#d8432a" /></>,
  ambulante: <><path d="M4 9h16l-2 12H6z" fill="#6fa3d8" /><path d="M3 6h18v3H3zM9 6V3h6v3" fill="#fffdf7" /></>,
  concentracao: <><circle cx="12" cy="13" r="8" fill="#fffdf7" /><path d="M12 8v5l4 2M9 2h6" /></>,
  brecho: <><path d="M12 9V6a2 2 0 1 1 2-2M12 9l9 8H3z" fill="#f4b8a8" /></>,
  puxador: <><rect x="8" y="2" width="8" height="12" rx="4" fill="#d8432a" /><path d="M5 10q0 8 7 8t7-8M12 18v4" fill="none" /></>,
  mestresala: <><path d="M7 3h10v5H7z" fill="#1b2250" /><path d="M4 8h16M7 12h10l2 9-7-4-7 4z" fill="#6fa3d8" /></>,
  portabandeira: <><path d="M6 22V3" /><path d="M6 4q6-3 9 0t6 0v10q-3 3-6 0t-9 0z" fill="#d8432a" /></>,
  carnavalesco: <><path d="M3 10q9-6 18 0-1 9-6 7l-3-3-3 3q-5 2-6-7z" fill="#e0cbea" /><path d="M8 10h1M15 10h1" /></>,
  bateria: <><ellipse cx="12" cy="9" rx="9" ry="4" fill="#fffdf7" /><path d="M3 9v9q9 6 18 0V9" fill="#d8432a" /><path d="M6 2l5 6M18 2l-5 6" /></>,
  fofoca: <><path d="M3 4h18v12H11l-6 5 1-5H3z" fill="#f4b8a8" /><path d="M8 10h.5M12 10h.5M16 10h.5" /></>,
  fiscal: <><path d="M5 4h14v18H5z" fill="#fffdf7" /><path d="M9 2h6v4H9z" fill="#f2b632" /><path d="M8 13l3 3 5-6" /></>,
  rainha: <><path d="M3 19L2 6l6 5 4-8 4 8 6-5-1 13z" fill="#f2b632" /><circle cx="12" cy="15" r="2" fill="#d8432a" /></>,
};
export const Icone = ({ id }: { id: number }) => <svg className="br-ic" viewBox="0 0 24 24" fill="none" stroke="#1b2250" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ARTE[CARTAS[id].chave]}</svg>;

export function Carta({ id, resta, marcada, pode, onClick }: { id: number; resta?: number; marcada?: boolean; pode?: boolean; onClick?: () => void }) {
  const { nome, tipo, custo, texto } = CARTAS[id];
  const rotulo = `${nome}, custa ${custo}. ${texto}${resta === undefined ? '' : ` Restam ${resta}.`}`;
  const corpo = (
    <>
      <span className="br-cab"><b>{custo}</b>{resta !== undefined && <small>×{resta}</small>}</span>
      <Icone id={id} />
      <span className="br-nome">{nome}</span>
    </>
  );
  const props = { className: 'br-carta', style: { background: PAPEL[tipo] }, 'data-marcada': marcada || undefined, 'data-pode': pode || undefined, 'data-fora': resta === 0 || undefined };
  return onClick
    ? <button type="button" {...props} aria-pressed={marcada} aria-label={rotulo} onClick={onClick}>{corpo}</button>
    : <span {...props} role="img" aria-label={rotulo}>{corpo}</span>;
}
