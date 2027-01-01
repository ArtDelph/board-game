import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { CartaN } from './games/nimmt/Carta';

const CENAS: [number[], string][] = [
  [[12], 'A fila começa no 12.'],
  [[12, 14], 'O 14 é maior: entra depois dele.'],
  [[12, 14, 27, 33], 'Depois o 27 e o 33.'],
  [[12, 14, 27, 33, 48], 'Cinco cartas: a fila está cheia.'],
  [[55], 'Você jogou o 55: é a 6ª carta, então recolhe as cinco!'],
];

export function NimmtAnimado() {
  const k = usePasso(CENAS.length, 2200);
  const [cartas, legenda] = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={legenda} cartoes={[
      [<CartaN key="a" c={37} />, 'Escolha em segredo', 'Viram juntas; a menor entra primeiro.'],
      [<CartaN key="b" c={66} />, 'A 6ª recolhe', 'Quem completa seis leva as cinco.'],
      [<CartaN key="c" c={55} />, 'Fuja dos bois', 'Vence quem tiver menos.'],
    ]}>
      <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 6, minHeight: 74 }}>
        {cartas.map((c) => <motion.span key={c} initial={{ y: -12, scale: 0.7 }} animate={{ y: 0, scale: 1 }}><CartaN c={c} /></motion.span>)}
      </div>
    </Resumo>
  );
}
