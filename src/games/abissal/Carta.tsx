import { ROTAS, rotaDe, valorDe } from '../../../games/abissal/cartas';

export const CORES = ['#f4b8a8', '#c9e2c0', '#bfd6f2', '#ffe08a', '#e0cbea'];
const TRACOS = [
  'M12 22v-9M12 15L6 9V4M12 13l6-6V3M9 12l-6 1',
  'M8 22c-5-7 5-9 0-18M16 22c-5-6 5-10 0-16',
  'M12 2v20M3 7l18 10M21 7L3 17',
  'M3 21l6-11h6l6 11zM10 6L8 2M14 6l2-4',
  'M12 5v17M4 13c0 12 16 12 16 0M8 9h8M12 5a2 2 0 1 0 0-.1',
];
export const Simbolo = ({ r }: { r: number }) => <svg className="ab-simbolo" viewBox="0 0 24 24" fill="none" stroke="#1b2250" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={TRACOS[r]} /></svg>;
export const rotulo = (id: number) => `${valorDe(id) ? valorDe(id) : 'Patrocínio'} de ${ROTAS[rotaDe(id)]}`;

/** Carta da mão ou do topo de um descarte. */
export function Carta({ id, marcada, onClick }: { id: number; marcada?: boolean; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag type={onClick ? 'button' : undefined} className="ab-carta" style={{ background: CORES[rotaDe(id)] }} data-marcada={marcada || undefined} aria-pressed={onClick ? !!marcada : undefined} aria-label={rotulo(id)} onClick={onClick}>
      <b>{valorDe(id) || '×'}</b><Simbolo r={rotaDe(id)} />
    </Tag>
  );
}
