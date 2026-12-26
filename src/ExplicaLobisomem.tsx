import { Passos, usePasso } from './ExplicaResumo';
import { motion } from 'motion/react';
import { Carta, type IdCarta } from '../assets/lobisomem';

const fila = { display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' } as const;
const RESUMO = [['Noite', 'Poderes e lobos agem em segredo'], ['Amanhecer', 'O narrador conta quem morreu'], ['Debate', 'Acuse, defenda-se, blefe'], ['Voto', 'O mais votado morre']];
const PASSOS: { t: string; c: (IdCarta | null)[] }[] = [
  { t: 'Cada um recebe uma carta secreta.', c: [null, null, null] },
  { t: 'De noite os lobos caçam e os poderes despertam.', c: ['lobisomem', 'vidente', 'bruxa'] },
  { t: 'De dia a vila conversa e vota. O Xerife vale 2.', c: ['xerife', 'aldeao', 'cacador'] },
  { t: 'Sem lobos, a vila vence. Só lobos, eles vencem.', c: ['aldeao', 'lobisomem'] },
];

export function LobisomemAnimado() {
  const i = usePasso(PASSOS.length, 3000);
  return (
    <>
      <div style={{ ...fila, alignItems: 'stretch', marginBottom: 12 }}>
        {RESUMO.map(([t, d]) => <div key={t} style={{ flex: '1 1 130px', border: '2px solid #1b2250', borderRadius: 12, padding: 10, background: '#fffaf0' }}><strong>{t}</strong><br /><small>{d}</small></div>)}
      </div>
      <div style={{ textAlign: 'center', minHeight: 230 }}>
        <div key={i} style={fila}>
          {PASSOS[i].c.map((c, k) => <motion.span key={k} initial={{ opacity: 0, rotateY: 90 }} animate={{ opacity: 1, rotateY: 0 }} transition={{ delay: k * 0.15, duration: 0.3 }}><Carta id={c} /></motion.span>)}
        </div>
        <p>{PASSOS[i].t}</p>
        <Passos k={i} total={PASSOS.length} />
      </div>
    </>
  );
}
