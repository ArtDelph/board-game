import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'motion/react';

export const mola = { type: 'spring', stiffness: 360, damping: 30 } as const;

/** Carta que chega: cai de cima (distribuicao em cascata) e desliza quando a mao muda. So movimento. */
export function Chega({ i = 0, de = -60, className, children }: { i?: number; de?: number; className?: string; children: ReactNode }) {
  return (
    <motion.span layout="position" className={className} initial={{ opacity: 0, y: de, rotate: -8 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...mola, delay: i * 0.05, layout: mola }}>
      {children}
    </motion.span>
  );
}

/** Meia-volta quando o numero de cima muda (virar a mao). Nao gira na primeira exibicao. */
export function Giro({ v, children }: { v: number; children: ReactNode }) {
  const montou = useRef(false);
  useEffect(() => { montou.current = true; }, []);
  return (
    <motion.span key={v} style={{ display: 'block', width: '100%', height: '100%' }} initial={montou.current ? { rotate: -180 } : false} animate={{ rotate: 0 }} transition={mola}>
      {children}
    </motion.span>
  );
}

/** Pulo curto quando um valor (pontos, fichas, vez) muda. */
export function Pulo({ v, className, title, children }: { v: string | number; className?: string; title?: string; children: ReactNode }) {
  return (
    <motion.span key={v} className={className} title={title} style={{ display: 'inline-block' }} initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={mola}>
      {children}
    </motion.span>
  );
}
