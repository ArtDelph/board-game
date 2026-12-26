import { useEffect, useState } from 'react';
import { Carta } from './games/ziquizira/Carta';
import type { Carta as Valor } from '../games/ziquizira/game';
import './games/festa/novos.css';
import './games/ziquizira/ziquizira.css';

const CENAS: [Valor | null, Valor | null, string][] = [
  [6, 2, 'Jogou 2 sobre o 6: menor, a vez passa.'],
  [2, 9, 'Jogou 9 sobre o 2: maior, compra 1 carta.'],
  [9, 9, 'Jogou 9 sobre o 9: igual, joga de novo!'],
  [9, null, 'Com 3 cartas ou menos, elas viram e você joga às cegas.'],
];

export function ZiquiziraAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % CENAS.length), 3000); return () => clearInterval(id); }, []);
  const [topo, jogada, texto] = CENAS[k];
  return (
    <>
      <ul className="xr-resumo">
        <li><span className="xr-icone"><Carta v={4} /></span><span><strong>Sua vez</strong><small>Jogue 1 carta. Maior compra, igual repete.</small></span></li>
        <li><span className="xr-icone"><Carta v="B" /><Carta v="F" /></span><span><strong>Especiais</strong><small>Benzedura repete, Figa passa, Chá limpa a pilha.</small></span></li>
        <li><span className="xr-icone"><Carta v={null} /></span><span><strong>Reta final</strong><small>Até 3 cartas: viradas na mesa.</small></span></li>
      </ul>
      <div className="xr-demo" aria-hidden="true">
        <div className="xr-palco"><div className="zq-pilhas"><Carta v={topo} /><Carta v={jogada} /></div></div>
        <p className="xr-legenda">{texto}</p>
        <div className="xr-passos">{CENAS.map((_, i) => <i key={i} data-on={i === k || undefined} />)}</div>
      </div>
    </>
  );
}
