import { MotionConfig, motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import type { Face } from '../games/encantados/game';
import { Criatura, Dado } from './games/encantados/Arte';
import './games/encantados/encantados.css';

const CENAS: [Face[], number, string][] = [
  [['garra', 'axe', 'tambor', 'erva', 'axe'], 0, 'Role os 5 dados e segure os que quiser.'],
  [['tambor', 'axe', 'tambor', 'tambor', 'axe'], 0, 'Três tambores dão 2 de fama e os axés compram cartas.'],
  [['garra', 'garra', 'axe', 'tambor', 'garra'], 1, 'Garras atingem quem está na Clareira.'],
  [['garra', 'garra', 'axe', 'tambor', 'garra'], 0, 'Quem apanhou recuou: o atacante entra e ganha fama.'],
];

export function EncantadosAnimado() {
  const k = usePasso(CENAS.length, 3400);
  const [dados, dono, legenda] = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={legenda} altura={130} cartoes={[
      [<Dado key="d" f="tambor" />, 'Rolar', 'Até 3 rolagens para montar fama, ataque, cura e axé.'],
      [<Criatura key="c" p={3} />, 'Clareira', 'Lá dentro você ganha fama, mas vira o alvo.'],
      [<Dado key="a" f="axe" />, 'Comprar', 'Gaste axé em poderes e mandingas.'],
    ]}>
      <MotionConfig reducedMotion="user">
        <motion.div key={dono} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><Criatura p={dono} /></motion.div>
        <div className="en-dados">{dados.map((f, i) => <motion.span key={`${k}-${i}`} initial={{ rotate: -90, scale: 0.5 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: i * 0.06 }}><Dado f={f} /></motion.span>)}</div>
      </MotionConfig>
    </Resumo>
  );
}
