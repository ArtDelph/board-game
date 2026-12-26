import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Pato } from './games/duvido/Pato';
import './games/duvido/duvido.css';

const CENAS: [string, string][] = [
  ['10', 'Ana abre com um palpite seguro.'],
  ['40', 'Bia aumenta: cada palpite precisa ser maior que o anterior.'],
  ['90', 'Caio arrisca alto.'],
  ['Duvido!', 'Duda não acredita. Aparece a resposta...'],
  ['88', 'São 88 teclas. Caio passou da resposta e leva o pato!'],
];

export function DuvidoAnimado() {
  const k = usePasso(CENAS.length, 2800);
  const [valor, legenda] = CENAS[k];
  return (
    <Resumo k={k} total={CENAS.length} legenda={legenda} altura={150} cartoes={[
      [<b key="s" className="dv-sinal">40 ↑</b>, 'Aumentar', 'Dê um número maior que o último palpite.'],
      [<b key="d" className="dv-sinal" data-verm>Duvido!</b>, 'Duvidar', 'Acha que o último palpite já passou da resposta.'],
      [<Pato key="p" largura={62} />, 'Pato', 'Vai para quem errou. Menos patos vence.'],
    ]}>
      <strong>Quantas teclas tem um piano?</strong>
      <div className="dv-lance"><motion.b key={k} data-verm={k > 2 || undefined} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.4 }}>{valor}</motion.b></div>
      <div style={{ height: 38 }}>{k === 4 && <motion.div initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }}><Pato largura={46} /></motion.div>}</div>
    </Resumo>
  );
}
