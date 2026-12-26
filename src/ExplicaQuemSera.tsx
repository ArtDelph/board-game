import { Resumo, usePasso } from './ExplicaResumo';
import { PERSONAGENS, pergunta } from '../games/quemsera/personagens';
import { Rosto } from './games/quemsera/Rosto';
import './games/quemsera/quemsera.css';

const AMOSTRA = [0, 1, 4, 7];
const QUESTOES = ['oculos', 'bigode'];
const SECRETO = 4; // Elisa

export function QuemSeraAnimado() {
  const k = usePasso(4, 2600);
  const feitas = QUESTOES.slice(0, k).map((id) => pergunta(id)!);
  const atual = feitas[feitas.length - 1];
  return (
    <Resumo k={k} total={4} cartoes={[
      [<b key="q" className="qs-sinal">?</b>, 'Pergunte', 'Uma pergunta por vez; a resposta sai na hora.'],
      [<span key="b" className="qs-carta qs-mini" data-baixo><Rosto x={PERSONAGENS[0]} i={0} /></span>, 'Abaixe', 'Tire da frente quem não pode ser.'],
      [<span key="p" className="qs-carta qs-mini" data-alvo><Rosto x={PERSONAGENS[SECRETO]} i={SECRETO} /></span>, 'Palpite', 'Acertou, venceu. Errou, perdeu.'],
    ]} legenda={k === 3 ? 'Só sobrou uma: dê o palpite. É a Elisa!' : atual ? `${atual.texto} ${atual.teste(PERSONAGENS[SECRETO]) ? 'Sim' : 'Não'}. Abaixe quem não combina.` : 'Quem será? Pergunte e abaixe quem não pode ser.'}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 6, width: 'min(100%,320px)', margin: '0 auto' }}>
        {AMOSTRA.map((i) => (
          <span key={i} className="qs-carta" data-baixo={feitas.some((q) => q.teste(PERSONAGENS[i]) !== q.teste(PERSONAGENS[SECRETO])) || undefined} data-alvo={(k === 3 && i === SECRETO) || undefined} style={{ textAlign: 'center' }}>
            <Rosto x={PERSONAGENS[i]} i={i} /><span>{PERSONAGENS[i].nome}</span>
          </span>
        ))}
      </div>
    </Resumo>
  );
}
