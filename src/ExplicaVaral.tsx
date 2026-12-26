import { MotionConfig, motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta } from './games/varal/Carta';
import './games/varal/varal.css';
import type { Cor } from '../games/varal/cartas';

type C = [Cor | null, number | null];
const CENAS: [C[], string][] = [
  [[[null, null], [null, null], [null, null]], 'Você não vê as suas cartas; os outros veem.'],
  [[['azul', null], [null, null], ['azul', null]], 'Uma dica aponta todas as cartas de uma cor ou de um número.'],
  [[['azul', 1], ['azul', 2], ['azul', 3]], 'Pendure em ordem, de 1 a 5, em cada cor.'],
  [[['azul', 3], ['verde', 4]], 'Fora de ordem é pingo de chuva. No terceiro, a festa acaba.'],
  [[[null, null], [null, null]], 'Sem bilhetes? Descarte uma carta para ganhar um de volta.'],
];

export function VaralAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k][1]} altura={104} cartoes={[
        [<Carta cor={null} valor={null} />, 'Segredo', 'Só você não vê a sua mão.'],
        [<Carta cor="vermelho" valor={1} />, 'Sequências', 'De 1 a 5 em cada uma das 5 cores.'],
        [<Carta cor="amarelo" valor={5} />, 'Equipe', '8 bilhetes de dica e 3 pingos de chuva.'],
      ]}>
        <div className="vr-fila">{CENAS[k][0].map(([cor, v], i) => <motion.div key={`${k}-${i}`} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.1 }}><Carta cor={cor} valor={v} /></motion.div>)}</div>
      </Resumo>
    </MotionConfig>
  );
}
