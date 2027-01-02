import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { playSom } from '../coup/som';
import clarao from '../../../assets/efeitos/clarao.webp';
import impacto from '../../../assets/efeitos/impacto.webp';
import ricochete from '../../../assets/efeitos/ricochete.webp';
import type { LanceVisual } from './tipos';
import './efeitos.css';

type Ponto = { x: number; y: number };
type Cena = { l: LanceVisual; ms: number; de: Ponto | null; alvo: Ponto | null };

const MS = { carta: 1600, tiro: 800, desvio: 950, dano: 950 };
const SOM = { carta: 'palco', tiro: 'tiro', desvio: 'ricochete', dano: 'impacto' } as const;
/** Folga para mostrar toda carta jogada; so corta o atraso de quem volta de uma queda. */
const MAX_FILA = 20;
/** Faixa de cima livre para os botoes fixos e o aviso "Sua vez!". */
const TOPO = 124;

const ritmo = (restam: number) => (restam > 5 ? 0.45 : restam > 2 ? 0.7 : 1);
const acharAssento = (id?: string) => (id === undefined ? null : document.querySelector<HTMLElement>(`[data-assento="${id}"]`));

/** Centro do assento, sempre dentro da tela. Navegador antigo mede sem contar o `zoom` do CSS. */
function centro(el: HTMLElement | null): Ponto | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  let z = 1;
  const mede = 'currentCSSZoom' in (el as object);
  if (!mede) for (let p: HTMLElement | null = el; p; p = p.parentElement) z *= parseFloat(getComputedStyle(p).getPropertyValue('zoom')) || 1;
  const preso = (v: number, max: number) => Math.max(48, Math.min(max - 48, v));
  return { x: preso((r.left + r.width / 2) * z, window.innerWidth), y: preso((r.top + r.height / 2) * z, window.innerHeight) };
}

/** Toca os lances em ordem, um por vez. So le o estado; nunca segura a partida. */
export function Palco({ lances }: { lances: LanceVisual[] }) {
  const ultimo = lances.length ? lances[lances.length - 1].n : 0;
  const visto = useRef(ultimo);
  const fila = useRef<LanceVisual[]>([]);
  const timer = useRef(0);
  const [cena, setCena] = useState<Cena | null>(null);
  const calmo = !!useReducedMotion();

  const proximo = () => {
    clearTimeout(timer.current);
    // aba escondida: nada de tocar tudo atrasado na volta
    if (document.visibilityState === 'hidden') fila.current = [];
    const l = fila.current.shift();
    if (!l) { timer.current = 0; setCena(null); return; }
    const ms = MS[l.t] * ritmo(fila.current.length);
    const alvo = acharAssento(l.alvo);
    setCena({ l, ms, de: centro(acharAssento(l.de)), alvo: centro(alvo) });
    playSom(SOM[l.t]);
    if (l.t === 'dano' && !calmo) alvo?.animate?.([0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'ease-out' });
    timer.current = window.setTimeout(proximo, ms);
  };
  const apressar = () => { clearTimeout(timer.current); timer.current = window.setTimeout(proximo, 800); };

  useEffect(() => {
    const novos = lances.filter((l) => l.n > visto.current);
    visto.current = ultimo;
    if (!novos.length) return;
    fila.current = [...fila.current, ...novos].slice(-MAX_FILA);
    if (!timer.current) proximo();
  }, [ultimo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // o primeiro tiro nao espera o download do desenho
    for (const src of [clarao, impacto, ricochete]) new Image().src = src;
    return () => { clearTimeout(timer.current); timer.current = 0; };
  }, []);

  if (typeof document === 'undefined' || document.body?.nodeType !== 1) return null; // render sem tela (testes)
  return createPortal(
    <div className="pl-camada" aria-hidden="true">
      <AnimatePresence>{cena?.l.t === 'carta' && <Destaque key={cena.l.n} cena={cena} calmo={calmo} pular={proximo} apressar={apressar} />}</AnimatePresence>
      {cena && cena.l.t !== 'carta' && <Golpe key={cena.l.n} cena={cena} />}
    </div>,
    document.body,
  );
}

