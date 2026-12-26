import { useEffect, useState } from 'react';
import { Dado } from './games/balaio/Dado';
import './games/balaio/balaio.css';

const CENAS: [number[], string][] = [
  [[1, 2, 0, 1, 3], 'Rolou: 7 frutas no balaio e 1 podre.'],
  [[2, 0, 1, 1], 'Arriscou: agora são 11 frutas e 2 podres.'],
  [[1, 0, 2], 'Terceiro podre: o balaio tomba e tudo se perde!'],
  [[], 'Quem guarda a tempo fica com os pontos.'],
];

export function BalaioAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % CENAS.length), 3000); return () => clearInterval(id); }, []);
  return (
    <>
      <ul className="bl-dados" aria-hidden="true">{CENAS[k][0].map((v, i) => <li key={i}><Dado v={v} /></li>)}</ul>
      <p style={{ textAlign: 'center', minHeight: 44 }}>{CENAS[k][1]}</p>
    </>
  );
}
