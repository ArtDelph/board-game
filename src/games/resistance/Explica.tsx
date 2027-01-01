import { Resumo, usePasso } from '../../ExplicaResumo';
import { motion } from 'motion/react';
import { ARTE } from './arte';
import './resistance.css';

const Fig = ({ src }: { src: string }) => <img src={src} alt="" style={{ width: 26, height: 32, objectFit: 'contain', verticalAlign: 'middle' }} />;

const NOMES = ['Ana', 'Beto', 'Caio', 'Duda', 'Edu'];
const LEGENDAS = [
  'Ana lidera e escolhe quem vai: a 1ª missão com 5 pessoas leva 2.',
  'Todos votam. Maioria aprova: 3 a favor, 2 contra.',
  'Só Ana e Beto jogam cartas, em segredo.',
  'Cartas misturadas: ✓ e ✕. A missão falhou e um dos dois é espião!',
];

export function ResistanceAnimado() {
  const k = usePasso(4);
  return (
    <Resumo k={k} total={4} legenda={LEGENDAS[k]} altura={150}
      cartoes={[[<Fig src={ARTE.lider} />, 'Montar equipe', 'O líder escolhe quem vai na missão.'], [<Fig src={ARTE.sim} />, 'Votar', 'Todos aprovam ou rejeitam. Empate rejeita.'], [<Fig src={ARTE.sabotagem} />, 'Missão', 'Só a equipe joga. Espião pode sabotar.']]}>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', gap: 6, width: '100%', textAlign: 'center' }}>
        {NOMES.map((p, i) => (
          <li key={p} style={{ border: '2px solid #1b2250', borderRadius: 12, padding: '8px 2px', minHeight: 76, color: '#1b2250', background: i < 2 ? '#f2b632' : '#fffaf0' }}>
            <small>{p}</small>
            <motion.b key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }} style={{ display: 'block', fontSize: 22 }}>
              {k === 0 ? (i === 0 ? '★' : i === 1 ? '✓' : '·') : k === 1 ? <Fig src={i < 3 ? ARTE.sim : ARTE.nao} /> : i > 1 ? '·' : '▮'}
            </motion.b>
          </li>
        ))}
      </ul>
    </Resumo>
  );
}
