import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { srcCarta } from './Carta';

/**
 * Movimento das cartas entre mão, pilhas, mesa e assentos.
 * Só lê a posição dos elementos na tela: nunca muda estado do jogo. A carta que voa é uma cópia
 * fixa sem clique, então não bloqueia toque nem é cortada por áreas com rolagem.
 */
type Saida = { rect: DOMRect; src: string; t: number };
const saidas = new Map<string, Saida>();
const CURVA = 'cubic-bezier(.2,.9,.25,1)';
let mesaPronta = false;

export const assento = (p: string) => `[data-assento="${p}"]`;
export const MONTE = '[data-pilha="monte"]';
const PILHA = '#pilha';

const calma = () => document.documentElement.hasAttribute('data-calma') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const pode = () => mesaPronta && !document.hidden && !calma();
const recente = (id: string) => { const s = saidas.get(id); return s && performance.now() - s.t < 400 ? s : undefined; };
const rectDe = (sel: string) => { const r = document.querySelector(sel)?.getBoundingClientRect(); return r?.width ? r : undefined; };

/** A mesa liga os voos depois da primeira montagem: recarregar a página não refaz as jogadas. */
export function useMesaPronta() {
  useEffect(() => { mesaPronta = true; return () => { mesaPronta = false; saidas.clear(); }; }, []);
}

function copia(src: string, r: DOMRect) {
  const el = document.createElement('img');
  el.src = src;
  el.alt = '';
  el.setAttribute('aria-hidden', 'true');
  el.className = 'voo-carta';
  Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.appendChild(el);
  return el;
}
const passo = (de: DOMRect, para: DOMRect, escala: number) =>
  `translate(${para.left + para.width / 2 - de.left - de.width / 2}px, ${para.top + para.height / 2 - de.top - de.height / 2}px) scale(${escala})`;

/** Traz `el` de `origem` até o lugar onde ele já está. Devolve como interromper. */
function chegar(el: HTMLElement, src: string, origem: DOMRect, atraso: number) {
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const c = copia(src, r);
  el.style.opacity = '0'; // continua clicável
  const a = c.animate(
    [{ transform: passo(r, origem, Math.min(1.5, Math.max(0.4, origem.width / r.width))) }, { transform: 'none' }],
    { duration: 420, delay: atraso, easing: CURVA, fill: 'both' },
  );
  const fim = () => { a.onfinish = null; a.cancel(); c.remove(); el.style.opacity = ''; };
  a.onfinish = fim;
  return fim;
}

/** Manda uma cópia de `src` para `para`, encolhendo até sumir. */
function partir(src: string, de: DOMRect, para: DOMRect, atraso = 0) {
  const c = copia(src, de);
  const a = c.animate(
    [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: passo(de, para, Math.min(0.45, 40 / de.width)), opacity: 0 }],
    { duration: 480, delay: atraso, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'both' },
  );
  a.onfinish = () => c.remove();
  a.oncancel = () => c.remove();
}

type OpcVoo = { id?: string; src: string; verso: boolean; de?: string; pilha?: boolean; vira?: boolean; atraso?: number };

/** Entrada, virada e registro de saída de uma carta na tela. */
export function useVoo(ref: RefObject<HTMLElement | null>, { id, src, verso, de, pilha, vira, atraso = 0 }: OpcVoo) {
  const atual = useRef(src);
  const eraVerso = useRef(verso);
  atual.current = src;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let parar: (() => void) | undefined;
    if (pode()) {
      const origem = (id ? recente(id)?.rect : undefined) ?? (de ? rectDe(de) : undefined);
      if (origem) parar = chegar(el, src, origem, atraso);
      else if (vira) girar(el, atraso);
      else if (pilha === undefined) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    }
    return () => {
      parar?.();
      const s = { rect: el.getBoundingClientRect(), src: atual.current, t: performance.now() };
      if (id) saidas.set(id, s);
      if (pilha) saidas.set(PILHA, s);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (eraVerso.current && !verso && ref.current && pode()) girar(ref.current, 0);
    eraVerso.current = verso;
  }, [verso, ref]);
}
const girar = (el: HTMLElement, delay: number) =>
  el.animate([{ transform: 'perspective(600px) rotateY(88deg)' }, { transform: 'perspective(600px) rotateY(0)' }], { duration: 300, delay, easing: CURVA, fill: 'backwards' });

/** Cartas que acabaram de sair da tela seguem para um assento. */
export function recolher(ids: string[], para: string) {
  const r = pode() ? rectDe(para) : undefined;
  if (r) ids.forEach((id, i) => { const s = recente(id); if (s) partir(s.src, s.rect, r, i * 30); });
}

/** Vaza fechada que saiu da mesa: as cartas vão para quem ganhou. */
export function useRecolheVaza(ids: string[], vencedor: string | null | undefined) {
  const ant = useRef({ ids, vencedor });
  useLayoutEffect(() => {
    const a = ant.current;
    ant.current = { ids, vencedor };
    if (a.vencedor && a.ids.length && !a.ids.some((i) => ids.includes(i))) recolher(a.ids, assento(a.vencedor));
  });
}

/** Captura (Escopa): a carta jogada passa pelas capturadas e tudo segue para quem levou. */
export function capturar(carta: string, alvos: string[], p: string) {
  if (!pode()) return;
  const fim = rectDe(assento(p));
  const alvo = alvos.map(recente).find(Boolean);
  if (!fim || !alvo) return;
  const de = recente(carta)?.rect ?? fim;
  const c = copia(srcCarta(faceSrc(carta)), alvo.rect);
  c.style.zIndex = '46';
  const a = c.animate([{ transform: passo(alvo.rect, de, 1) }, { transform: 'translate(10px,-8px)', offset: 0.75 }, { transform: 'translate(10px,-8px)' }], { duration: 520, easing: CURVA, fill: 'both' });
  const fixas = alvos.map(recente).filter((s): s is Saida => !!s).map((s) => ({ s, el: copia(s.src, s.rect) }));
  a.onfinish = () => {
    partir(c.src, c.getBoundingClientRect(), fim);
    c.remove();
    fixas.forEach(({ s, el }, i) => { partir(s.src, s.rect, fim, 0 + i * 30); el.remove(); });
  };
  a.oncancel = () => { c.remove(); fixas.forEach(({ el }) => el.remove()); };
}
const faceSrc = (c: string) => { const [naipe, valor] = c.split('_'); return { naipe, valor } as Parameters<typeof srcCarta>[0]; };

/** Mão de outro jogador cresceu: uma carta sai da pilha usada e vai até o assento. */
export function useCompraAlheia(p: string, n: number | undefined) {
  const ant = useRef(n);
  useLayoutEffect(() => {
    const a = ant.current;
    ant.current = n;
    if (n === undefined || a === undefined || n <= a || !pode()) return;
    const s = recente(PILHA);
    const de = s?.rect ?? rectDe(MONTE), para = rectDe(assento(p));
    if (de && para) partir(s?.src ?? srcCarta({ verso: true }), de, para);
  }, [n, p]);
}

/** Texto da última jogada, tirado da diferença entre dois estados. */
export function useLance<T>(estado: T, narrar: (antes: T, agora: T) => string | null | undefined) {
  const ant = useRef(estado);
  const [txt, setTxt] = useState('');
  useEffect(() => {
    if (ant.current === estado) return;
    const t = narrar(ant.current, estado);
    ant.current = estado;
    if (t) setTxt(t);
  });
  return txt;
}
