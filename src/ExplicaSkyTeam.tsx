import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import aviao from '../assets/skyteam/aviao.webp';
import motor from '../assets/skyteam/motor.webp';
import radio from '../assets/skyteam/radio.webp';
import trem from '../assets/skyteam/trem.webp';

const Img = ({ src }: { src: string }) => <img src={src} alt="" style={{ width: 40, height: 40 }} />;
const Dado = ({ v, cor }: { v: number; cor: string }) => <b style={{ width: 40, height: 40, borderRadius: 9, border: '2px solid #1b2250', background: cor, color: '#fff', display: 'grid', placeItems: 'center', fontSize: 20 }}>{v}</b>;
const CENAS = [
  { legenda: 'Eixo: 5 contra 4 inclina o avião 1 ponto para o lado do 5.', dados: [5, 4], img: aviao, giro: -20 },
  { legenda: 'Motores: 3 + 4 = 7. No começo do voo, avança 1 casa.', dados: [3, 4], img: motor, giro: 0 },
  { legenda: 'Rádio: um 2 tira um avião da segunda casa da rota.', dados: [2], img: radio, giro: 0 },
  { legenda: 'Trem de pouso: cada peça baixada muda a velocidade necessária para avançar.', dados: [3], img: trem, giro: 0 },
];

export function SkyTeamAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const c = CENAS[k];
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={c.legenda} altura={80} cartoes={[[<Img src={aviao} />, 'Turno', 'Um dado por vez, em silêncio.'], [<Img src={motor} />, 'Obrigatórios', 'Eixo e motores em toda rodada.'], [<Img src={trem} />, 'Pousar', 'Rota limpa, tudo baixado e nivelado.']]}>
        <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, height: 72 }}>
          <motion.img src={c.img} alt="" animate={{ rotate: c.giro }} style={{ width: 56, height: 56 }} />
          {c.dados.map((v, i) => <Dado key={i} v={v} cor={i ? '#c96a1c' : '#2f6fd0'} />)}
        </motion.div>
      </Resumo>
    </MotionConfig>
  );
}
