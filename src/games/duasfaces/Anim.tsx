import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { motion, useAnimate, useReducedMotion } from 'motion/react';

export const mola = { type: 'spring', bounce: 0, duration: 0.4 } as const;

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

/**
 * Carta jogada: sai do elemento `de` (seletor: assento ou mao de quem jogou) e desliza ate o lugar dela.
 * Le a posicao real na tela uma unica vez, ao nascer; `parado` = ja estava na mesa quando a pagina abriu.
 */
export function Voa({ de, i = 0, parado, className, children }: { de: string; i?: number; parado?: boolean; className?: string; children: ReactNode }) {
  const calmo = useReducedMotion();
  const [scope, anim] = useAnimate<HTMLSpanElement>();
  useLayoutEffect(() => {
    const el = scope.current, o = document.querySelector(de);
    if (parado || !el) return;
    const delay = i * 0.05;
    if (calmo || !o) { anim(el, { opacity: [0, 1] }, { duration: 0.2, delay }); return; }
    const a = o.getBoundingClientRect(), b = el.getBoundingClientRect();
    const z = (el.offsetWidth ? b.width / el.offsetWidth : 1) || 1; // zoom do CSS
    anim(el, {
      x: [(a.left + a.width / 2 - b.left - b.width / 2) / z, 0],
      y: [(a.top + a.height / 2 - b.top - b.height / 2) / z, 0],
      opacity: [0, 1], scale: [0.7, 1],
    }, { type: 'spring', bounce: 0, duration: 0.45, delay });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <span ref={scope} className={className} style={{ display: 'block' }}>{children}</span>;
}

/** false so no primeiro render (o que ja estava na mesa nao anima). */
export function useMontou() {
  const r = useRef(false);
  useEffect(() => { r.current = true; }, []);
  return r;
}
