import { MotionConfig, motion } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { Recurso } from './games/arraial/Board';
import './games/arraial/arraial.css';

const CENAS = [
  'Ponha povoados nas pontas dos terrenos.',
  'Os dados saíram 8: o terreno de número 8 rende carta.',
  'Com as cartas, abra trilhas e funde novos povoados.',
  'Vilas e festas levam você aos 9 pontos.',
];
const casa = 'M-11 11V-2L0-13 11-2V11z';

export function ArraialAnimado() {
  const k = usePasso(CENAS.length, 3200);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k]} altura={210} cartoes={[
        [<><svg viewBox="0 0 32 32" width="40" height="40"><rect x="2" y="2" width="28" height="28" rx="6" fill="#fffdf7" stroke="#1b2250" strokeWidth="3" /><circle cx="10" cy="10" r="3" fill="#1b2250" /><circle cx="22" cy="22" r="3" fill="#1b2250" /></svg><Recurso r={2} /></>, 'Role e colha', 'O número sorteado rende para quem encosta.'],
        [<svg viewBox="-24 -20 48 40" width="60" height="50"><path d="M-20 14L20-14" stroke="#b93420" strokeWidth="6" strokeLinecap="round" /><path d={casa} fill="#b93420" stroke="#1b2250" strokeWidth="2.5" /></svg>, 'Construa e troque', 'Trilhas, povoados e vilas; troque o que sobra.'],
        [<svg viewBox="0 0 48 40" width="56" height="48"><path d="M4 8q20 14 40 0" fill="none" stroke="#1b2250" strokeWidth="2" /><path d="M8 11l8 3-6 10zM20 15h8l-4 12zM40 11l-8 3 6 10z" fill="#d8432a" stroke="#1b2250" strokeWidth="2" /></svg>, 'Some 9 pontos', 'Povoado 1, vila 3, festa 1, variedade 2.'],
      ]}>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
          <svg viewBox="0 0 160 120" width="200" height="150">
            <motion.path d="M80 10L124 35V85L80 110L36 85V35z" stroke="#1b2250" strokeWidth={3} initial={false} animate={{ fill: k === 1 ? '#f2b632' : '#f6d98a' }} />
            <circle cx={80} cy={60} r={17} fill="#fffdf7" stroke="#1b2250" strokeWidth={2} />
            <text x={80} y={66} textAnchor="middle" fontSize={18} fontWeight={800} fill="#b93420">8</text>
            <g transform="translate(36 35)"><path d={casa} fill="#b93420" stroke="#1b2250" strokeWidth={2} /></g>
            <motion.path d="M43 89L73 106" stroke="#b93420" strokeWidth={8} strokeLinecap="round" initial={false} animate={{ opacity: k >= 2 ? 1 : 0 }} />
            <motion.g initial={false} animate={{ opacity: k >= 2 ? 1 : 0 }}><g transform="translate(80 110) scale(.85)"><path d={k === 3 ? 'M-13 11V-7L-6-14 1-7H13V11z' : casa} fill="#b93420" stroke="#1b2250" strokeWidth={2} /></g></motion.g>
          </svg>
          <div className="ar-fila" style={{ minHeight: 80 }}>
            {(k === 1 || k === 2) && <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}><Recurso r={2} /></motion.div>}
          </div>
        </div>
      </Resumo>
    </MotionConfig>
  );
}
