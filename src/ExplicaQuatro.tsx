import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import './games/quatro/quatro.css';

// Ordem das jogadas da demonstração: [coluna, linha].
const JOGADAS = [[0, 3], [0, 2], [1, 3], [1, 2], [2, 3], [2, 2], [3, 3]];
const TOTAL = JOGADAS.length + 3;
const LINHAS = { horizontal: [8, 9, 10, 11], vertical: [2, 6, 10, 14], diagonal: [3, 6, 9, 12] };

const Mini = ({ casas }: { casas: number[] }) => (
  <span className="qt-mini4">{Array.from({ length: 16 }, (_, i) => <i key={i} data-on={casas.includes(i) || undefined} />)}</span>
);

export function QuatroAnimado() {
  const k = usePasso(TOTAL, 900);
  const venceu = k >= JOGADAS.length;
  return (
    <Resumo k={Math.min(k, JOGADAS.length)} total={JOGADAS.length + 1} legenda={venceu ? 'Quatro vermelhas em linha: o vermelho vence!' : k % 2 ? 'Vez do amarelo.' : 'Vez do vermelho.'} cartoes={[
      [<Mini key="h" casas={LINHAS.horizontal} />, 'Deitada', 'Quatro lado a lado.'],
      [<Mini key="v" casas={LINHAS.vertical} />, 'Em pé', 'Quatro empilhadas.'],
      [<Mini key="d" casas={LINHAS.diagonal} />, 'Diagonal', 'Quatro em escada.'],
    ]}>
      <div className="qt-demo">
        {Array.from({ length: 16 }, (_, i) => {
          const j = JOGADAS.findIndex(([c, l]) => l * 4 + c === i);
          return <span key={i} className="qt-casa">{j >= 0 && j < k && <motion.i data-dono={String(j % 2)} data-linha={(venceu && j % 2 === 0) || undefined} initial={{ y: `-${(Math.floor(i / 4) + 1) * 100}%` }} animate={{ y: 0 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }} />}</span>;
        })}
      </div>
    </Resumo>
  );
}
