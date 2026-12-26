import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Ficha, Padrao } from './games/harmonies/Pecas';
import { ANIMAIS } from '../games/harmonies/cartas';
import type { Cor } from '../games/harmonies/game';

const CENAS: { legenda: string; pecas: Cor[] }[] = [
  { legenda: 'Pegue um monte de 3 peças e coloque todas no seu terreno.', pecas: ['marrom', 'verde', 'azul'] },
  { legenda: 'Dois troncos e uma folha: árvore alta, 7 pontos.', pecas: ['marrom', 'marrom', 'verde'] },
  { legenda: 'Duas peças de campo juntas valem 5 pontos.', pecas: ['amarelo', 'amarelo'] },
  { legenda: 'Telhado sobre pedra vira prédio. Precisa de 3 cores em volta.', pecas: ['cinza', 'vermelho'] },
];

export function HarmoniesAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const c = CENAS[k];
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={c.legenda} altura={80} cartoes={[
        [<Ficha cor="azul" tam={40} />, 'Turno', 'Pegue 3 peças e coloque as 3.'],
        [<Ficha cor="verde" tam={40} />, 'Paisagem', 'Cada terreno pontua do seu jeito.'],
        [<Padrao padrao={ANIMAIS[0].padrao} />, 'Animais', 'Repita o desenho da carta.'],
      ]}>
        <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, height: 72 }}>
          {c.pecas.map((p, i) => <Ficha key={i} cor={p} tam={48} />)}
        </motion.div>
      </Resumo>
    </MotionConfig>
  );
}
