import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';

/** Três cidades ligadas; `f` = focos de cada uma. */
const Rede = ({ f, base }: { f: number[]; base?: boolean }) => (
  <svg viewBox="0 0 240 80" width="240" height="80">
    <path d="M40 40h160" stroke="#1b2250" strokeWidth="4" />
    {f.map((n, i) => (
      <g key={i}>
        <circle cx={40 + i * 80} cy="40" r="28" fill="#ffe08a" stroke="#1b2250" strokeWidth="3" />
        <text x={40 + i * 80} y="46" textAnchor="middle" fontSize="18" fill="#b93420">{n ? '▲'.repeat(n) : '✓'}</text>
      </g>
    ))}
    {base && <path d="M28 14l12-12 12 12z" fill="#1b2250" />}
  </svg>
);
const CENAS = [
  { legenda: 'O fogo começa espalhado: cada cidade aguenta 3 focos.', corpo: <Rede f={[1, 3, 0]} /> },
  { legenda: 'O 4º foco se alastra para as cidades vizinhas.', corpo: <Rede f={[2, 3, 1]} /> },
  { legenda: 'Gaste ações para andar até lá e apagar.', corpo: <Rede f={[2, 1, 1]} /> },
  { legenda: 'Junte 4 cartas da mesma região e entregue numa base.', corpo: <Rede f={[0, 1, 1]} base /> },
  { legenda: 'Contidas as quatro frentes, todo mundo vence junto.', corpo: <Rede f={[0, 0, 0]} base /> },
];

export function AceiroAnimado() {
  const k = usePasso(CENAS.length, 3400);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={90} cartoes={[
        [<svg viewBox="0 0 48 48" width="48"><path d="M24 4q18 20 10 34-10 12-20 0Q8 26 18 18q0 10 6 10 6-8 0-24z" fill="#d8432a" stroke="#1b2250" strokeWidth="3" /></svg>, 'Apagar', 'Cada vez são 4 ações para correr atrás do fogo.'],
        [<svg viewBox="0 0 48 48" width="48"><rect x="8" y="6" width="24" height="34" rx="4" fill="#c9e2c0" stroke="#1b2250" strokeWidth="3" /><rect x="18" y="10" width="24" height="34" rx="4" fill="#ffe08a" stroke="#1b2250" strokeWidth="3" /></svg>, 'Cartas', 'Servem para voar, abrir base e conter frentes.'],
        [<svg viewBox="0 0 48 48" width="48"><circle cx="16" cy="18" r="9" fill="#bfd6f2" stroke="#1b2250" strokeWidth="3" /><circle cx="32" cy="30" r="9" fill="#f2b632" stroke="#1b2250" strokeWidth="3" /></svg>, 'Juntos', 'Cada pessoa tem um papel com um poder próprio.'],
      ]}>
        <motion.div key={k} initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{CENAS[k].corpo}</motion.div>
      </Resumo>
    </MotionConfig>
  );
}
