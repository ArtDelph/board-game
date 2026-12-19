import type { CSSProperties, ReactNode } from 'react';
import { motion } from 'motion/react';
import type { AcaoId, CartaId } from '../../../games/coup/content/cartas';
import { arte, tema } from './util';

/**
 * Animacoes "de carta" (estilo Pokemon TCG Pocket / Marvel Snap / Hearthstone):
 * a carta vem ao centro com brilho holografico, efeito tematico, e volta ao lugar.
 * So reagem a eventos; nunca alteram o jogo. Coordenadas em px relativas a arena.
 */
export interface P { x: number; y: number }
export type FxCarta =
  | { t: 'declara'; carta: CartaId; acao: AcaoId; de: P; centro: P; w: number }
  | { t: 'chuva'; em: P; valor: number }
  | { t: 'duqueBloqueia'; em: P; de: P; para: P; w: number }
  | { t: 'contesta'; de: P; para: P; centro: P; w: number; carta: CartaId; verdade: boolean }
  | { t: 'perda'; em: P; centro: P; w: number; carta: CartaId };

const ease = [0.22, 1, 0.36, 1] as const;
const RAZAO = arte.tokens.razao;

/** PRNG deterministico por efeito (a mesma animacao nao "pula" em re-render). */
function rnd(seed: number) {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

/** Bloco absoluto centrado em `p` com largura `w` (altura da carta). */
const caixa = (p: P, w: number, h = w * RAZAO): CSSProperties => ({ left: p.x, top: p.y, width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2 });

function Holo({ delay = 0.2, cor = '#ffffffaa' }: { delay?: number; cor?: string }) {
  return (
    <motion.div
      className="coup-fx__holo"
      style={{ ['--holo' as string]: cor }}
      initial={{ backgroundPosition: '-120% 0' }}
      animate={{ backgroundPosition: ['-120% 0', '220% 0'] }}
      transition={{ duration: 0.9, delay, ease: 'easeInOut' }}
    />
  );
}

function Veu({ dur, pico = 0.55 }: { dur: number; pico?: number }) {
  return <motion.div className="coup-fx__tela" initial={{ opacity: 0 }} animate={{ opacity: [0, pico, pico, 0] }} transition={{ duration: dur, times: [0, 0.12, 0.85, 1] }} />;
}

function Faixa({ texto, sub, cor, delay = 0, dur = 1.6 }: { texto: string; sub?: string; cor: string; delay?: number; dur?: number }) {
  return (
    <motion.div
      className="coup-fx__faixa"
      style={{ ['--cor' as string]: cor }}
      initial={{ opacity: 0, scaleX: 0 }}
      animate={{ opacity: [0, 1, 1, 0], scaleX: [0, 1, 1, 1] }}
      transition={{ duration: dur, delay, times: [0, 0.12, 0.85, 1], ease }}
    >
      <motion.strong initial={{ scale: 2.6, opacity: 0 }} animate={{ scale: [2.6, 1, 1.04, 1], opacity: [0, 1, 1, 1] }} transition={{ duration: 0.45, delay: delay + 0.05, ease: 'easeOut' }}>
        {texto}
      </motion.strong>
      {sub && <small>{sub}</small>}
    </motion.div>
  );
}

function Particulas({ n, seed, em, raio, cor, dur = 0.9, delay = 0, s = 8, sobe = 0 }: { n: number; seed: number; em: P; raio: number; cor: string; dur?: number; delay?: number; s?: number; sobe?: number }) {
  const r = rnd(seed);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + r();
        const d = raio * (0.5 + r() * 0.7);
        return (
          <motion.span
            key={i}
            className="coup-fx__faisca"
            style={{ left: em.x, top: em.y, width: s, height: s, marginLeft: -s / 2, marginTop: -s / 2, background: cor }}
            initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d - sobe, scale: [0, 1.2, 0], opacity: [0, 1, 0], rotate: 180 }}
            transition={{ duration: dur * (0.7 + r() * 0.6), delay: delay + r() * 0.15, ease: 'easeOut' }}
          />
        );
      })}
    </>
  );
}

/* ============================== DECLARA (carta ao centro) ============================== */
const AURA: Partial<Record<CartaId, [string, string]>> = { duque: ['#9b4dff', '#ffd54a'] };

