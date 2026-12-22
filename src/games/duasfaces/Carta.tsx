import './mesa.css';

export const COR = ['#5b6085', '#2f6f4f', '#1d6fa5', '#8a4fb0', '#c2412d', '#9a6a00', '#00777a', '#b03a72', '#3f4bb8', '#6d4c41', '#1b2250'];

/** Face de duas pontas: o numero grande vale; a faixa de baixo mostra o outro lado. */
export function Face({ a, b, estrela }: { a: number; b: number; estrela?: boolean }) {
  return (
    <span className="df-face" style={{ '--cima': COR[a], '--baixo': COR[b] } as React.CSSProperties}>
      <b>{a}</b>
      {estrela && <i aria-label="estrela">★</i>}
      <small>{b}</small>
    </span>
  );
}

export const Verso = () => <span className="df-face df-verso" aria-label="Carta virada" />;
