import { useEffect, useState } from 'react';
import './games/cruzamento/cruzamento.css';

const CENAS = [
  'Sua casa secreta é B2: navio e festa.',
  'Você escreve uma única palavra: "cruzeiro".',
  'O grupo conversa e marca uma casa.',
  'Confirmou B2: acertou, a casa fica preenchida!',
];

export function CruzamentoAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % CENAS.length), 3000); return () => clearInterval(id); }, []);
  return (
    <>
      <div className="cz-grade" aria-hidden="true" style={{ gridTemplateColumns: '1.25fr 1fr 1fr', maxWidth: 260, margin: '0 auto' }}>
        <span />
        <span className="cz-cab"><b>A</b>gelo</span>
        <span className="cz-cab"><b>B</b>navio</span>
        <span className="cz-cab cz-cab--lin"><b>1</b>escola</span>
        <span className="cz-casa"><small>A1</small></span>
        <span className="cz-casa"><small>B1</small></span>
        <span className="cz-cab cz-cab--lin"><b>2</b>festa</span>
        <span className="cz-casa"><small>A2</small></span>
        <span className="cz-casa" data-minha={k < 2 || undefined} data-foco={k === 2 || undefined} data-ok={k === 3 || undefined}>{k === 3 ? <em>cruzeiro</em> : <small>B2</small>}</span>
      </div>
      <p style={{ textAlign: 'center', minHeight: 44 }}>{CENAS[k]}</p>
    </>
  );
}
