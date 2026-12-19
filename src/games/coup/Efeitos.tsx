import { useEffect, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { CartaId } from '../../../games/coup/content/cartas';
import { arte, tema } from './util';
import { CorpoCarta, pontoCarta, type FxCarta } from './EfeitosCartas';

/** Camada de efeitos: so reage a eventos (log/estado), nunca origina estado. pointer-events: none. */
export interface P { x: number; y: number }
type Base = { k: number; ms: number };
export type Fx = Base &
  (
    | { t: 'dist'; de: P; cartas: { x: number; y: number; w: number; h: number; n: number; frente: CartaId | null }[]; flip: number }
    | { t: 'moedas'; de: P; para: P; brilho: boolean }
    | { t: 'adaga'; de: P; para: P }
    | { t: 'escudo'; em: P }
    | { t: 'troca'; em: P }
    | { t: 'lupa'; de: P; para: P }
    | FxCarta
  );

const ease = [0.22, 1, 0.36, 1] as const;
const mola = { type: 'spring', duration: 0.45, bounce: 0.12 } as const;

function Voo({ de, para, delay = 0, dur = 0.7, arco = -50, s = 28, children }: { de: P; para: P; delay?: number; dur?: number; arco?: number; s?: number; children: ReactNode }) {
  return (
    <motion.div
      className="coup-fx__item"
      style={{ left: 0, top: 0, width: s, height: s, marginLeft: -s / 2, marginTop: -s / 2 }}
      initial={{ x: de.x, y: de.y, scale: 0.6, opacity: 0 }}
      animate={{ x: [de.x, (de.x + para.x) / 2, para.x], y: [de.y, (de.y + para.y) / 2 + arco, para.y], scale: [0.6, 1.15, 0.9], opacity: [0, 1, 1, 0] }}
      transition={{ default: { duration: dur, delay, ease: 'easeOut' }, opacity: { duration: dur, delay, times: [0, 0.15, 0.8, 1], ease: 'linear' } }}
    >
      {children}
    </motion.div>
  );
}

const Adaga = () => (
  <svg viewBox="0 0 48 16" width="56" height="19" style={{ filter: 'drop-shadow(0 0 6px #ff4040)' }}>
    <path d="M2 8 L30 3 L30 13 Z" fill="#e8ecf2" stroke="#6b7480" strokeWidth="1" />
    <rect x="30" y="1" width="3" height="14" fill="#d4a73a" />
    <rect x="33" y="5" width="13" height="6" rx="2" fill="#5a3818" />
  </svg>
);
const Lupa = () => (
  <svg viewBox="0 0 48 48" width="64" height="64" style={{ filter: 'drop-shadow(0 0 8px #ffd36a)' }}>
    <circle cx="19" cy="19" r="13" fill="#cfe9f2" fillOpacity="0.45" stroke="#d4a73a" strokeWidth="4" />
    <path d="M13 14 Q16 10 21 11" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <path d="M29 29 L42 42" stroke="#5a3818" strokeWidth="6" strokeLinecap="round" />
  </svg>
);
const Escudo = () => (
  <svg viewBox="0 0 24 26" width="64" height="69" style={{ filter: 'drop-shadow(0 0 10px #9fd8ff)' }}>
    <path d="M12 1 L22 5 V12 C22 18 17.500 22.500 12 25 C6.500 22.500 2 18 2 12 V5 Z" fill="#2a5a86cc" stroke="#cfe9ff" strokeWidth="1.500" />
    <path d="M12 5 V21 M6 11 H18" stroke="#cfe9ff88" strokeWidth="1" />
  </svg>
);

/** Se a animacao nao termina (aba oculta etc.), o timer garante a remocao. */
function Vida({ f, done, children }: { f: Fx; done: (k: number) => void; children: ReactNode }) {
  useEffect(() => {
    const t = setTimeout(() => done(f.k), f.ms);
    return () => clearTimeout(t);
  }, [f.k, f.ms, done]);
  return <>{children}</>;
}

function Corpo({ f, reduzido }: { f: Fx; reduzido: boolean }) {
  const { Moeda, CartaVerso, CartaFrente } = arte;
  if (f.t === 'dist') {
    return (
      <>
        {f.cartas.map((c) => (
          <motion.div
            key={c.n}
            className="coup-fx__item"
            style={{ left: 0, top: 0, width: c.w, marginLeft: -c.w / 2, marginTop: -c.h / 2, perspective: 700 }}
            initial={{ x: f.de.x, y: f.de.y, rotate: -14, scale: 0.9 }}
            animate={{ x: c.x, y: c.y, rotate: 0, scale: 1 }}
            transition={{ ...mola, delay: c.n * 0.12 }}
          >
            <motion.div
              style={{ transformStyle: 'preserve-3d', position: 'relative' }}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: c.frente ? 180 : 0 }}
              transition={{ duration: 0.45, ease, delay: f.flip }}
            >
              <div style={{ backfaceVisibility: 'hidden' }}><CartaVerso tamanho={c.w} /></div>
              {c.frente && (
                <div style={{ position: 'absolute', inset: 0, transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
                  <CartaFrente id={c.frente} tamanho={c.w} tema={tema} />
                </div>
              )}
            </motion.div>
          </motion.div>
        ))}
      </>
    );
  }
  if (reduzido) {
    const p = f.t === 'moedas' || f.t === 'adaga' ? f.para : f.t === 'lupa' ? f.para : f.t === 'escudo' || f.t === 'troca' ? f.em : pontoCarta(f);
    return <motion.div className="coup-fx__anel" style={{ left: p.x, top: p.y }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0] }} transition={{ duration: 0.6 }} />;
  }
  if (f.t === 'moedas') {
    return (
      <>
        {f.brilho && (
          <motion.div className="coup-fx__brilho" style={{ left: f.para.x, top: f.para.y }} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 0.9, 0], scale: [0.4, 1.4, 1.8] }} transition={{ duration: 0.9, delay: 0.35 }} />
        )}
        {[0, 1, 2, 3, 4].map((i) => (
          <Voo key={i} de={{ x: f.de.x + (i - 2) * 8, y: f.de.y }} para={{ x: f.para.x + (i - 2) * 6, y: f.para.y }} delay={i * 0.08} arco={f.brilho ? -90 : -40}>
            <Moeda tamanho={26} />
          </Voo>
        ))}
      </>
    );
  }
  if (f.t === 'adaga') {
    const ang = (Math.atan2(f.para.y - f.de.y, f.para.x - f.de.x) * 180) / Math.PI;
    return (
      <>
        <motion.div
          className="coup-fx__item"
          style={{ left: 0, top: 0, width: 56, height: 19, marginLeft: -28, marginTop: -10, rotate: ang }}
          initial={{ x: f.de.x, y: f.de.y, opacity: 0 }}
          animate={{ x: [f.de.x, f.para.x], y: [f.de.y, f.para.y], opacity: [0, 1, 1, 0] }}
          transition={{ default: { duration: 0.5, ease: [0.5, 0, 0.9, 0.5] }, opacity: { duration: 0.5, times: [0, 0.1, 0.9, 1] } }}
        >
          <Adaga />
        </motion.div>
        <motion.div className="coup-fx__corte" style={{ left: f.para.x, top: f.para.y }} initial={{ scaleX: 0, opacity: 0, rotate: -35 }} animate={{ scaleX: [0, 1, 1], opacity: [0, 1, 0] }} transition={{ duration: 0.55, delay: 0.45, ease: 'easeOut' }} />
        <motion.div className="coup-fx__flash" style={{ left: f.para.x, top: f.para.y }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: [0, 0.7, 0], scale: [0.6, 1.3, 1.6] }} transition={{ duration: 0.5, delay: 0.5 }} />
      </>
    );
  }
  if (f.t === 'escudo') {
    return (
      <>
        <motion.div className="coup-fx__veu" style={{ left: f.em.x, top: f.em.y }} initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: [0, 0.8, 0], scale: [0.3, 1.2, 1.5] }} transition={{ duration: 1, ease }} />
        <motion.div className="coup-fx__item" style={{ left: f.em.x, top: f.em.y, width: 64, height: 69, marginLeft: -32, marginTop: -35 }} initial={{ opacity: 0, scale: 0.4, y: -14 }} animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.1, 1, 1], y: [-14, 0, 0, 0] }} transition={{ duration: 1.1, times: [0, 0.2, 0.75, 1], ease }}>
          <Escudo />
        </motion.div>
      </>
    );
  }
  if (f.t === 'lupa') {
    return (
      <>
        <motion.div
          className="coup-fx__item"
          style={{ left: 0, top: 0, width: 64, height: 64, marginLeft: -32, marginTop: -32 }}
          initial={{ x: f.de.x, y: f.de.y, opacity: 0, scale: 0.6, rotate: -20 }}
          animate={{ x: [f.de.x, f.para.x, f.para.x + 14, f.para.x - 14, f.para.x], y: [f.de.y, f.para.y, f.para.y - 6, f.para.y + 4, f.para.y], opacity: [0, 1, 1, 1, 0], scale: [0.6, 1.3, 1.3, 1.3, 1.3], rotate: [-20, 0, 10, -10, 0] }}
          transition={{ duration: 1.7, times: [0, 0.3, 0.5, 0.75, 1], ease: 'easeInOut' }}
        >
          <Lupa />
        </motion.div>
        <motion.div className="coup-fx__veu" style={{ left: f.para.x, top: f.para.y }} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 0, 0.7, 0], scale: [0.4, 0.4, 1.1, 1.4] }} transition={{ duration: 1.7, times: [0, 0.3, 0.6, 1], ease }} />
      </>
    );
  }
  if (f.t !== 'troca') return <CorpoCarta f={f} k={f.k} />;
  return (
    <>
      {[0, 1, 2, 3].map((i) => {
        const a = (i - 1.5) * 34;
        const b = (2.5 - i) * 34;
        return (
          <motion.div key={i} className="coup-fx__item" style={{ left: f.em.x, top: f.em.y, width: 44, marginLeft: -22, marginTop: -33 }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 1, 0], x: [0, a, b, a * 0.4, 0], y: [0, -8, 8, -4, 0], rotate: [0, (i - 1.5) * 10, (1.5 - i) * 10, 0, 0] }} transition={{ duration: 1.3, ease: 'easeInOut' }}>
            <CartaVerso tamanho={44} />
          </motion.div>
        );
      })}
    </>
  );
}

export function Efeitos({ fx, done, onPular }: { fx: Fx[]; done: (k: number) => void; onPular: () => void }) {
  const reduzido = !!useReducedMotion();
  const dist = fx.some((f) => f.t === 'dist');
  return (
    <div className="coup-fx" aria-hidden="true" data-dist={dist || undefined} onPointerDown={dist ? onPular : undefined}>
      {fx.map((f) => (
        <Vida key={f.k} f={f} done={done}>
          <Corpo f={f} reduzido={reduzido} />
        </Vida>
      ))}
    </div>
  );
}
