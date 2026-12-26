import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { arte } from '../assets/coroasal';

const CENAS: [string, string][] = [
  ['capa', 'Role a ficha e escolha uma poção antes de partir.'],
  ['estrada', 'Leia o trecho e escolha o caminho. Itens abrem novas escolhas.'],
  ['enguia', 'No combate, o maior total (2 dados + Habilidade) fere o outro.'],
  ['farol', 'Vença o Rei Afogado e devolva a coroa ao farol.'],
];

const Icone = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#1b2250" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

export function CoroaSalAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const img = arte(CENAS[k][0]);
  return <MotionConfig reducedMotion="user"><Resumo k={k} total={CENAS.length} legenda={CENAS[k][1]} altura={150} cartoes={[
    [<Icone d="M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01" />, 'Ficha', 'Habilidade, Energia e Sorte nos dados.'],
    [<Icone d="M12 20V11M12 11L6 4M12 11l6-7" />, 'Escolher', 'Cada escolha leva a um parágrafo.'],
    [<Icone d="M4 20l9-9M13 11l6-7v0l-1 8-5 1M5 15l4 4" />, 'Lutar', 'Quem tira mais tira 2 de Energia.'],
  ]}><motion.div key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', justifyContent: 'center' }}>{img ? <img src={img} alt="" style={{ height: 150, borderRadius: 8 }} /> : <Icone d="M4 5q4-2 8 0 4-2 8 0v14q-4-2-8 0-4-2-8 0zM12 5v14" />}</motion.div></Resumo></MotionConfig>;
}
