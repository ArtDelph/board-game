import { useEffect, useRef, type MutableRefObject } from 'react';
import { animate, motion, useAnimate, useMotionValue, useReducedMotion, useTransform } from 'motion/react';

// Efeitos visuais do Skull: apenas reagem a mudancas de G; nunca alteram o jogo.
export const mola = { type: 'spring', bounce: 0, duration: 0.35 } as const;
export const molaViva = { type: 'spring', bounce: 0.25, duration: 0.4 } as const;

/** Origem do disco que acabou de sair da minha mao (rect em px de viewport). */
export type Origem = { r: DOMRect; t: number } | null;
export type OrigemRef = MutableRefObject<Origem>;

/** Valor anterior de `v` (do render passado). */
export function useAnterior<T>(v: T) {
  const r = useRef(v);
  const ant = r.current;
  useEffect(() => { r.current = v; }, [v]);
  return ant;
}

/** Escala efetiva (CSS zoom dos containers) do elemento. */
export const escala = (el: HTMLElement) => (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1) || 1;

/** Numero da aposta: contador animado + pulso ao aumentar. */
export function Contador({ valor }: { valor: number }) {
  const reduzido = useReducedMotion();
  const mv = useMotionValue(valor);
  const txt = useTransform(mv, (x) => (Math.round(x) ? String(Math.round(x)) : '—'));
  const [scope, anim] = useAnimate<HTMLElement>();
  const ant = useAnterior(valor);
  useEffect(() => {
    if (reduzido || valor === 0) { mv.set(valor); return; }
    const c = animate(mv, valor, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
    if (valor > ant && scope.current) anim(scope.current, { scale: [1, 1.28, 1] }, { duration: 0.42, ease: 'easeOut' });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);
  return <motion.b ref={scope} style={{ display: 'inline-block' }}>{txt}</motion.b>;
}

/** Brilho que pisca uma vez quando `k` muda (k=0 nao dispara). */
export function Pulso({ k, className, delay = 0 }: { k: number; className: string; delay?: number }) {
  if (!k) return null;
  return (
    <motion.span key={k} className={className} aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }}
      transition={{ duration: 1.3, delay, times: [0, 0.25, 1], ease: 'easeOut' }} />
  );
}

/** Tremor horizontal curto (sem efeito com reduced-motion). */
export function useTremor<T extends HTMLElement>() {
  const reduzido = useReducedMotion();
  const [scope, anim] = useAnimate<T>();
  const tremer = (delay = 0) => {
    if (reduzido || !scope.current) return;
    anim(scope.current, { x: [0, -8, 8, -6, 6, -3, 0] }, { duration: 0.45, delay, ease: 'easeOut' });
  };
  return [scope, tremer] as const;
}
