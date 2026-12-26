import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Carta, Icone } from '../assets/jaipur';
import type { Carta as Tipo } from '../games/jaipur/game';

const Fila = ({ cartas }: { cartas: Tipo[] }) => <div style={{display:'flex',justifyContent:'center',gap:5,height:72}}>{cartas.map((c,i) => <span key={i} style={{width:48}}><Carta carta={c}/></span>)}</div>;
const CENAS: { legenda: string; cartas: Tipo[] }[] = [
  { legenda: 'Pegue uma mercadoria ou leve todos os camelos do mercado.', cartas: ['camelo','ouro','camelo','tecido'] },
  { legenda: 'Troque duas ou mais mercadorias por cartas da mão e camelos, em quantidades iguais.', cartas: ['ouro','tecido','camelo','couro'] },
  { legenda: 'Venda cartas de uma mercadoria para receber as fichas de maior valor disponíveis.', cartas: ['especiaria','especiaria','especiaria'] },
  { legenda: 'Vendas de três ou mais dão bônus; o maior rebanho vale cinco rupias.', cartas: ['camelo','camelo','camelo'] },
];
export function JaipurAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const icone = (c: Tipo) => <span style={{display:'block',width:38,height:38,color:'#a74329'}}><Icone tipo={c}/></span>;
  return <MotionConfig reducedMotion="user"><Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={80} cartoes={[[icone('tecido'),'Negociar','Pegue, troque ou reúna camelos.'],[icone('ouro'),'Vender','Venda mercadorias e receba fichas e bônus.'],[icone('camelo'),'Vencer','Some rupias; conquiste dois selos.']]}><motion.div key={k} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}><Fila cartas={CENAS[k].cartas}/></motion.div></Resumo></MotionConfig>;
}
