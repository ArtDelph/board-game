import { MotionConfig, motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta } from './games/quitutes/Carta';
import './games/quitutes/quitutes.css';
import { BARALHO, type Tipo } from '../games/quitutes/cartas';

const id = (t: Tipo, k = 0) => BARALHO.indexOf(t) + k;
const CENAS: [number[], string][] = [
  [[id('canjica'), id('pipoca'), id('milho')], 'Todos pegam 1 carta ao mesmo tempo e passam o resto da mão.'],
  [[id('canjica'), id('canela')], 'Canjica com canela: a dupla vale 6.'],
  [[id('quentao'), id('quentao', 1), id('quentao', 2)], 'Quentão demais não dá: um vale 4, dois valem 3, três valem 0.'],
  [[id('milho'), id('pipoca'), id('canjica'), id('moleque')], 'Milho gosta de variedade: aqui ele vale 4.'],
  [[id('moleque'), id('moleque', 1)], 'Pé de moleque: +3 por vizinho que tiver menos que você.'],
];
const mini = (...ids: number[]) => <span className="qu-fila qu-mini">{ids.map((c) => <Carta key={c} id={c} />)}</span>;

export function QuitutesAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k][1]} altura={124} cartoes={[
        [mini(id('canjica'), id('pipoca')), 'Escolha e passe', 'Uma carta por vez; a mão segue para o lado.'],
        [mini(id('canjica'), id('canela')), 'Combine', 'Cada quitute pontua de um jeito.'],
        [mini(id('moleque'), id('pipoca')), '3 rodadas', 'Olhe os vizinhos. Mais pontos no fim vence.'],
      ]}>
        <div className="qu-fila">{CENAS[k][0].map((c, i) => <motion.div key={`${k}-${c}`} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.1 }}><Carta id={c} /></motion.div>)}</div>
      </Resumo>
    </MotionConfig>
  );
}