/** Carta grande: nasce no assento de quem jogou e sai em direcao ao alvo. */
function Destaque({ cena: { l, de, alvo }, calmo, pular, apressar }: { cena: Cena; calmo: boolean; pular: () => void; apressar: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [saindo, setSaindo] = useState(false);
  // Cabe entre o topo e o painel de resposta ([data-urgente]); se nem encolhida couber, fica menos tempo.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const painel = [...document.querySelectorAll<HTMLElement>('[data-urgente]')].map((p) => p.getBoundingClientRect().top).filter((y) => y > TOPO);
    const fim = Math.min(window.innerHeight - 16, ...painel.map((y) => y - 12));
    const escala = Math.max(0.5, Math.min(1, (fim - TOPO) / (el.offsetHeight || 1)));
    const meio = Math.max(TOPO + (el.offsetHeight * escala) / 2, (TOPO + fim) / 2);
    el.style.transform = `translate(-50%,-50%) translateY(${Math.round(meio)}px) scale(${escala})`;
    if (painel.length && el.offsetHeight * escala > fim - TOPO + 1) apressar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rumo = (p: Ponto | null, k: number) => (p ? { x: (p.x - window.innerWidth / 2) * k, y: (p.y - window.innerHeight / 2) * k } : { x: 0, y: 24 });
  return (
    <div ref={ref} className="pl-lugar">
      <motion.div className="pl-carta" style={{ pointerEvents: saindo ? 'none' : 'auto' }} onClick={() => { if (!saindo) { setSaindo(true); pular(); } }}
        initial={calmo ? { opacity: 0 } : { opacity: 0, scale: 0.3, ...rumo(de, 0.8) }}
        animate={calmo ? { opacity: 1 } : { opacity: 1, scale: 1, x: 0, y: 0 }}
        exit={calmo ? { opacity: 0, transition: { duration: 0.15 } } : { opacity: 0, scale: 0.45, ...rumo(alvo, 0.5), transition: { duration: 0.2, ease: 'easeIn' } }}
        transition={calmo ? { duration: 0.2 } : { type: 'spring', bounce: 0, duration: 0.42, opacity: { duration: 0.15 } }}>
        {l.legenda && <p className="pl-quem">{l.legenda}</p>}
        {l.img && <img src={l.img} alt="" />}
        {l.titulo && <h3>{l.titulo}</h3>}
        {l.texto && <p className="pl-efeito">{l.texto}</p>}
      </motion.div>
    </div>
  );
}

const Estrela = ({ cls }: { cls: string }) => (
  <svg className={cls} viewBox="-50 -50 100 100"><path d="M0-48 10-20 32-36 24-11 48-6 26 8 36 32 12 24 2 48-9 24-32 36-24 11-48 8-25-7-36-32-11-22Z" /></svg>
);

/** Tiro, desvio e dano: so CSS (transform/opacity), com a duracao do lance em --t. */
function Golpe({ cena: { l, ms, de, alvo } }: { cena: Cena }) {
  const meio = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const b = alvo ?? meio;
  const a = de ?? (l.t === 'tiro' ? meio : { x: b.x, y: b.y - 1 });
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const em = (p: Ponto, giro = 0): CSSProperties => ({ transform: `translate(${p.x}px,${p.y}px) rotate(${giro}deg)` });
  const tempo = { '--t': `${ms}ms`, '--d': `${dist}px` } as CSSProperties;
  return (
    <div style={tempo}>
      {l.t === 'tiro' && <>
        <div className="pl-ponto pl-voo" style={em(a, ang)}><i className="pl-rastro" style={{ width: dist }} /><i className="pl-bala" /></div>
        <div className="pl-ponto" style={em(a, ang)}><img className="pl-clarao" src={clarao} alt="" /></div>
        <div className="pl-ponto" style={em(b)}><i className="pl-anel" /><Estrela cls="pl-faisca" /></div>
      </>}
      {l.t === 'desvio' && <>
        {/* no desenho a bala vem da esquerda: espelha quando o tiro vem da direita */}
        <div className="pl-ponto" style={{ transform: `translate(${b.x}px,${b.y}px) scaleX(${b.x < a.x ? -1 : 1})` }}><img className="pl-ricochete" src={ricochete} alt="" /></div>
        <div className="pl-ponto" style={em(b)}><b className="pl-selo">{l.texto ?? 'Errou!'}</b></div>
      </>}
      {l.t === 'dano' && <div className="pl-ponto" style={em(b)}><i className="pl-anel pl-anel--ja" /><img className="pl-baque" src={impacto} alt="" /><b className="pl-perda">{l.texto ?? '-1'}</b></div>}
    </div>
  );
}
