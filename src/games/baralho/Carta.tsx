import type { CSSProperties } from 'react';
import { usePrefs } from '../../prefs';

/** Baralho francês compartilhado (arte SVG-cards, LGPL; ver assets/baralho). */
export type Naipe = 'club' | 'diamond' | 'heart' | 'spade';
export type Valor = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'jack' | 'queen' | 'king';

const imgs = import.meta.glob('../../../assets/baralho/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const url = (nome: string) => imgs[`../../../assets/baralho/${nome}.png`];

export const NAIPES: Naipe[] = ['club', 'heart', 'spade', 'diamond'];
export const VALORES: Valor[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
export const SIMBOLO: Record<Naipe, string> = { club: '♣', heart: '♥', spade: '♠', diamond: '♦' };
export const NOME_NAIPE: Record<Naipe, string> = { club: 'Paus', heart: 'Copas', spade: 'Espadas', diamond: 'Ouros' };

type Props = {
  naipe?: Naipe; valor?: Valor | 'joker_red' | 'joker_black';
  /** carta virada para baixo */
  verso?: boolean; cor?: string;
  selecionada?: boolean; desabilitada?: boolean;
  onClick?: () => void; titulo?: string; style?: CSSProperties; className?: string;
};

/** Carta com proporção 2.5:3.5; tamanho via `--cw` (largura) no pai ou style. */
export function Carta({ naipe, valor, verso, cor: corVerso, selecionada, desabilitada, onClick, titulo, style, className }: Props) {
  const preferido = usePrefs().verso;
  const cor = corVerso ?? preferido;
  const src = verso || !valor ? url(cor === 'blue' ? 'back' : `back-${cor}`) : valor.startsWith('joker') ? url(valor) : url(`${naipe}_${valor}`);
  return (
    <img src={src} alt={titulo ?? (verso ? 'carta virada' : `${valor} de ${naipe}`)} title={titulo} draggable={false}
      className={`carta-fr ${selecionada ? 'sel' : ''} ${desabilitada ? 'off' : ''} ${className ?? ''}`}
      onClick={desabilitada ? undefined : onClick}
      style={{ width: 'calc(var(--cw, 72px) * var(--z, 1))', aspectRatio: '2.5 / 3.5', borderRadius: 6, boxShadow: '0 2px 6px #1b225055', cursor: onClick && !desabilitada ? 'pointer' : 'default', transform: selecionada ? 'translateY(-14px)' : undefined, transition: 'transform .15s', opacity: desabilitada ? 0.55 : 1, background: '#fff', ...style }} />
  );
}
