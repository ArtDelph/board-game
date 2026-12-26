import { useEffect, useState } from 'react';
import { Rojao } from './games/pavio/Rojao';
import './games/pavio/pavio.css';

const CENAS: [string, string, string][] = [
  ['ca', 'casaco', 'Escreveu uma palavra com o trecho: o rojão passa.'],
  ['ra', 'janela', 'Sem o trecho, não vale. Tente outra!'],
  ['ra', 'parede', 'Trecho novo para cada pessoa, mas o pavio é o mesmo.'],
  ['pe', 'BUM!', 'Estourou na mão: perde 1 vida.'],
];

export function PavioAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % CENAS.length), 3000); return () => clearInterval(id); }, []);
  const [trecho, palavra, legenda] = CENAS[k];
  return (
    <div className="pv-centro" style={{ margin: '0 auto', textAlign: 'center' }}>
      <Rojao aceso={palavra !== 'BUM!'} />
      <p className="pv-trecho" style={{ margin: 0 }} aria-hidden="true">{trecho}</p>
      <p className="pv-digitado" style={{ margin: 0 }} aria-hidden="true">{palavra}</p>
      <p style={{ minHeight: 44, margin: 0 }}>{legenda}</p>
    </div>
  );
}
