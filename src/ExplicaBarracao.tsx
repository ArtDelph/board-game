import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta, Icone } from './games/barracao/Carta';
import './games/barracao/barracao.css';
import { ID } from '../games/barracao/cartas';

const cartas = (...l: string[]) => l.map((k, i) => <span key={i} style={{ display: 'grid', width: 72 }}><Carta id={ID[k]} /></span>);
const CENAS = [
  { legenda: 'Você começa com Vaquinhas e Alas.', corpo: cartas('vaquinha', 'vaquinha', 'ala') },
  { legenda: 'Primeiro as ações: a Passista compra 1 carta e devolve a ação.', corpo: cartas('passista') },
  { legenda: 'Depois compre: o dinheiro da mão entra sozinho.', corpo: cartas('vaquinha', 'rifa', 'mestresala') },
  { legenda: 'A carta nova vai para o descarte e volta quando o monte for embaralhado.', corpo: cartas('mestresala') },
  { legenda: 'No fim, só contam as notas do seu baralho.', corpo: cartas('ala', 'carro', 'abrealas') },
];

export function BarracaoAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={100} cartoes={[
        [<Icone id={ID.passista} />, 'Ações', 'Comece com 1 por vez; algumas cartas dão mais.'],
        [<Icone id={ID.rifa} />, 'Compras', 'Pague com o dinheiro da mão e melhore o baralho.'],
        [<Icone id={ID.abrealas} />, 'Notas', 'Vencem o jogo, mas ocupam lugar na mão.'],
      ]}>
        <motion.div key={k} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }} initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{CENAS[k].corpo}</motion.div>
      </Resumo>
    </MotionConfig>
  );
}
