import { Resumo, usePasso } from './ExplicaResumo';
import './games/pistaunica/pistaunica.css';

const CENAS: { topo: string; pistas: [string, boolean][]; texto: string }[] = [
  { topo: 'Palavra secreta: praia', pistas: [], texto: 'Todos veem a palavra, menos quem adivinha.' },
  { topo: 'Palavra secreta: praia', pistas: [['areia', false], ['areia', false], ['guarda-sol', false]], texto: 'Cada um escreve uma pista em segredo.' },
  { topo: 'Palavra secreta: praia', pistas: [['areia', true], ['areia', true], ['guarda-sol', false]], texto: 'Pistas repetidas se anulam.' },
  { topo: '“Praia!”', pistas: [['guarda-sol', false]], texto: 'Quem adivinha vê só o que sobrou. Acertou: 1 ponto.' },
];

export function PistaUnicaAnimado() {
  const k = usePasso(CENAS.length, 3500);
  const c = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={c.texto} altura={150} cartoes={[
      [<b key="a" style={{ fontSize: '1.3rem' }}>“...”</b>, 'Escrever', 'Uma pista de uma palavra, em segredo.'],
      [<b key="b" style={{ fontSize: '2.2rem' }}>✕</b>, 'Anular', 'Pistas repetidas somem.'],
      [<b key="c" style={{ fontSize: '2.2rem' }}>?</b>, 'Adivinhar', 'Um palpite só. Errar custa uma carta a mais.'],
    ]}>
      <div className="pu-demo">
        <b>{c.topo}</b>
        <ul className="pu-pistas">
          {c.pistas.map(([t, fora], i) => <li key={i} data-fora={fora || undefined}><b>{t}</b></li>)}
        </ul>
      </div>
    </Resumo>
  );
}
