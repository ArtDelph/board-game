import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Disco } from '../assets/skull';

const CICLO = 5;
const LOOP = { duration: CICLO, repeat: Infinity, ease: 'easeInOut' as const };
const D = ({ t }: { t: 'r' | 'c' | 'x' }) => <span className="ps-d"><Disco tipo={t} /></span>;

/** Disco que aparece/some em pontos do ciclo (times 0..1). */
function Aparece({ de, ate = 0.92, x, y = 0, children }: { de: number; ate?: number; x: number; y?: number; children: ReactNode }) {
  const red = useReducedMotion();
  return (
    <motion.span className="ps-item" style={{ left: `${x}%`, top: y }}
      initial={{ opacity: red ? 1 : 0 }}
      animate={red ? undefined : { opacity: [0, 0, 1, 1, 0], scale: [0.5, 0.5, 1, 1, 0.8], y: [-14, -14, 0, 0, 0] }}
      transition={{ ...LOOP, times: [0, de, Math.min(de + 0.08, ate), ate, 1] }}>
      {children}
    </motion.span>
  );
}

/** Disco virado que vira (rosa/caveira) no instante `em`. */
function Vira({ x, em, t }: { x: number; em: number; t: 'r' | 'c' }) {
  const red = useReducedMotion();
  return (
    <motion.span className="ps-item" style={{ left: `${x}%`, top: 0 }}
      animate={red ? undefined : { rotateY: [0, 0, 180, 180, 0] }}
      transition={{ ...LOOP, times: [0, em, em + 0.08, 0.92, 1] }}>
      <motion.span className="ps-face" animate={red ? undefined : { opacity: [1, 1, 0, 0, 1] }} transition={{ ...LOOP, times: [0, em, em + 0.04, 0.92, 1] }}><D t="x" /></motion.span>
      <motion.span className="ps-face ps-verso" animate={red ? undefined : { opacity: [0, 0, 1, 1, 0] }} transition={{ ...LOOP, times: [0, em, em + 0.04, 0.92, 1] }}><D t={t} /></motion.span>
    </motion.span>
  );
}

const PASSOS: { titulo: string; sub: string; texto: string; palco: ReactNode }[] = [
  {
    titulo: 'Seus discos', sub: 'passo 1',
    texto: 'Cada jogador tem 4 discos: 3 rosas e 1 caveira. Todos começam pondo 1 disco virado para baixo.',
    palco: (<><Aparece de={0.05} x={14}><D t="r" /></Aparece><Aparece de={0.12} x={30}><D t="r" /></Aparece><Aparece de={0.19} x={46}><D t="r" /></Aparece><Aparece de={0.26} x={62}><D t="c" /></Aparece><Aparece de={0.5} x={82}><D t="x" /></Aparece></>),
  },
  {
    titulo: 'Sua vez', sub: 'passo 2',
    texto: 'Ponha mais um disco na sua pilha ou faça uma aposta. Blefe: a caveira pode ficar por baixo ou por cima.',
    palco: (<><Aparece de={0.02} x={30}><D t="x" /></Aparece><Aparece de={0.25} x={30} y={-0}><D t="x" /></Aparece><Aparece de={0.5} x={70}><span className="ps-balao">Aposto 2!</span></Aparece></>),
  },
  {
    titulo: 'Apostas', sub: 'passo 3',
    texto: 'A aposta é quantas rosas você consegue revelar, somando todas as pilhas. Os outros aumentam ou passam; quem fica por último é o desafiante.',
    palco: (<><Aparece de={0.05} ate={0.3} x={22}><span className="ps-balao">2</span></Aparece><Aparece de={0.3} ate={0.55} x={50}><span className="ps-balao">3</span></Aparece><Aparece de={0.55} ate={0.8} x={78}><span className="ps-balao">passo</span></Aparece></>),
  },
  {
    titulo: 'Revelando', sub: 'passo 4',
    texto: 'O desafiante revela primeiro os próprios discos, depois os do topo das pilhas que escolher.',
    palco: (<><Vira x={20} em={0.2} t="r" /><Vira x={50} em={0.4} t="r" /><Vira x={80} em={0.6} t="r" /></>),
  },
  {
    titulo: 'Rosas ou caveira', sub: 'passo 5',
    texto: 'Só rosas até a aposta: +1 ponto. Achou caveira: perde um disco. Ganha quem fizer 2 pontos, ou o último com discos.',
    palco: (<><Vira x={22} em={0.2} t="r" /><Vira x={50} em={0.4} t="c" /><Aparece de={0.62} x={80}><span className="ps-balao ps-ruim">−1 disco</span></Aparece></>),
  },
];

export function SkullAnimado() {
  return (
    <div className="pp-grade">
      {PASSOS.map((p, i) => (
        <motion.article key={p.titulo} className="pp-card" initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: i * 0.06 }}>
          <div className="pp-topo"><div><h4>{p.titulo}</h4><small>{p.sub}</small></div></div>
          <div className="pp-palco ps-palco" aria-hidden="true">{p.palco}</div>
          <p>{p.texto}</p>
        </motion.article>
      ))}
    </div>
  );
}
