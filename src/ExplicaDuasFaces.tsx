import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Face } from './games/duasfaces/Carta';
import { Face as FaceVitrine } from './games/vitrine/Arte';
import { Face as FaceVira } from './games/viravira/Arte';

const fila = { display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' } as const;
const mini = { width: 52, height: 76, display: 'block', fontSize: '.65rem' } as const;

/** Cartoes de resumo e demo em 3 passos. */
function Demo({ passos, resumo, Carta = Face }: { Carta?: (p: { a: number; b: number }) => React.ReactNode; passos: { t: string; c: [number, number][] }[]; resumo: [string, string][] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(() => setI((x) => (x + 1) % passos.length), 2600); return () => clearInterval(id); }, [passos.length]);
  return (
    <>
      <div style={{ ...fila, alignItems: 'stretch', marginBottom: 10 }}>
        {resumo.map(([t, d]) => <div key={t} style={{ flex: '1 1 150px', border: '2px solid #1b2250', borderRadius: 12, padding: 10, background: '#fffaf0' }}><strong>{t}</strong><br /><small>{d}</small></div>)}
      </div>
      <div style={{ textAlign: 'center', minHeight: 130 }}>
        <motion.div key={i} style={fila} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          {passos[i].c.map(([a, b], k) => <span key={k} style={mini}><Carta a={a} b={b} /></span>)}
        </motion.div>
        <p>{passos[i].t}</p>
      </div>
    </>
  );
}

export const VitrineAnimado = () => (
  <Demo
    Carta={FaceVitrine}
    resumo={[['▲ Mostrar', 'Cartas vizinhas que superem a vitrine'], ['✋ Contratar', 'Uma ponta da vitrine vai para a sua mão'], ['↻ Lado da mão', 'Escolha uma vez, antes da rodada']]}
    passos={[
      { t: 'Vitrine na mesa: sequência 3 · 4.', c: [[3, 8], [4, 9]] },
      { t: 'Um par de 2 vence: grupo supera sequência.', c: [[2, 6], [2, 7]] },
      { t: 'Três cartas vencem qualquer conjunto de duas.', c: [[5, 1], [6, 3], [7, 10]] },
    ]}
  />
);

export const ViraViraAnimado = () => (
  <Demo
    Carta={FaceVira}
    resumo={[['▲ Baixar', 'Cartas do mesmo número'], ['＋ Somar / ✋ Pegar', 'Mexa nos conjuntos dos outros'], ['↻ Virar', 'A mão inteira muda de número']]}
    passos={[
      { t: 'Alguém tem um par de 3 na mesa.', c: [[3, 4], [3, 8]] },
      { t: 'Um par de 5 supera: os 3 voltam para o dono.', c: [[5, 7], [5, 2]] },
      { t: 'Ao voltar, viram: agora são 4 e 8.', c: [[4, 3], [8, 3]] },
    ]}
  />
);
