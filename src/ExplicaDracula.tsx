import { motion, MotionConfig } from 'motion/react';
import { Carta, Naipe } from '../assets/dracula';
import { Resumo, usePasso } from './ExplicaResumo';
import './games/dracula/dracula.css';

const cenas = [
  { legenda: 'Cada distrito tem uma carta de cada jogador e quatro habitantes.', cartas: [{v:3,n:0},{v:5,n:2}] },
  { legenda: 'Compre uma carta e troque por uma das suas ou descarte a compra.', cartas: [{v:7,n:3},{v:4,n:1}] },
  { legenda: 'A carta descartada ativa seu poder. Depois de seis descartes, você pode chamar o fim.', cartas: [{v:1,n:0},{v:8,n:2}] },
  { legenda: 'Compare as cartas em cada distrito: o trunfo vence, depois o maior valor e a ordem dos naipes.', cartas: [{v:6,n:1},{v:8,n:0}] },
  { legenda: 'Drácula transforma habitantes; Van Helsing reduz a vida de Drácula.', cartas: [{v:8,n:0},{v:7,n:3}] },
];
export function DraculaAnimado() {
  const k = usePasso(cenas.length, 3400);
  const mini = (v:number,n:number) => <span style={{display:'inline-block',width:38}}><Carta carta={{v,n}}/></span>;
  return <MotionConfig reducedMotion="user"><Resumo k={k} total={cenas.length} legenda={cenas[k].legenda} altura={100} cartoes={[
    [mini(3,0), 'Comprar', 'Pegue uma carta e decida o que descartar.'],
    [mini(4,1), 'Poderes', 'O valor descartado determina o efeito.'],
    [<span style={{display:'inline-block',width:28,color:'#9f2532'}}><Naipe n={0}/></span>, 'Duelo', 'Trunfo, valor e ordem dos naipes decidem.'],
  ]}><motion.div key={k} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} style={{display:'flex',justifyContent:'center',gap:12}}>{cenas[k].cartas.map((c,i)=><span key={i} style={{width:58}}><Carta carta={c}/></span>)}</motion.div></Resumo></MotionConfig>;
}
