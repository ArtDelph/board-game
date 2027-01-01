import { bois } from '../../../games/nimmt/game';
import './carta.css';

/** Cabeça de boi própria (usa a cor do texto). */
export const Boi = () => (
  <svg viewBox="0 0 24 20" aria-hidden="true"><path fill="currentColor" d="M1 1q1 6 7 5 4-2 8 0 6 1 7-5 2 8-4 10l-2 5q-2 4-5 4t-5-4l-2-5Q-1 9 1 1z" /></svg>
);

export function CartaN({ c }: { c: number }) {
  const n = bois(c);
  return (
    <span className="nb-carta" data-bois={n} role="img" aria-label={`Carta ${c}, ${n} ${n === 1 ? 'boi' : 'bois'}`}>
      <b>{c}</b>
      <span className="nb-chifres">{Array.from({ length: n }, (_, i) => <Boi key={i} />)}</span>
    </span>
  );
}
