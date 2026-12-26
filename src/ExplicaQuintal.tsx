import { useEffect, useState } from 'react';
import { Carta } from './games/quintal/Carta';
import './games/quintal/quintal.css';
import { BARALHO, type Tipo } from '../games/quintal/cartas';

const id = (t: Tipo, k = 0) => BARALHO.findIndex((c) => c.tipo === t) + k;
const CENAS: [number[], string][] = [
  [[id('gude'), id('gato')], 'Compre 2 do monte: fique com 1 e descarte a outra.'],
  [[id('passaro'), id('passaro', 1)], 'Baixe uma dupla: 1 ponto e um efeito.'],
  [[id('gude'), id('gude', 1), id('gude', 2), id('pote-gude')], 'Coleções e potes fazem os pontos crescerem.'],
  [[id('vagalume')], 'Com 7 pontos: Parar ou arriscar a Última chance.'],
];

export function QuintalAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const t = setInterval(() => setK((x) => (x + 1) % CENAS.length), 3000); return () => clearInterval(t); }, []);
  return (
    <>
      <div className="qt-fila" style={{ minHeight: 124 }} aria-hidden="true">{CENAS[k][0].map((c) => <Carta key={c} id={c} />)}</div>
      <p style={{ textAlign: 'center', minHeight: 44 }}>{CENAS[k][1]}</p>
    </>
  );
}
