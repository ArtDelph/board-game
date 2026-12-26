import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta } from './games/ultima/Carta';
import './games/ultima/ultima.css';

const CENAS: [string[], string][] = [
  [['mar_5_0', 'mar_8_0'], 'Mesma cor serve...'],
  [['mar_8_0', 'folha_8_0'], '...e mesmo número ou símbolo também.'],
  [['folha_pula_0', 'folha_+2_0', 'folha_vira_0'], 'Cancela pula o próximo, +2 faz comprar, Volta inverte o sentido.'],
  [['x_cor_0', 'x_+4_0'], 'Curingas entram sempre e escolhem a cor.'],
  [['pimenta_3_0'], 'Sobrou uma? Aperte "Última!" antes que cobrem 2 cartas.'],
];
const par = (...cs: string[]) => <span className="ul-par">{cs.map((c) => <Carta key={c} c={c} />)}</span>;

export function UltimaAnimado() {
  const k = usePasso(CENAS.length, 3200);
  return (
    <Resumo k={k} total={CENAS.length} legenda={CENAS[k][1]} altura={122} cartoes={[
      [par('mar_5_0', 'mar_8_0'), 'Combine', 'Mesma cor, número ou símbolo.'],
      [par('?'), 'Sem jogada?', 'Compre. Se a carta servir, já pode jogar.'],
      [par('pimenta_3_0'), 'Falta uma', 'Aperte "Última!" ou compre 2.'],
    ]}>
      <ul className="ul-mao">{CENAS[k][0].map((c, i) => <motion.li key={`${k}-${c}`} initial={{ x: 40, rotate: 10, opacity: 0 }} animate={{ x: 0, rotate: 0, opacity: 1 }} transition={{ delay: i * 0.3 }}><Carta c={c} /></motion.li>)}</ul>
    </Resumo>
  );
}