function Declara({ f }: { f: Extract<FxCarta, { t: 'declara' }> }) {
  const { CartaFrente, Moeda } = arte;
  const [c1, c2] = AURA[f.carta] ?? ['#ffffff', '#ffd54a'];
  const dx = f.de.x - f.centro.x;
  const dy = f.de.y - f.centro.y;
  const T = 2;
  return (
    <>
      <Veu dur={T} pico={0.5} />
      <motion.div
        className="coup-fx__raios"
        style={{ ...caixa(f.centro, f.w * 3.2, f.w * 3.2), ['--c1' as string]: c1, ['--c2' as string]: c2 }}
        initial={{ opacity: 0, scale: 0.3, rotate: 0 }}
        animate={{ opacity: [0, 0.9, 0.7, 0], scale: [0.3, 1, 1.05, 1.2], rotate: 50 }}
        transition={{ duration: T, times: [0, 0.2, 0.75, 1], ease: 'easeOut' }}
      />
      <motion.div
        className="coup-fx__item coup-fx__showcase"
        style={{ ...caixa(f.centro, f.w), perspective: 900 }}
        initial={{ x: dx, y: dy, scale: 0.25, rotate: -12, opacity: 0 }}
        animate={{ x: [dx, 0, 0, dx], y: [dy, 0, 0, dy], scale: [0.25, 1, 1, 0.25], rotate: [-12, 0, 0, 6], opacity: [0, 1, 1, 0] }}
        transition={{ duration: T, times: [0, 0.22, 0.78, 1], ease }}
      >
        <motion.div style={{ width: '100%', height: '100%', transformStyle: 'preserve-3d' }} initial={{ rotateY: 0, rotateX: 0 }} animate={{ rotateY: [0, -10, 8, 0], rotateX: [0, 6, -4, 0] }} transition={{ duration: 1.4, delay: 0.4, ease: 'easeInOut' }}>
          <CartaFrente id={f.carta} tamanho={f.w} tema={tema} />
          <Holo delay={0.45} />
        </motion.div>
      </motion.div>
      <Particulas n={16} seed={f.w + 7} em={f.centro} raio={f.w * 1.2} cor={c2} delay={0.4} s={7} />
      {f.carta === 'duque' &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <motion.div
            key={i}
            className="coup-fx__item"
            style={{ left: f.centro.x, top: f.centro.y, width: 26, height: 26, marginLeft: -13, marginTop: -13 }}
            initial={{ opacity: 0, x: 0, y: 0, scale: 0.3 }}
            animate={{ opacity: [0, 1, 0], x: Math.cos(i * 1.05) * f.w * 0.95, y: [0, Math.sin(i * 1.05) * f.w * 0.9 - 30, Math.sin(i * 1.05) * f.w * 0.9 + 40], scale: [0.3, 1, 0.8], rotateY: 720 }}
            transition={{ duration: 1.1, delay: 0.45 + i * 0.05, ease: 'easeOut' }}
          >
            <Moeda tamanho={26} />
          </motion.div>
        ))}
      <Faixa texto={tema.cartas[f.carta].nome} sub={tema.acoes[f.acao]} cor={c1} delay={0.35} dur={1.45} />
    </>
  );
}

