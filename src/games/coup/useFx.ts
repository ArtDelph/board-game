import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { CoupState } from '../../../games/coup/game';
import { personagemDaAcao } from '../../../games/coup/content/cartas';
import type { Fx, P } from './Efeitos';
import { playSom } from './som';
import type { EventoLog } from './useLog';

type Medida = P & { w: number; h: number };
const medir = (el: Element | null, a: DOMRect): Medida | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - a.left, y: r.top + r.height / 2 - a.top, w: r.width, h: r.height };
};
type SemId = Fx extends infer F ? (F extends Fx ? Omit<F, 'k'> : never) : never;

/** Efeitos derivados de eventos do log/estado; nunca alteram o jogo. `inicio`: partida recem-comecada (distribui as cartas). */
export function useFx(arena: RefObject<HTMLElement | null>, G: CoupState, eu: string | null, ids: string[], inicio: boolean) {
  const [fx, setFx] = useState<Fx[]>([]);
  const [dist, setDist] = useState(inicio);
  const seq = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const Gref = useRef(G);
  Gref.current = G;

  const push = useCallback((f: SemId) => setFx((l) => [...l.slice(-7), { ...f, k: seq.current++ } as Fx]), []);
  const done = useCallback((k: number) => setFx((l) => l.filter((f) => f.k !== k)), []);
  const fim = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setDist(false);
    setFx((l) => l.filter((f) => f.t !== 'dist'));
  }, []);

  useLayoutEffect(() => {
    if (!dist) return;
    const el = arena.current;
    const a = el?.getBoundingClientRect();
    const deck = el && a ? medir(el.querySelector('.coup-pilha--corte .coup-pilha__cartas'), a) : null;
    if (!el || !a || !deck) return fim();
    const cartas: Extract<Fx, { t: 'dist' }>['cartas'] = [];
    let n = 0;
    for (let i = 0; i < 2; i++) {
      for (const id of ids) {
        const m = medir(el.querySelector(`[data-jogador="${id}"] .coup-carta[data-indice="${i}"]`), a);
        if (m) cartas.push({ x: m.x, y: m.y, w: m.w, h: m.h, n: n++, frente: id === eu ? (Gref.current.jogadores[id]?.cartas[i]?.id ?? null) : null });
      }
    }
    if (!cartas.length) return fim();
    const flip = (cartas.length - 1) * 0.12 + 0.65;
    const ms = (flip + 0.45 + 0.5) * 1000;
    seq.current++;
    setFx((l) => [...l.filter((f) => f.t !== 'dist'), { t: 'dist', k: seq.current, ms, de: { x: deck.x, y: deck.y }, cartas, flip }]);
    timers.current = cartas.map((c) => setTimeout(() => playSom('distribuir'), 120 * c.n + 150));
    timers.current.push(setTimeout(() => playSom('virar'), flip * 1000), setTimeout(fim, ms));
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
    // so no mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onEvento = useCallback(
    (e: EventoLog) => {
      if (e.t === 'turno') return playSom('turno');
      const el = arena.current;
      const a = el?.getBoundingClientRect();
      if (!el || !a) return;
      const seat = (id: string) => medir(el.querySelector(`[data-jogador="${id}"] .coup-cartas`), a);
      const tesouro = () => medir(el.querySelector('.coup-pilha--tesouro'), a);
      const centro = () => medir(el.querySelector('.coup-pilha--corte'), a);
      const W = Math.max(70, Math.min(130, a.width * 0.1));
      if (e.t === 'acao') {
        const ator = seat(e.ator);
        const alvo = e.alvo ? seat(e.alvo) : null;
        const c = centro();
        const carta = personagemDaAcao(e.acao);
        if (carta && ator && c) push({ t: 'declara', ms: 2200, carta, acao: e.acao, de: ator, centro: c, w: W });
        if (e.acao === 'taxar') {
          if (ator) {
            playSom('moedasChuva');
            push({ t: 'chuva', ms: 2200, em: ator, valor: 3 });
          }
        } else if (e.acao === 'assassinar') {
          playSom('adaga');
          if (ator && alvo) push({ t: 'adaga', ms: 1200, de: ator, para: alvo });
        } else if (e.acao === 'extorquir') {
          playSom('moeda');
          if (ator && alvo) push({ t: 'moedas', ms: 1400, de: alvo, para: ator, brilho: false });
        } else if (e.acao === 'examinar') {
          playSom('virar');
          if (ator && alvo) push({ t: 'lupa', ms: 1800, de: ator, para: alvo });
        } else if (e.acao === 'desordem') {
          playSom('virar');
          if (ator && alvo) push({ t: 'lupa', ms: 1800, de: ator, para: alvo });
          if (c) push({ t: 'troca', ms: 1400, em: c });
        } else if (e.acao === 'cooperacao') {
          playSom('moedasChuva');
          if (ator) push({ t: 'chuva', ms: 2200, em: ator, valor: 3 });
          if (ator && alvo) push({ t: 'moedas', ms: 1400, de: ator, para: alvo, brilho: false });
        } else if (e.acao === 'dividendos') {
          playSom('moedasChuva');
          if (ator) push({ t: 'chuva', ms: 2200, em: ator, valor: 4 });
        } else if (e.acao === 'redistribuicao') {
          playSom('moeda');
          const r = Gref.current.pendente?.redistribuicao;
          const de = r && seat(r.doador);
          const para = r && seat(r.receptor);
          if (de && para) push({ t: 'moedas', ms: 1600, de, para, brilho: true });
        } else if (e.acao === 'conversao' || e.acao === 'corrupcao' || e.acao === 'subverter') {
          playSom('moeda');
          const asilo = medir(el.querySelector('.coup-asilo'), a);
          const t = tesouro();
          if (e.acao === 'corrupcao') {
            if (ator && asilo) push({ t: 'moedas', ms: 1600, de: asilo, para: ator, brilho: true });
          } else if (e.acao === 'conversao') {
            const dest = asilo ?? t;
            if (ator && dest) push({ t: 'moedas', ms: 1400, de: ator, para: dest, brilho: false });
          } else if (ator && t) {
            push({ t: 'moedas', ms: 1400, de: ator, para: t, brilho: false });
            if (c) push({ t: 'troca', ms: 1400, em: c });
          }
        } else if (e.acao === 'trocar' || e.acao === 'trocarInq') {
          playSom('virar');
          if (c) push({ t: 'troca', ms: 1400, em: c });
        }
      } else if (e.t === 'examinou') {
        const s = seat(e.alvo);
        if (e.trocou && s) {
          playSom('virar');
          push({ t: 'troca', ms: 1400, em: s });
        }
      } else if (e.t === 'bloqueio') {
        playSom('bloqueio');
        const s = seat(e.quem);
        const de = seat(e.ator);
        if (s && de && e.carta === 'duque') {
          playSom('duqueRevela');
          push({ t: 'duqueBloqueia', ms: 1500, em: s, de, para: s, w: W });
        } else if (s) push({ t: 'escudo', ms: 1200, em: s });
      } else if (e.t === 'contestar') {
        playSom('contestar');
        const de = seat(e.quem);
        const para = seat(e.acusado);
        const c = centro();
        if (de && para && c) {
          push({ t: 'contesta', ms: 3400, de, para, centro: c, w: W, carta: e.carta, verdade: e.verdade });
          timers.current.push(setTimeout(() => playSom('tensao'), 200), setTimeout(() => playSom(e.verdade ? 'verdade' : 'mentira'), 1350));
        }
      } else if (e.t === 'perda') {
        playSom('perder');
        const s = seat(e.jogador);
        const c = centro();
        if (s && c) {
          push({ t: 'perda', ms: 2500, em: s, centro: c, w: W, carta: e.carta });
          timers.current.push(setTimeout(() => playSom('queimar'), 900));
        }
      }
    },
    [arena, push],
  );

  return { fx, done, dist, pular: fim, onEvento };
}
