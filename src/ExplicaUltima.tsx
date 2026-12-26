import { useEffect, useState } from 'react';
import { Carta } from './games/ultima/Carta';
import './games/ultima/ultima.css';

const CENAS: [string[], string][] = [
  [['mar_5_0', 'mar_8_0'], 'Mesma cor serve...'],
  [['mar_8_0', 'folha_8_0'], '...ou mesmo número ou símbolo.'],
  [['folha_pula_0', 'folha_+2_0', 'folha_vira_0'], 'Cancela pula, +2 faz comprar, Volta inverte.'],
  [['x_cor_0', 'x_+4_0'], 'Curingas entram sempre e escolhem a cor.'],
  [['pimenta_3_0'], 'Sobrou uma? Aperte "Última!" antes que cobrem.'],
];

export function UltimaAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % CENAS.length), 3000); return () => clearInterval(id); }, []);
  return (
    <>
      <ul className="ul-mao" aria-hidden="true">{CENAS[k][0].map((c) => <li key={c}><Carta c={c} /></li>)}</ul>
      <p style={{ textAlign: 'center', minHeight: 44 }}>{CENAS[k][1]}</p>
    </>
  );
}
