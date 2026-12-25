import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Carta } from '../assets/detetive';
import './games/detetive/detetive.css';

const fila = { display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' } as const;
const RESUMO = [['Ande', 'Role o dado e entre num cômodo'], ['Palpite', 'Suspeito e objeto, no cômodo onde você está'], ['Anote', 'Risque as cartas que mostrarem a você'], ['Acuse', 'Uma chance só, quando tiver certeza']];
const PASSOS = [
  { t: 'Três cartas ficam escondidas no envelope.', c: [-1, -1, -1] },
  { t: 'Você entra na Cozinha e palpita: Dona Carmim, com a corda.', c: [0, 7, 12] },
  { t: 'Alguém mostra a corda só para você: ela não está no envelope.', c: [7] },
  { t: 'Riscou todo o resto? Acuse. Acertou as três, venceu.', c: [3, 8, 16] },
];

/** Cartões de resumo e uma investigação em 4 passos. */
export function DetetiveAnimado() {
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(() => setI((x) => (x + 1) % PASSOS.length), 3000); return () => clearInterval(id); }, []);
  return (
    <>
      <div style={{ ...fila, alignItems: 'stretch', marginBottom: 12 }}>
        {RESUMO.map(([t, d]) => <div key={t} style={{ flex: '1 1 130px', border: '2px solid #1b2250', borderRadius: 12, padding: 10, background: '#fffaf0' }}><strong>{t}</strong><br /><small>{d}</small></div>)}
      </div>
      <div style={{ textAlign: 'center', minHeight: 180 }}>
        <div key={i} style={fila}>
          {PASSOS[i].c.map((c, k) => <motion.span key={k} initial={{ opacity: 0, rotateY: 90 }} animate={{ opacity: 1, rotateY: 0 }} transition={{ delay: k * 0.15, duration: 0.3 }}><Carta carta={c} /></motion.span>)}
        </div>
        <p>{PASSOS[i].t}</p>
      </div>
    </>
  );
}
