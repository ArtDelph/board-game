import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from '../../ExplicaResumo';
import { CARTAS, type Ficha } from '../../../games/flamecraftduals/dados';
import { CartaLoja, FichaSolta, Padrao } from './Pecas';
import './fcd.css';

const CENAS: { legenda: string; fichas: Ficha[] }[] = [
  { legenda: 'Puxe um dragão do saco e coloque-o numa casa ou sobre uma pilha.', fichas: ['pao'] },
  { legenda: 'Ative o poder: o Pão puxa outro, o Cristal escolhe entre 3, o Ferro empurra vizinhos.', fichas: ['pao', 'cristal', 'ferro'] },
  { legenda: 'Dragão duplo usa um dos poderes e vale um dos dois ofícios ao pontuar.', fichas: ['cristal.ferro', 'pocao.planta'] },
  { legenda: 'Formou o desenho da carta, em qualquer rotação? Abra a loja e ganhe os corações.', fichas: ['pao', 'pao', 'cristal'] },
];

export function FlamecraftdualsAnimado() {
  const k = usePasso(CENAS.length, 3200);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={k === 3 ? 230 : 80}
        cartoes={[[<FichaSolta ficha="planta" tam={38} />, 'Turno', 'Puxar, colocar, ativar, pontuar e completar a mão.'], [<span style={{ display: 'block', width: 52 }}><Padrao forma="triangulo" icones={['carne', 'carne', 'pocao']} /></span>, 'Cartas', 'O desenho mostra quais vizinhos juntar.'], [<FichaSolta ficha="carne.pao" tam={38} />, 'Vencer', 'Mais corações: cartas e moedas guardadas.']]}>
        <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center' }}>
          {CENAS[k].fichas.map((f, i) => <FichaSolta key={i} ficha={f} />)}
          {k === 3 && <CartaLoja carta={CARTAS.find((c) => c.id === 'pao0')!} />}
        </motion.div>
      </Resumo>
    </MotionConfig>
  );
}
