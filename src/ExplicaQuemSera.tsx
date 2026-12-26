import { useEffect, useState } from 'react';
import { PERSONAGENS, pergunta } from '../games/quemsera/personagens';
import { Rosto } from './games/quemsera/Rosto';
import './games/quemsera/quemsera.css';

const AMOSTRA = [0, 1, 4, 7];
const QUESTOES = ['oculos', 'barba'];
const SECRETO = 4; // Elisa

export function QuemSeraAnimado() {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % 4), 1500); return () => clearInterval(id); }, []);
  const feitas = QUESTOES.slice(0, k).map((id) => pergunta(id)!);
  const atual = feitas[feitas.length - 1];
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 6, width: 'min(100%,320px)', margin: '0 auto' }} aria-hidden="true">
        {AMOSTRA.map((i) => (
          <span key={i} className="qs-carta" data-baixo={feitas.some((q) => q.teste(PERSONAGENS[i]) !== q.teste(PERSONAGENS[SECRETO])) || undefined} style={{ textAlign: 'center' }}>
            <Rosto x={PERSONAGENS[i]} i={i} /><span>{PERSONAGENS[i].nome}</span>
          </span>
        ))}
      </div>
      <p style={{ textAlign: 'center' }}>{atual ? `${atual.texto} ${atual.teste(PERSONAGENS[SECRETO]) ? 'Sim' : 'Não'}.` : 'Pergunte e abaixe quem não pode ser.'}</p>
    </>
  );
}
