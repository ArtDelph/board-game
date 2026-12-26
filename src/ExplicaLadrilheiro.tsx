import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Ladrilho, Marca } from './games/ladrilheiro/Pecas';
import './games/ladrilheiro/ladrilheiro.css';

const Fila = ({ cores, z = 34 }: { cores: (number | null)[]; z?: number }) => (
  <div style={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
    {cores.map((c, i) => <span key={i} style={{ width: z, height: z, border: c === null ? '2px dashed #1b225066' : 0, borderRadius: 6, boxSizing: 'border-box' }}>{c !== null && <Ladrilho cor={c} />}</span>)}
  </div>
);

const CENAS = [
  { legenda: 'A fábrica tem 4 ladrilhos. Pegue todos de uma cor: aqui, os 2 azuis.', corpo: <Fila cores={[0, 0, 1, 2]} /> },
  { legenda: 'O resto vai para o centro.', corpo: <Fila cores={[1, 2]} /> },
  { legenda: 'Os azuis entram numa linha; a de 3 casas ainda pede mais um.', corpo: <Fila cores={[null, 0, 0]} /> },
  { legenda: 'Linha completa: um ladrilho vai para o mosaico no fim da rodada.', corpo: <Fila cores={[0, 0, 0]} /> },
  { legenda: 'Encostado em dois vizinhos, este ladrilho vale 3 pontos.', corpo: <Fila cores={[2, 3, 0]} /> },
];

export function LadrilheiroAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const icone = (e: React.ReactNode) => <span style={{ display: 'block', width: 46, height: 46 }}>{e}</span>;
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={60} cartoes={[
        [icone(<Ladrilho cor={1} />), 'Pegar', 'Uma cor inteira, de uma fábrica ou do centro.'],
        [<Fila cores={[null, 2, 2]} z={22} />, 'Preparar', 'Encha uma linha; o que sobra cai no chão.'],
        [icone(<Marca />), 'Assentar', 'No fim da rodada o mosaico pontua e o chão desconta.'],
      ]}>
        <motion.div key={k} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{CENAS[k].corpo}</motion.div>
      </Resumo>
    </MotionConfig>
  );
}
