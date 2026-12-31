import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from '../../ExplicaResumo';
import { CartaAve, Comida, Dado, Ovo } from './arte';
import './wingspan.css';

const CENAS = [
  { legenda: 'Pague o alimento da carta e ponha a ave em um ambiente.', aves: ['b1'], extra: <><Comida c="i" /><Comida c="f" /></> },
  { legenda: 'Floresta: pegue dados do comedouro e ative as aves dali.', aves: ['b16'], extra: <><Dado f="i" /><Dado f="p" /><Dado f="m" /></> },
  { legenda: 'Campo: ponha ovos nos ninhos. Cada ovo vale 1 ponto e paga as colunas da direita.', aves: ['b60'], extra: <><Ovo cheio /><Ovo cheio /><Ovo cheio={false} /></> },
  { legenda: 'Alagado: compre cartas, das 3 abertas ou do baralho.', aves: ['b88', 'b92'], extra: null },
];

export function WingspanAnimado() {
  const k = usePasso(CENAS.length, 3600);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={250}
        cartoes={[[<Comida c="s" />, 'Sua vez', 'Uma ação: ave, alimento, ovos ou cartas.'], [<Ovo cheio />, 'Pontos', 'Aves, bônus, metas, ovos, guardados e cartas sob.'], [<Dado f="m" />, '4 rodadas', '8, 7, 6 e 5 turnos, cada uma com sua meta.']]}>
        <motion.div key={k} className="wg-mesa" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="wg-linha" style={{ justifyContent: 'center' }}>{CENAS[k].extra}</div>
          <div className="wg-mao">{CENAS[k].aves.map((c) => <CartaAve key={c} id={c} />)}</div>
        </motion.div>
      </Resumo>
    </MotionConfig>
  );
}
