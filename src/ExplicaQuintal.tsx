import { motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta } from './games/quintal/Carta';
import './games/quintal/quintal.css';
import { BARALHO, type Tipo } from '../games/quintal/cartas';

const id = (t: Tipo, k = 0) => BARALHO.findIndex((c) => c.tipo === t) + k;
const CENAS: [number[], string][] = [
  [[id('gude'), id('gato')], 'Compre 2 do monte: fique com 1 e descarte a outra.'],
  [[id('passaro'), id('passaro', 1)], 'Baixe uma dupla: vale 1 ponto e um efeito. Passarinhos dão outra vez.'],
  [[id('gude'), id('gude', 1), id('gude', 2)], 'Coleção: 2 bolinhas valem 2 pontos, 3 valem 4, 4 valem 6...'],
  [[id('gude'), id('gude', 1), id('gude', 2), id('pote-gude')], 'Com o pote, +1 por bolinha: agora são 7 pontos.'],
  [[id('gude'), id('gude', 1), id('gude', 2), id('pote-gude')], 'Com 7 já dá para encerrar: Parar, ou arriscar a Última chance.'],
];
const mini = (...ids: number[]) => <span className="qt-fila qt-mini">{ids.map((c) => <Carta key={c} id={c} />)}</span>;

export function QuintalAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <Resumo k={k} total={CENAS.length} legenda={CENAS[k][1]} altura={124} cartoes={[
      [mini(id('gato'), id('gato', 1)), 'Duplas', '1 ponto cada, e um efeito quando você baixa.'],
      [mini(id('gude'), id('pena')), 'Coleções', 'Bolinhas e penas: quanto mais, melhor.'],
      [mini(id('pote-gude'), id('vagalume')), 'Bônus', 'Potes contam um tipo; o vaga-lume, a sua cor.'],
    ]}>
      <div className="qt-fila">{CENAS[k][0].map((c, i) => <motion.div key={`${k === 4 ? 3 : k}-${c}`} initial={{ y: -24, opacity: 0, rotate: -6 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ delay: i * 0.1 }}><Carta id={c} /></motion.div>)}</div>
    </Resumo>
  );
}
