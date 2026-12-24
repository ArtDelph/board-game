import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Aparece } from './ExplicaDixit';

const urls = import.meta.glob('../assets/saboteur/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const C = ({ n }: { n: string }) => <span className="dxd-carta" style={{ backgroundImage: `url(${urls[`../assets/saboteur/${n}.jpg`]})` }} />;

const PASSOS: { titulo: string; sub: string; texto: string; palco: ReactNode }[] = [
  { titulo: 'Seu papel', sub: 'passo 1', texto: 'Em segredo, você é minerador ou saboteiro. Não revele.',
    palco: (<><Aparece de={0.05} x={30}><C n="papel-minerador" /></Aparece><Aparece de={0.25} x={70}><C n="papel-saboteiro" /></Aparece></>) },
  { titulo: 'Caminho', sub: 'passo 2', texto: 'Na sua vez, jogue uma carta (ou descarte) e compre outra. Caminhos ligam ao início, com as passagens combinando.',
    palco: (<><Aparece de={0.03} x={16}><C n="inicio" /></Aparece><Aparece de={0.2} x={36}><C n="cam-retaH" /></Aparece><Aparece de={0.37} x={56}><C n="cam-cruz" /></Aparece><Aparece de={0.54} x={76}><C n="meta-ouro" /></Aparece></>) },
  { titulo: 'Ferramentas', sub: 'passo 3', texto: 'Quebre a picareta, lanterna ou carrinho de alguém: ele não coloca caminho até consertar.',
    palco: (<><Aparece de={0.05} ate={0.5} x={30}><C n="acao-q-pica" /></Aparece><Aparece de={0.5} x={70}><C n="acao-c-pica" /></Aparece></>) },
  { titulo: 'Desabamento e mapa', sub: 'passo 4', texto: 'Desabamento remove um caminho (menos o início). O mapa espia uma das 3 cartas de destino.',
    palco: (<><Aparece de={0.05} x={30}><C n="acao-desaba" /></Aparece><Aparece de={0.3} x={70}><C n="acao-mapa" /></Aparece></>) },
  { titulo: 'Ouro', sub: 'passo 5', texto: 'Se o ouro for alcançado, mineradores dividem as pepitas. Se acabarem as cartas, os saboteiros ganham.',
    palco: (<><Aparece de={0.05} x={30}><C n="ouro-3" /></Aparece><Aparece de={0.3} x={70}><C n="ouro-2" /></Aparece></>) },
];

export function SaboteurAnimado() {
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