/* ============================== DUQUE: chuva de moedas ============================== */
function Chuva({ f, k }: { f: Extract<FxCarta, { t: 'chuva' }>; k: number }) {
  const { Moeda } = arte;
  const r = rnd(k + 3);
  const n = 26;
  return (
    <>
      <motion.div className="coup-fx__brilho" style={{ left: f.em.x, top: f.em.y, width: 260, height: 260 }} initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: [0, 0.9, 0.6, 0], scale: [0.3, 1.2, 1.3, 1.5] }} transition={{ duration: 2.1, times: [0, 0.3, 0.7, 1] }} />
      {Array.from({ length: n }, (_, i) => {
        const x = f.em.x + (r() - 0.5) * 220;
        const y = f.em.y + (r() - 0.5) * 50;
        const top = -40 - r() * 120;
        const s = 18 + r() * 14;
        const d = r() * 0.9;
        const giro = r() > 0.5 ? 1 : -1;
        return (
          <motion.div
            key={i}
            className="coup-fx__item"
            style={{ left: 0, top: 0, width: s, height: s, marginLeft: -s / 2, marginTop: -s / 2 }}
            initial={{ x, y: top, opacity: 0 }}
            animate={{ x: [x, x, x + giro * 10, x + giro * 14], y: [top, y, y - 16 - r() * 14, y], opacity: [0, 1, 1, 0], rotate: giro * 200 }}
            transition={{ duration: 1.05, delay: d, times: [0, 0.55, 0.75, 1], ease: ['easeIn', 'easeOut', 'easeIn'] }}
          >
            <motion.div animate={{ scaleX: [1, 0.15, 1, 0.15, 1] }} transition={{ duration: 0.5, repeat: 2, ease: 'linear' }}>
              <Moeda tamanho={s} />
            </motion.div>
          </motion.div>
        );
      })}
      <Particulas n={12} seed={k + 11} em={f.em} raio={90} cor="#ffe68a" delay={0.9} dur={0.8} s={6} sobe={20} />
      <motion.div className="coup-fx__ganho" style={{ left: f.em.x, top: f.em.y }} initial={{ opacity: 0, y: 10, scale: 0.6 }} animate={{ opacity: [0, 1, 1, 0], y: [10, -40, -52, -70], scale: [0.6, 1.25, 1, 1] }} transition={{ duration: 1.6, delay: 0.7, times: [0, 0.25, 0.7, 1] }}>
        +{f.valor}
      </motion.div>
    </>
  );
}

/* ============================== DUQUE: bloqueia Ajuda Externa ============================== */
function DuqueBloqueia({ f }: { f: Extract<FxCarta, { t: 'duqueBloqueia' }> }) {
  const { CartaFrente, Moeda } = arte;
  const meio = { x: (f.de.x + f.para.x) / 2, y: (f.de.y + f.para.y) / 2 };
  return (
    <>
      <motion.div className="coup-fx__veu coup-fx__veu--duque" style={{ left: f.em.x, top: f.em.y }} initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: [0, 0.9, 0], scale: [0.3, 1.3, 1.6] }} transition={{ duration: 1.3, ease }} />
      <motion.div
        className="coup-fx__item coup-fx__showcase"
        style={caixa(f.em, f.w)}
        initial={{ opacity: 0, scale: 0.4, y: 30 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.15, 1, 0.9], y: [30, -10, -10, 0] }}
        transition={{ duration: 1.7, times: [0, 0.2, 0.8, 1], ease }}
      >
        <CartaFrente id="duque" tamanho={f.w} tema={tema} />
        <Holo delay={0.25} cor="#e7c8ffcc" />
      </motion.div>
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.div
          key={i}
          className="coup-fx__item"
          style={{ left: 0, top: 0, width: 24, height: 24, marginLeft: -12, marginTop: -12 }}
          initial={{ x: f.de.x, y: f.de.y, opacity: 0 }}
          animate={{ x: [f.de.x, meio.x + (i - 2) * 12, meio.x + (i - 2) * 30], y: [f.de.y, meio.y - 30, meio.y + 70], opacity: [0, 1, 0], rotate: (i - 2) * 90 }}
          transition={{ duration: 0.9, delay: 0.25 + i * 0.06, times: [0, 0.5, 1], ease: ['easeOut', 'easeIn'] }}
        >
          <Moeda tamanho={24} />
        </motion.div>
      ))}
      <motion.div className="coup-fx__barreira" style={{ left: meio.x, top: meio.y - 30 }} initial={{ opacity: 0, scaleY: 0.2 }} animate={{ opacity: [0, 1, 0], scaleY: [0.2, 1, 1] }} transition={{ duration: 0.7, delay: 0.55 }} />
    </>
  );
}

/* ============================== CONTESTACAO ============================== */
function raio(de: P, para: P, seed: number) {
  const r = rnd(seed);
  const n = 7;
  const nx = -(para.y - de.y);
  const ny = para.x - de.x;
  const L = Math.hypot(nx, ny) || 1;
  let d = `M${de.x} ${de.y}`;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const o = (r() - 0.5) * 40;
    d += ` L${de.x + (para.x - de.x) * t + (nx / L) * o} ${de.y + (para.y - de.y) * t + (ny / L) * o}`;
  }
  return `${d} L${para.x} ${para.y}`;
}

