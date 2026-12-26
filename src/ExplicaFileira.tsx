import { useEffect, useState } from 'react';
import './games/fileira/fileira.css';

const FACES = ['4♠', '5♠', '6♠', '7♠', '8♠'];

export function FileiraAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % (FACES.length + 3)), 700); return () => clearInterval(id); }, []);
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 4, width: 'min(100%,250px)', margin: '0 auto', padding: 6, background: '#1b2250', borderRadius: 10 }} aria-hidden="true">
        {FACES.map((f, i) => (
          <span key={f} className="fi-casa" data-naipe="spade">
            {f}
            {i < k && <span className="fi-ficha" data-time="0" data-fechada={k >= FACES.length || undefined} />}
          </span>
        ))}
      </div>
      <p style={{ textAlign: 'center' }}>Cinco fichas em linha fecham uma fileira.</p>
    </>
  );
}
