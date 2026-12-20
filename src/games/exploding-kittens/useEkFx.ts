import { useEffect, useRef } from 'react';
import type { EkState } from '../../../games/exploding-kittens/game';
import { def } from '../../../games/exploding-kittens/cartas';
import './exploding-kittens-fx.css';

// Efeitos visuais do Exploding Kittens: so leem G/ctx (diff do render anterior) e marcam
// elementos ja existentes com data-fx (CSS em exploding-kittens-fx.css). Nunca alteram o jogo.
type Snap = { log: string[]; deck: number; desc: number; dir: number; maos: Record<string, number> };
const snap = (G: EkState): Snap => ({
  log: G.log, deck: G.baralhoN ?? G.baralho.length, desc: G.descarte.length, dir: G.dir,
  maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, m.length])),
});

/** Linhas de log novas desde o snapshot anterior (o log e cortado em 80). */
function novas(ant: string[], log: string[]) {
  if (log === ant) return [];
  if (log.length > ant.length) return log.slice(ant.length);
  const i = log.lastIndexOf(ant[ant.length - 1]);
  return i >= 0 ? log.slice(i + 1) : log.slice(-1);
}

const DUR: Record<string, number> = { explode: 1100, implode: 1100, elim: 900, defuse: 1000, revive: 900, nope: 650, cancel: 600, land: 500, draw: 450, shuffle: 800, skip: 600, attack: 700, reverse: 700, puxa: 500, ganha: 450 };

export function useEkFx(G: EkState, eu: string) {
  const raiz = useRef<HTMLDivElement>(null);
  const ant = useRef<Snap | null>(null);
  const timers = useRef(new Map<Element, number>());

  useEffect(() => () => { timers.current.forEach((t) => clearTimeout(t)); }, []);

  useEffect(() => {
    const atual = snap(G);
    const a = ant.current;
    ant.current = atual;
    const r = raiz.current;
    if (!a || !r) return;

    const marcar = (el: Element | null | undefined, fx: string, atraso = 0) => {
      if (!(el instanceof HTMLElement)) return;
      const go = () => {
        el.removeAttribute('data-fx');
        void el.offsetWidth; // reinicia a animacao se o mesmo fx repetir
        el.setAttribute('data-fx', fx);
        clearTimeout(timers.current.get(el));
        timers.current.set(el, window.setTimeout(() => { if (el.getAttribute('data-fx') === fx) el.removeAttribute('data-fx'); timers.current.delete(el); }, DUR[fx] ?? 800));
      };
      if (atraso) window.setTimeout(go, atraso); else go();
    };
    const assento = (p: string) => (p === eu ? r.querySelector('.ek-eu') : r.querySelector(`.ek-assento[data-jogador="${CSS.escape(p)}"]`));
    const pilha = (k: string) => r.querySelector(`.ek-pilha[data-pilha="${k}"]`);
    const quem = (l: string) => l.match(/^(\S+)/)?.[1] ?? '';

    // Eventos lidos do log
    for (const l of novas(a.log, atual.log)) {
      if (/ jogou Nope$/.test(l)) marcar(r.querySelector('[aria-label="Janela de Nope"]'), 'nope');
      else if (/cancelada por Nope$/.test(l)) marcar(pilha('descarte'), 'cancel');
      else if (/comprou um Exploding Kitten$| explodiu( com|$)|recebeu o Devilcat e explodiu/.test(l)) marcar(assento(quem(l)), 'explode');
      else if (/Imploding Kitten/.test(l)) marcar(assento(quem(l)), 'implode');
      else if (/ usou .*(recolocou o Kitten|contra o Barking)| recebeu o Devilcat e usou /.test(l)) marcar(assento(quem(l)), 'defuse');
      else if (/ foi eliminado$/.test(l)) marcar(assento(quem(l)), 'elim', 450);
      else if (/ voltou ao jogo$/.test(l)) marcar(assento(quem(l)), 'revive');
    }

    // Carta jogada: pousa no descarte + efeito da carta
    if (atual.desc > a.desc) {
      marcar(pilha('descarte'), 'land');
      const ef = def(G.descarte[G.descarte.length - 1]).efeito;
      if (ef === 'shuffle' || ef === 'garbage' || ef === 'graverobber') marcar(pilha('baralho'), 'shuffle', 200);
      else if (ef === 'skip' || ef === 'superskip') marcar(r.querySelector('.ek-cartao'), 'skip');
      else if (['attack', 'targeted', 'personal', 'attackdead'].includes(ef) && !G.janela) marcar(assento(G.vez), 'attack', 150);
    }
    if (atual.dir !== a.dir) marcar(r.querySelector('.ek-cartao'), 'reverse');

    // Compra: baralho levanta e a mao de quem comprou cresce
    if (atual.deck < a.deck) {
      marcar(pilha('baralho'), 'draw');
      for (const p of Object.keys(atual.maos)) {
        if (atual.maos[p] <= (a.maos[p] ?? 0)) continue;
        if (p === eu) marcar(r.querySelector('.ek-mao > :last-child'), 'puxa');
        else marcar(assento(p)?.querySelector('.ek-qtd'), 'ganha');
      }
    }
  }, [G, eu]);

  return raiz;
}