function Contesta({ f, k }: { f: Extract<FxCarta, { t: 'contesta' }>; k: number }) {
  const { CartaFrente, CartaVerso } = arte;
  const T = 3.2;
  const vira = 1.35;
  const d = raio(f.de, f.para, k);
  return (
    <>
      <Veu dur={T} pico={0.62} />
      <svg className="coup-fx__svg">
        <motion.path d={d} fill="none" stroke="#ff3045" strokeWidth="5" strokeLinejoin="bevel" style={{ filter: 'drop-shadow(0 0 8px #ff2030)' }} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0] }} transition={{ duration: 0.9, times: [0, 0.4, 1], ease: 'easeOut' }} />
        <motion.path d={d} fill="none" stroke="#fff" strokeWidth="1.6" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0] }} transition={{ duration: 0.9, times: [0, 0.4, 1], ease: 'easeOut' }} />
      </svg>
      <motion.div className="coup-fx__flash" style={{ left: f.para.x, top: f.para.y }} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 0.9, 0], scale: [0.4, 1.6, 2] }} transition={{ duration: 0.5, delay: 0.35 }} />
      <Faixa texto="Contesto!" sub={`${tema.cartas[f.carta].nome}?`} cor="#d61f35" delay={0.15} dur={1.2} />
      {/* carta do acusado: vira no centro */}
      <motion.div
        className="coup-fx__item coup-fx__showcase"
        style={{ ...caixa(f.centro, f.w), perspective: 900 }}
        initial={{ opacity: 0, scale: 0.6, y: 40 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 0.85], y: [40, 0, 0, 0], x: f.verdade ? 0 : [0, 0, 0, -8, 8, -6, 6, 0, 0] }}
        transition={{ duration: T - 1.05, delay: 1.05, times: f.verdade ? [0, 0.12, 0.85, 1] : undefined, ease }}
      >
        <motion.div style={{ position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d' }} initial={{ rotateY: 0 }} animate={{ rotateY: 180 }} transition={{ duration: 0.5, delay: vira, ease }}>
          <div className="coup-fx__face">
            <CartaVerso tamanho={f.w} />
          </div>
          <div className="coup-fx__face coup-fx__face--verso" style={f.verdade ? undefined : { filter: 'grayscale(.7) brightness(.7)' }}>
            <CartaFrente id={f.carta} tamanho={f.w} tema={tema} />
            {f.verdade && <Holo delay={vira + 0.4} cor="#fff4c0dd" />}
          </div>
        </motion.div>
        {!f.verdade && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="coup-fx__x">
            <motion.path d="M12 12 L88 88" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.18, delay: vira + 0.55 }} />
            <motion.path d="M88 12 L12 88" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.18, delay: vira + 0.72 }} />
          </svg>
        )}
      </motion.div>
      {f.verdade && (
        <>
          <motion.div className="coup-fx__raios" style={{ ...caixa(f.centro, f.w * 3, f.w * 3), ['--c1' as string]: '#ffd54a', ['--c2' as string]: '#fff6cf' }} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 0.85, 0], scale: [0.4, 1, 1.2], rotate: 40 }} transition={{ duration: 1.5, delay: vira + 0.4 }} />
          <Particulas n={18} seed={k + 5} em={f.centro} raio={f.w * 1.3} cor="#ffe27a" delay={vira + 0.45} s={7} />
        </>
      )}
      <Carimbo texto={f.verdade ? 'Verdade' : 'Blefe!'} cor={f.verdade ? '#1f9d55' : '#e0192f'} em={{ x: f.centro.x, y: f.centro.y + f.w * RAZAO * 0.18 }} delay={vira + 0.6} />
    </>
  );
}

function Carimbo({ texto, cor, em, delay }: { texto: string; cor: string; em: P; delay: number }) {
  return (
    <motion.div className="coup-fx__carimbo" style={{ left: em.x, top: em.y, ['--cor' as string]: cor }} initial={{ opacity: 0, scale: 3, rotate: -18 }} animate={{ opacity: [0, 1, 1, 0], scale: [3, 0.92, 1, 1], rotate: -12 }} transition={{ duration: 1.3, delay, times: [0, 0.15, 0.8, 1], ease: 'easeOut' }}>
      {texto}
    </motion.div>
  );
}

