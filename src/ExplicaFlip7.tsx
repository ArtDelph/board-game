import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { CartaF7 } from './games/flip7/Carta';
import type { Carta } from '../games/flip7/game';

const CENAS: [Carta[], string, boolean?][] = [
  [[8], 'Você recebe um 8.'],
  [[8, 11], 'Pede: veio um 11. São 19 pontos em risco.'],
  [[8, 11, '+4'], 'Pede: um +4. Agora são 23.'],
  [[8, 11, '+4', 'x2'], 'O x2 dobra só os números: 38 + 4 = 42. Hora de parar?'],
  [[8, 11, '+4', 'x2', 8], 'Pediu e veio outro 8: estourou, zero na rodada!', true],
];

export function Flip7Animado() {
  const k = usePasso(CENAS.length, 2200);
  const [cartas, legenda, estourou] = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={legenda} cartoes={[
      [<CartaF7 key="a" c={12} />, 'Pedir ou parar', 'Pare para guardar os pontos.'],
      [<CartaF7 key="b" c={5} queimada />, 'Repetiu', 'Número repetido zera a rodada.'],
      [<CartaF7 key="c" c="segunda" />, 'Cartas especiais', 'Congelar, Vire Três e 2ª Chance.'],
    ]}>
      <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 6, minHeight: 60 }}>
        {cartas.map((c, i) => (
          <motion.span key={i} initial={{ rotateY: 90 }} animate={{ rotateY: 0 }}><CartaF7 c={c} queimada={estourou && i === cartas.length - 1} /></motion.span>
        ))}
      </div>
    </Resumo>
  );
}
