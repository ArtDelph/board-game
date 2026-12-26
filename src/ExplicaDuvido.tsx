import { useEffect, useState } from 'react';
import './games/duvido/duvido.css';

const CENAS: [string, string][] = [
  ['10', 'Ana abre com um palpite seguro.'],
  ['40', 'Bia aumenta.'],
  ['90', 'Caio arrisca alto.'],
  ['Duvido!', 'A próxima pessoa não acredita. Quantas teclas tem um piano?'],
  ['88', 'Caio passou da resposta: leva o pato.'],
];

export function DuvidoAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % CENAS.length), 2600); return () => clearInterval(id); }, []);
  return (
    <div className="dv-lance" aria-hidden="true" style={{ textAlign: 'center' }}>
      <b>{CENAS[k][0]}</b>
      <p style={{ minHeight: 44 }}>{CENAS[k][1]}</p>
    </div>
  );
}
