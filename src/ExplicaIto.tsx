import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Aparece } from './ExplicaDixit';

const N = ({ t, ruim }: { t: string; ruim?: boolean }) => <span className={`ps-balao dxd-pt${ruim ? ' ps-ruim' : ''}`}>{t}</span>;

const PASSOS: { titulo: string; sub: string; texto: string; palco: ReactNode }[] = [
  { titulo: 'Seu número', sub: 'passo 1', texto: 'Cada um recebe em segredo um número de 1 a 100.',
    palco: (<><Aparece de={0.05} x={20}><N t="12" /></Aparece><Aparece de={0.2} x={50}><N t="47" /></Aparece><Aparece de={0.35} x={80}><N t="90" /></Aparece></>) },
  { titulo: 'Tema', sub: 'passo 2', texto: 'O grupo escolhe 1 de 5 temas. Ele tem uma escala: 1 = pouco, 100 = muito.',
    palco: (<><Aparece de={0.05} x={22}><N t="1 = pouco" /></Aparece><Aparece de={0.3} x={78}><N t="100 = muito" /></Aparece></>) },
  { titulo: 'A dica', sub: 'passo 3', texto: 'Dê uma dica do tema que represente seu número. Nada de números ou quantidades.',
    palco: (<><Aparece de={0.05} x={30}><N t="“Formiga”" /></Aparece><Aparece de={0.3} x={70}><N t="“Elefante”" /></Aparece></>) },
  { titulo: 'Na linha', sub: 'passo 4', texto: 'Conversem e ponham as cartas do menor para o maior. Cada um só move as próprias. Todos marcam Pronto.',
    palco: (<><Aparece de={0.05} x={20}><N t="?" /></Aparece><Aparece de={0.2} x={50}><N t="?" /></Aparece><Aparece de={0.35} x={80}><N t="?" /></Aparece></>) },
  { titulo: 'Revelação', sub: 'passo 5', texto: 'As cartas viram uma a uma. Em ordem crescente, vitória; se alguma for menor que a anterior, derrota.',
    palco: (<><Aparece de={0.05} x={20}><N t="12" /></Aparece><Aparece de={0.25} x={50}><N t="47" /></Aparece><Aparece de={0.45} x={80}><N t="90" /></Aparece></>) },
];

export function ItoAnimado() {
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