/* ============================== PERDA DE INFLUENCIA ============================== */
function Perda({ f, k }: { f: Extract<FxCarta, { t: 'perda' }>; k: number }) {
  const { CartaFrente } = arte;
  const alvo = { x: f.em.x + (f.centro.x - f.em.x) * 0.55, y: f.em.y + (f.centro.y - f.em.y) * 0.55 };
  const dx = f.em.x - alvo.x;
  const dy = f.em.y - alvo.y;
  const h = f.w * RAZAO;
  const r = rnd(k + 17);
  const queima = 0.95;
  return (
    <>
      <Veu dur={2.5} pico={0.4} />
      <motion.div
        className="coup-fx__item"
        style={{ ...caixa(alvo, f.w), perspective: 800 }}
        initial={{ x: dx, y: dy, scale: 0.4, opacity: 0 }}
        animate={{ x: [dx, 0, 0, -6, 6, -4, 4, 0, 0], y: [dy, 0, 0, 0, 0, 0, 0, 0, -20], scale: [0.4, 1, 1, 1, 1, 1, 1, 1, 0.96], opacity: [0, 1, 1, 1, 1, 1, 1, 1, 1] }}
        transition={{ duration: 2.4, times: [0, 0.16, 0.22, 0.26, 0.3, 0.34, 0.38, 0.42, 1], ease }}
      >
        <motion.div
          className="coup-fx__queima"
          style={{ ['--q' as string]: '-12%' }}
          initial={{ rotateY: 90, ['--q' as string]: '-12%' }}
          animate={{ rotateY: 0, ['--q' as string]: ['-12%', '-12%', '112%'] }}
          transition={{ rotateY: { duration: 0.35, ease }, ['--q' as string]: { duration: 2.3, times: [0, queima / 2.3, 1], ease: 'easeIn' as const } }}
        >
          <CartaFrente id={f.carta} tamanho={f.w} tema={tema} />
          <svg viewBox={`0 0 100 ${100 * RAZAO}`} className="coup-fx__racha">
            <motion.path d={`M50 0 L44 ${30 * RAZAO} L58 ${48 * RAZAO} L41 ${70 * RAZAO} L55 ${88 * RAZAO} L47 ${100 * RAZAO}`} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.5, duration: 0.25 }} />
            <motion.path d={`M58 ${48 * RAZAO} L80 ${44 * RAZAO} L100 ${52 * RAZAO}`} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.62, duration: 0.2 }} />
          </svg>
          <div className="coup-fx__borda-fogo" />
        </motion.div>
      </motion.div>
      {/* brasas e cinzas sobem enquanto queima */}
      {Array.from({ length: 22 }, (_, i) => {
        const x = alvo.x + (r() - 0.5) * f.w;
        const y0 = alvo.y + h / 2 - r() * h * 0.2;
        const t0 = queima + r() * 1.2;
        const cinza = i % 3 === 0;
        const s = cinza ? 5 + r() * 5 : 3 + r() * 4;
        return (
          <motion.span
            key={i}
            className={cinza ? 'coup-fx__cinza' : 'coup-fx__brasa'}
            style={{ left: 0, top: 0, width: s, height: s }}
            initial={{ x, y: y0, opacity: 0 }}
            animate={{ x: x + (r() - 0.5) * 60, y: y0 - h * (0.3 + t0 / 3) - 40, opacity: [0, 1, 0], rotate: r() * 360 }}
            transition={{ duration: 1 + r() * 0.6, delay: t0 - h / 600, ease: 'easeOut' }}
          />
        );
      })}
    </>
  );
}

export function CorpoCarta({ f, k }: { f: FxCarta; k: number }): ReactNode {
  switch (f.t) {
    case 'declara':
      return <Declara f={f} />;
    case 'chuva':
      return <Chuva f={f} k={k} />;
    case 'duqueBloqueia':
      return <DuqueBloqueia f={f} />;
    case 'contesta':
      return <Contesta f={f} k={k} />;
    case 'perda':
      return <Perda f={f} k={k} />;
  }
}

/** Ponto principal (fallback de movimento reduzido). */
export const pontoCarta = (f: FxCarta): P => ('em' in f ? f.em : f.t === 'declara' ? f.de : f.para);
