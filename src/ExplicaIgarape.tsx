import { MotionConfig, motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta, Simbolo } from './games/igarape/Carta';
import './games/igarape/igarape.css';

const CENAS: [number[], string][] = [
  [[5], 'A missão: você precisa capturar o Rio 5. Outra pessoa abre com ele.'],
  [[5, 8], 'Quem tem Rio é obrigado a seguir. O 8 está ganhando.'],
  [[5, 8, 301], 'Sem Rio na mão, um Lume (trunfo) vence qualquer naipe: missão cumprida!'],
  [[], 'Sem conversa: uma vez por fase, o rádio diz quantas cartas de um naipe você tem.'],
];
const mini = (...cs: number[]) => <span className="ig-fila">{cs.map((c) => <Carta key={c} c={c} />)}</span>;

export function IgarapeAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <MotionConfig reducedMotion="user"><Resumo k={k} total={CENAS.length} legenda={CENAS[k][1]} altura={120} cartoes={[
      [mini(7, 109), 'Vazas', 'Siga o naipe; a maior carta leva.'],
      [mini(302), 'Lume', 'O trunfo: vence Rio, Mata e Céu.'],
      [mini(203), 'Missões', 'Cooperem para cada um cumprir a sua.'],
    ]}>
      {CENAS[k][0].length
        ? <div className="ig-fila">{CENAS[k][0].map((c) => <motion.div key={c} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}><Carta c={c} /></motion.div>)}</div>
        : <ul className="ig-lista ig-radios"><li><Simbolo n={0} /><span><strong>Ana</strong>: 2 de Rio</span></li></ul>}
    </Resumo></MotionConfig>
  );
}
