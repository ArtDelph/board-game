import type { CSSProperties, KeyboardEvent } from 'react';
import { prefs, usePrefs } from '../../prefs';
import { VERSOS_DESENHADOS } from '../../perfil/versos';

/** Baralho francês compartilhado (arte SVG-cards, LGPL; ver assets/baralho). */
export type Naipe = 'club' | 'diamond' | 'heart' | 'spade';
export type Valor = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'jack' | 'queen' | 'king';
export type ValorCarta = Valor | 'joker_red' | 'joker_black';
/** O que a carta mostra. Sem valor (ou com `verso`) = virada para baixo. */
export type Face = { naipe?: Naipe; valor?: ValorCarta; verso?: boolean };

const imgs = import.meta.glob('../../../assets/baralho/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
const url = (nome: string) => imgs[`../../../assets/baralho/${nome}.webp`];

export const NAIPES: Naipe[] = ['club', 'heart', 'spade', 'diamond'];
export const VALORES: Valor[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
export const SIMBOLO: Record<Naipe, string> = { club: '♣', heart: '♥', spade: '♠', diamond: '♦' };
export const NOME_NAIPE: Record<Naipe, string> = { club: 'Paus', heart: 'Copas', spade: 'Espadas', diamond: 'Ouros' };
const LETRA: Record<string, string> = { '1': 'A', jack: 'J', queen: 'Q', king: 'K' };
const EXTENSO: Record<string, string> = { '1': 'Ás', jack: 'Valete', queen: 'Dama', king: 'Rei' };

export const letra = (v: string) => LETRA[v] ?? v;
export const ehJoker = (v?: string) => !!v && v.startsWith('joker');
/** 'heart_7' | 'joker_red' | 'x' (oculta) -> o que desenhar. */
export function faceDe(c: string): Face {
  if (ehJoker(c)) return { valor: c as ValorCarta };
  const [n, v] = c.split('_');
  return v ? { naipe: n as Naipe, valor: v as Valor } : { verso: true };
}
/** Nome falado: "7 de Copas". */
export function nomeCarta({ naipe, valor, verso }: Face): string {
  if (verso || !valor) return 'Carta virada';
  if (ehJoker(valor) || !naipe) return 'Coringa';
  return `${EXTENSO[valor] ?? valor} de ${NOME_NAIPE[naipe]}`;
}
/** Nome curto: "7♥". */
export const curta = ({ naipe, valor }: Face) => (!valor ? 'carta' : ehJoker(valor) || !naipe ? 'coringa' : `${letra(valor)}${SIMBOLO[naipe]}`);
export function srcCarta({ naipe, valor, verso }: Face, corVerso?: string): string {
  const cor = corVerso ?? prefs().verso;
  if (verso || !valor) return VERSOS_DESENHADOS[cor]?.src ?? url(cor === 'blue' ? 'back' : `back-${cor}`);
  return ehJoker(valor) ? url(valor) : url(`${naipe}_${valor}`);
}

// O verso escolhido baixa junto com o jogo, antes de a primeira carta virada aparecer.
if (typeof Image !== 'undefined') new Image().src = srcCarta({ verso: true });

type Props = Face & {
  cor?: string;
  selecionada?: boolean; desabilitada?: boolean;
  onClick?: () => void; titulo?: string; style?: CSSProperties; className?: string;
};

/** Carta com proporção 2.5:3.5; tamanho via `--cw` (largura) no pai ou style. */
export function Carta({ naipe, valor, verso, cor, selecionada, desabilitada, onClick, titulo, style, className }: Props) {
  usePrefs(); // redesenha quando o verso preferido muda
  const clicavel = !!onClick && !desabilitada;
  const tecla = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick?.(); } };
  return (
    <img src={srcCarta({ naipe, valor, verso }, cor)} alt={titulo ?? nomeCarta({ naipe, valor, verso })} title={titulo} draggable={false}
      className={`carta-fr ${selecionada ? 'sel' : ''} ${desabilitada ? 'off' : ''} ${className ?? ''}`}
      onClick={clicavel ? onClick : undefined} {...(clicavel ? { role: 'button', tabIndex: 0, onKeyDown: tecla } : {})}
      style={{ width: 'calc(var(--cw, 72px) * var(--z, 1))', aspectRatio: '2.5 / 3.5', borderRadius: 6, boxShadow: '0 2px 6px #1b225055', cursor: clicavel ? 'pointer' : 'inherit', transform: selecionada ? 'translateY(-14px)' : undefined, transition: 'transform .15s', filter: desabilitada ? 'grayscale(.7) brightness(.8)' : undefined, background: '#fff', ...style }} />
  );
}
