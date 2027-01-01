import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from '../../ExplicaResumo';
import { Retrato } from './arte';
import './olimpiada.css';

const CENAS: { legenda: string; quem: string[]; casa: number[] }[] = [
  { legenda: 'Monte um time de 4 corredores. Em cada corrida, todos revelam um ao mesmo tempo.', quem: ['pernas', 'banana', 'centauro'], casa: [0, 0, 0] },
  { legenda: 'Na sua vez, role o dado e ande. É o movimento principal.', quem: ['pernas', 'banana', 'centauro'], casa: [1, 3, 0] },
  { legenda: 'Os poderes quebram as regras: quem ultrapassa a Banana escorrega!', quem: ['pernas', 'banana', 'centauro'], casa: [4, 3, 0] },
  { legenda: 'O 2º a cruzar a chegada encerra a corrida. Depois de 4, vence quem tiver mais pontos.', quem: ['pernas', 'banana', 'centauro'], casa: [5, 5, 2] },
];

export function OlimpiadaAnimado() {
  const k = usePasso(CENAS.length, 3600);
  const icone = (id: string) => <span style={{ display: 'block', width: 56 }}><Retrato id={id} /></span>;
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={130}
        cartoes={[[icone('pernas'), 'Na sua vez', 'Role o dado, ande e use o poder quando ele permitir.'], [icone('banana'), 'Poderes', '"Posso" é opcional; o resto é obrigatório.'], [icone('bocarra'), 'Troféus', 'Só o 1º e o 2º pontuam; cada corrida vale mais.']]}>
        <div style={{ width: '100%', display: 'grid', gap: 2 }}>
          {CENAS[k].quem.map((id, i) => (
            <div key={id} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', borderBottom: '2px dashed #1b2250' }}>
              <motion.span layout style={{ gridColumn: CENAS[k].casa[i] + 1, width: 38, justifySelf: 'center' }}><Retrato id={id} /></motion.span>
            </div>
          ))}
        </div>
      </Resumo>
    </MotionConfig>
  );
}
