import type { CSSProperties, ReactNode } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta, CartaBau } from '../assets/cripta';
import './games/cripta/cripta.css';

const CENAS = [
  { legenda: 'Siga o naipe aberto. O trunfo vence os outros naipes.', cartas: ['osso_9', 'osso_3', 'tocha_2'], bau: [] },
  { legenda: 'Quem vence a vaza abre até três cartas do baú.', cartas: [], bau: ['g:3:1', 'g:5:2'] },
  { legenda: 'O mesmo veneno duas vezes na rodada é choque.', cartas: ['osso_7'], bau: ['v:serpente'] },
  { legenda: 'O antídoto cobre um 7 venenoso. Ou saia antes e guarde as gemas.', cartas: ['erva_5', 'chave_7'], bau: [] },
];

// Cabe nos 50px do cartão de resumo no celular (carta 5:7).
const Mini = ({ children }: { children: ReactNode }) => <span style={{ '--cr-l': '34px' } as CSSProperties}>{children}</span>;

export function CriptaAnimado() {
  const k = usePasso(CENAS.length, 3200);
  return <MotionConfig reducedMotion="user"><Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={100}
    cartoes={[[<Mini><Carta carta="tocha_9" /></Mini>, 'Jogar', 'Siga o naipe e dispute a vaza.'], [<Mini><CartaBau carta={null} /></Mini>, 'Baú', 'Gemas ou veneno.'], [<Mini><CartaBau carta="v:aranha" /></Mini>, 'Sair', 'Guarde antes do choque.']]}>
    <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
      {CENAS[k].cartas.map((c) => <Carta key={c} carta={c} />)}{CENAS[k].bau.map((c) => <CartaBau key={c} carta={c} />)}
    </motion.div>
  </Resumo></MotionConfig>;
}
