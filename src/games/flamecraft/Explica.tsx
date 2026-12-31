import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from '../../ExplicaResumo';
import { Bem, Dragao, Encanto } from './Pecas';
import './flamecraft.css';

const CENAS = [
  'Visite uma loja diferente da última. Se houver alguém lá, dê 1 ficha a cada um.',
  'Colher: ganhe o bem da loja, de cada dragão e de cada encantamento.',
  'Depois coloque 1 dragão no espaço com o ícone dele e acenda 1 dragão.',
  'Ou encante: pague o custo, ganhe fama e acenda todos os dragões da loja.',
];

export function FlamecraftAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k]} altura={k === 3 ? 170 : 100}
        cartoes={[
          [<Bem f="pao" />, 'Turno', 'Visitar e depois colher ou encantar.'],
          [<span style={{ display: 'block', width: 64 }}><Dragao id="carne-1" /></span>, 'Dragões', 'Cada ofício tem um poder ao acender.'],
          [<span style={{ fontSize: 30 }}>♥</span>, 'Vencer', 'Mais fama quando um baralho acabar.'],
        ]}>
        <motion.div key={k} className="bof-fila" style={{ color: '#1b2250' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          {k === 0 && <span style={{ fontSize: 40 }}>🏠</span>}
          {k === 1 && (<><Bem f="pao" n={2} /><Bem f="carne" n={1} /></>)}
          {k === 2 && (<><Dragao id="pao-1" /><Dragao id="cristal-2" /></>)}
          {k === 3 && <Encanto id="r-pao-0" />}
        </motion.div>
      </Resumo>
    </MotionConfig>
  );
}
