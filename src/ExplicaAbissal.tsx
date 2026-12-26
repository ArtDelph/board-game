import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta } from './games/abissal/Carta';
import './games/abissal/abissal.css';

// Rota 2 (Gelo): ids 22 e 23 são patrocínios; 23 + n é a profundidade n.
const cartas = (...l: number[]) => l.map((id) => <Carta key={id} id={id} />);
const CENAS = [
  { legenda: 'Comece a rota com um patrocínio, se quiser multiplicar.', corpo: cartas(22) },
  { legenda: 'Depois os números só sobem: 3, 5, 8...', corpo: cartas(22, 26, 28, 31) },
  { legenda: '3 + 5 + 8 = 16. Menos o custo de 17 = -1, e o patrocínio dobra: -2.', corpo: cartas(22, 26, 28, 31) },
  { legenda: 'Com o 9: 25 - 17 = 8, vezes 2 = 16 pontos.', corpo: cartas(22, 26, 28, 31, 32) },
  { legenda: 'Depois de jogar ou descartar, compre do monte ou de um descarte.', corpo: cartas(9, 42) },
];

export function AbissalAnimado() {
  const k = usePasso(CENAS.length, 3600);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={70} cartoes={[
        [<Carta id={29} />, 'Rotas', 'Números em ordem crescente.'],
        [<Carta id={22} />, 'Patrocínio', 'Multiplica o ganho e o prejuízo.'],
        [<Carta id={9} />, 'Descartes', 'O rival pode recolher.'],
      ]}>
        <motion.div key={k} className="ab-mao" initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{CENAS[k].corpo}</motion.div>
      </Resumo>
    </MotionConfig>
  );
}
