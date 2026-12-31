import type { ReactNode } from 'react';
import { motion, MotionConfig } from 'motion/react';
import "./catan.css";
import { Resumo, usePasso } from '../../ExplicaResumo';
import { COR_TERRENO, Custo, Icone } from './arte';
import { CUSTOS } from '../../../games/catan/estado';

const Hex = ({ t, n }: { t: string; n?: number }) => (
  <svg width="56" height="62" viewBox="-28 -31 56 62" aria-hidden="true">
    <path d="M0-30 26-15V15L0 30-26 15V-15Z" fill={COR_TERRENO[t]} stroke="#1b2250" strokeWidth="2" />
    {n && <><circle r="12" fill="#fffdf7" /><text textAnchor="middle" y="5" fontSize="13" fontWeight="800" fill="#1b2250">{n}</text></>}
  </svg>
);
const Linha = ({ children }: { children: ReactNode }) => <div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center', height: 80, fontWeight: 700 }}>{children}</div>;

const CENAS = [
  { legenda: 'Os dados decidem quais terrenos produzem. Vila ganha 1, cidade ganha 2.', palco: <Linha><Hex t="mata" n={8} /><motion.span animate={{ x: [0, 16, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>→</motion.span><Icone r="madeira" s={34} /><Icone r="madeira" s={34} /></Linha> },
  { legenda: 'Com os recursos, abra estradas e funde novas vilas.', palco: <Linha><Custo c={CUSTOS.vila} /><span>→ 🏠 +1</span></Linha> },
  { legenda: 'No 7, a onça trava um terreno e você toma uma carta.', palco: <Linha><Hex t="roca" n={6} /><motion.span initial={{ x: -30 }} animate={{ x: 0 }} style={{ fontSize: 30 }}>🐆</motion.span></Linha> },
  { legenda: 'Primeiro a 10 pontos vence.', palco: <Linha><motion.span initial={{ scale: 0.6 }} animate={{ scale: 1.2 }} style={{ fontSize: 26, color: '#d8432a' }}>10 PV</motion.span></Linha> },
];

export function SesmariaAnimado() {
  const k = usePasso(CENAS.length, 3200);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={86} cartoes={[
        [<span style={{ fontSize: 30 }}>🎲</span>, 'A vez', 'Dados, troca e construção.'],
        [<Custo c={CUSTOS.estrada} />, 'Estrada', 'Liga sua rede. 5+ seguidas: Maior Caminho.'],
        [<Custo c={CUSTOS.vila} />, 'Vila', '1 ponto.'],
        [<Custo c={CUSTOS.cidade} />, 'Cidade', '2 pontos; produz o dobro.'],
        [<Custo c={CUSTOS.carta} />, 'Carta', 'Vaqueiro, progresso ou marco.'],
      ]}>
        <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{CENAS[k].palco}</motion.div>
      </Resumo>
    </MotionConfig>
  );
}
