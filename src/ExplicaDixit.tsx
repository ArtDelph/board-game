import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

const urls = import.meta.glob('../assets/dixit/[0-9]*.jpeg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const img = (n: number) => urls[`../assets/dixit/${String(n).padStart(2, '0')}.jpeg`];

const CICLO = 5;
const LOOP = { duration: CICLO, repeat: Infinity, ease: 'easeInOut' as const };

/** Item que aparece/some em pontos do ciclo (times 0..1). */
export function Aparece({ de, ate = 0.92, x, children }: { de: number; ate?: number; x: number; children: ReactNode }) {
  const red = useReducedMotion();
  return (
    <motion.span className="dxd-item" style={{ left: `${x}%` }}
      initial={{ opacity: red ? 1 : 0 }}
      animate={red ? undefined : { opacity: [0, 0, 1, 1, 0], scale: [0.6, 0.6, 1, 1, 0.8], y: [-14, -14, 0, 0, 0] }}
      transition={{ ...LOOP, times: [0, de, Math.min(de + 0.08, ate), ate, 1] }}>
      {children}
    </motion.span>
  );
}
const C = ({ n }: { n: number }) => <span className="dxd-carta" style={{ backgroundImage: `url(${img(n)})` }} />;
const Pt = ({ t }: { t: string }) => <span className="ps-balao dxd-pt">{t}</span>;

const PASSOS: { titulo: string; sub: string; texto: string; palco: ReactNode }[] = [
  { titulo: 'Sua mão', sub: 'passo 1', texto: 'Cada jogador recebe 6 cartas ilustradas. Uma pessoa é a narradora da rodada.',
    palco: (<><Aparece de={0.03} x={14}><C n={1} /></Aparece><Aparece de={0.1} x={30}><C n={2} /></Aparece><Aparece de={0.17} x={46}><C n={3} /></Aparece><Aparece de={0.24} x={62}><C n={4} /></Aparece><Aparece de={0.31} x={78}><C n={5} /></Aparece></>) },
  { titulo: 'A pista', sub: 'passo 2', texto: 'O narrador escolhe uma carta e diz uma pista (palavra, frase, som…). Nem óbvia, nem obscura demais.',
    palco: (<><Aparece de={0.05} x={30}><C n={6} /></Aparece><Aparece de={0.3} x={68}><span className="ps-balao">“Saudade”</span></Aparece></>) },
  { titulo: 'Escolha', sub: 'passo 3', texto: 'Os outros escolhem, da própria mão, a carta que melhor combina com a pista. Todas são embaralhadas e reveladas.',
    palco: (<><Aparece de={0.05} x={18}><C n={7} /></Aparece><Aparece de={0.2} x={38}><C n={8} /></Aparece><Aparece de={0.35} x={58}><C n={6} /></Aparece><Aparece de={0.5} x={78}><C n={9} /></Aparece></>) },
  { titulo: 'Votação', sub: 'passo 4', texto: 'Todos, menos o narrador, votam na carta que acham ser a dele. Não vale votar na própria.',
    palco: (<><Aparece de={0.03} x={22}><C n={7} /></Aparece><Aparece de={0.03} x={50}><C n={6} /></Aparece><Aparece de={0.03} x={78}><C n={9} /></Aparece><Aparece de={0.4} x={50}><Pt t="voto" /></Aparece><Aparece de={0.55} x={78}><Pt t="voto" /></Aparece></>) },
  { titulo: 'Pontos', sub: 'passo 5', texto: 'Todos ou ninguém acertam: narrador 0, os demais +2. Senão, narrador e quem acertou +3. Cada voto na sua carta (fora o narrador) vale +1.',
    palco: (<><Aparece de={0.05} x={22}><Pt t="narrador +3" /></Aparece><Aparece de={0.3} x={55}><Pt t="acertou +3" /></Aparece><Aparece de={0.55} x={82}><Pt t="voto +1" /></Aparece></>) },
];

export function DixitAnimado() {
  return (
    <div className="pp-grade">
      {PASSOS.map((p, i) => (
        <motion.article key={p.titulo} className="pp-card" initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: i * 0.06 }}>
          <div className="pp-topo"><div><h4>{p.titulo}</h4><small>{p.sub}</small></div></div>
          <div className="pp-palco dxd-palco" aria-hidden="true">{p.palco}</div>
          <p>{p.texto}</p>
        </motion.article>
      ))}
    </div>
  );
}
