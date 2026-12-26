import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import './games/grampo/grampo.css';

const PALAVRAS = ['farol', 'abelha', 'violão', 'neve'];
const CENAS: { dicas: string; on: number[]; texto: string }[] = [
  { dicas: '', on: [], texto: 'Sua equipe tem 4 palavras secretas numeradas.' },
  { dicas: 'frio · zumbido · cordas', on: [3, 1, 2], texto: 'O codificador recebe 4 · 2 · 3 e dá uma dica para cada número, nessa ordem.' },
  { dicas: '4 · 2 · 3', on: [3, 1, 2], texto: 'A equipe decifra o código. Errar duas vezes derruba a linha.' },
  { dicas: 'gelo? mel? som?', on: [], texto: 'A rival não vê as palavras, mas junta dicas antigas para interceptar. Duas vezes e ela vence.' },
];

export function GrampoAnimado() {
  const k = usePasso(CENAS.length, 3800);
  const c = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={c.texto} altura={120} cartoes={[
      [<b key="t" className="gp-selo">3 dicas</b>, 'Transmitir', 'O codificador dá uma dica para cada número do código.'],
      [<b key="d" className="gp-selo" data-cor="vermelha">4 · 2 · 3</b>, 'Decifrar', 'Sua equipe acerta o código. 2 erros e ela perde.'],
      [<b key="i" className="gp-selo" data-cor="azul">? · ? · ?</b>, 'Interceptar', 'Acerte o código da rival. 2 vezes e vocês vencem.'],
    ]}>
      <div className="gp-demo">
        <ul>{PALAVRAS.map((w, i) => <li key={w} data-on={c.on.includes(i) || undefined}><b>{i + 1}</b><br />{k === 3 ? '?' : w}</li>)}</ul>
        <motion.b key={k} className="gp-codigo" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{c.dicas || '· · ·'}</motion.b>
      </div>
    </Resumo>
  );
}
