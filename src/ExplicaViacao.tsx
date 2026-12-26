import { MotionConfig, motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Passagem } from './games/viacao/Board';
import './games/viacao/viacao.css';

const CENAS = [
  'Seu bilhete secreto: ligar duas cidades.',
  'Junte cartas da cor da linha, 2 por vez.',
  'Pague uma carta por trecho e a linha é sua.',
  'Ligou as duas cidades? O bilhete soma. Se não ligar, tira.',
];

export function ViacaoAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const trecho = (x: number) => <motion.rect key={x} x={x} y={33} width={34} height={14} rx={4} stroke="#1b2250" strokeWidth={2} initial={false} animate={{ fill: k >= 2 ? '#b93420' : '#6fa3d8' }} />;
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k]} altura={170} cartoes={[
        [<Passagem cor={1} />, 'Compre', '2 cartas da vitrine ou do monte.'],
        [<Passagem cor={6} />, 'Abra linhas', 'Uma carta por trecho; o passe livre completa.'],
        [<svg viewBox="0 0 48 32" width="56" height="38"><rect x="2" y="2" width="44" height="28" rx="5" fill="#f2b632" stroke="#1b2250" strokeWidth="3" /><path d="M10 16h28" stroke="#1b2250" strokeWidth="3" strokeDasharray="5 3" /></svg>, 'Cumpra bilhetes', 'Soma se ligar; tira se não ligar.'],
      ]}>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
          <svg viewBox="0 0 220 80" width="220" height="80">
            {[50, 90, 130].map(trecho)}
            {[[30, 'Recife'], [190, 'Natal']].map(([x, t]) => (
              <g key={t}>
                <circle cx={x as number} cy={40} r={10} fill={k === 0 || k === 3 ? '#f2b632' : '#fffdf7'} stroke="#1b2250" strokeWidth={3} />
                <text x={x as number} y={70} textAnchor="middle" fontSize={14} fontWeight={700} fill="#1b2250">{t}</text>
              </g>
            ))}
          </svg>
          <div className="vi-fila" style={{ minHeight: 80 }}>
            {(k === 1 || k === 2) && [0, 1, 2].map((i) => <motion.div key={i} initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.12 }}><Passagem cor={1} /></motion.div>)}
          </div>
        </div>
      </Resumo>
    </MotionConfig>
  );
}
