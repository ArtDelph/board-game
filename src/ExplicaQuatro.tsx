import { useEffect, useState } from 'react';
import './games/quatro/quatro.css';

// Ordem das jogadas da demonstração: [coluna, linha].
const JOGADAS = [[0, 3], [0, 2], [1, 3], [1, 2], [2, 3], [2, 2], [3, 3]];

export function QuatroAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % (JOGADAS.length + 2)), 800); return () => clearInterval(id); }, []);
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6, width: 'min(100%,220px)', margin: '0 auto', padding: 8, background: '#1b2250', borderRadius: 14 }} aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => {
          const j = JOGADAS.findIndex(([c, l]) => l * 4 + c === i);
          return <span key={i} className="qt-casa">{j >= 0 && j < k && <i data-dono={String(j % 2)} />}</span>;
        })}
      </div>
      <p style={{ textAlign: 'center' }}>Quem alinhar quatro primeiro vence.</p>
    </>
  );
}
