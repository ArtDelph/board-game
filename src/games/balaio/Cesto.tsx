import { motion } from 'motion/react';

const FRUTAS = [[34, 40], [52, 36], [70, 40], [43, 27], [61, 26], [52, 15]];

/** Cesto que enche com as frutas em risco; tomba quando a colheita se perde. */
export function Cesto({ frutas, tombado }: { frutas: number; tombado?: boolean }) {
  const n = Math.min(FRUTAS.length, Math.ceil(frutas / 3));
  return (
    <motion.svg className="bl-cesto" viewBox="0 0 104 92" aria-hidden="true" stroke="#1b2250" strokeWidth="3" strokeLinejoin="round" initial={false} animate={{ rotate: tombado ? 68 : 0 }} transition={{ type: 'spring', bounce: 0.35, duration: 0.7 }}>
      {FRUTAS.slice(0, n).map(([x, y]) => <motion.circle key={`${x}-${y}`} cx={x} cy={y} r="10" fill="#d8432a" initial={{ cy: y - 26, opacity: 0 }} animate={{ cy: y, opacity: 1 }} />)}
      <path d="M12 44h80l-9 38q-1 6-8 6H29q-7 0-8-6z" fill="#e0a95c" />
      <path d="M17 60h70M20 74h64M36 47l4 40M52 47v40M68 47l-4 40" strokeWidth="2" />
      <rect x="6" y="38" width="92" height="11" rx="5.5" fill="#f2b632" />
    </motion.svg>
  );
}
