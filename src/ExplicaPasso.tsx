import { useEffect, useState } from 'react';
import { Abacaxi, Ficha } from './games/passo/Board';

const CENAS: [number, number, string][] = [
  [28, 0, 'Saiu o 28. Ninguém quer: você paga 1 ficha e passa.'],
  [28, 4, 'A volta continua e as fichas se acumulam no abacaxi.'],
  [28, 7, 'Alguém fica com o 28 e leva as 7 fichas.'],
  [27, 0, 'Se sair o 27, a sequência 27-28 conta só 27!'],
];

export function PassoAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % CENAS.length), 3000); return () => clearInterval(id); }, []);
  const [carta, fichas, texto] = CENAS[k];
  return (
    <>
      <div className="ps-mesa" aria-hidden="true">
        <Abacaxi n={carta} />
        <div className="ps-info"><p><Ficha /><b>{fichas}</b> no abacaxi</p></div>
      </div>
      <p style={{ textAlign: 'center', minHeight: 44 }}>{texto}</p>
    </>
  );
}
