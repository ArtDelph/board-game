import { Passos, usePasso } from './ExplicaResumo';
import './games/cruzamento/cruzamento.css';

const CENAS = [
  'Na sua vez, só você vê a casa secreta: B2, navio e festa.',
  'Você escreve uma única palavra: "cruzeiro".',
  'O grupo conversa e marca uma casa.',
  'Confirmou B2: acertou! A vez passa para a próxima pessoa.',
];

export function CruzamentoAnimado() {
  const k = usePasso(CENAS.length, 3000);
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
      <Passos k={k} total={CENAS.length} />
    </>
  );
}
