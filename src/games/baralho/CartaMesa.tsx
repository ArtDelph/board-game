import { useRef, type ReactNode } from 'react';
import { usePrefs } from '../../prefs';
import { Carta, SIMBOLO, ehJoker, letra, nomeCarta, srcCarta, type Face } from './Carta';
import { useVoo } from './voo';

export type Marca = 'ouro' | 'verm' | 'venceu';
const vermelho = (f: Face) => f.naipe === 'heart' || f.naipe === 'diamond' || f.valor === 'joker_red';

/** Índice grande no canto: o da arte tem uns 9 px no celular. */
const Indice = ({ face }: { face: Face }) => (
  <span className="cm__indice" data-verm={vermelho(face) || undefined} aria-hidden="true">
    <b>{ehJoker(face.valor) ? '★' : letra(face.valor!)}</b>{face.naipe && <i>{SIMBOLO[face.naipe]}</i>}
  </span>
);

type Props = {
  face: Face;
  /** Identidade da carta entre lugares (mão, mesa, pilha): é o que liga o voo. */
  id?: string;
  /** Seletor de onde ela vem quando não acabou de sair de outro lugar. */
  de?: string;
  pilha?: boolean; vira?: boolean; atraso?: number;
  marca?: Marca; apagada?: boolean; titulo?: string; className?: string;
  onClick?: () => void; pressionada?: boolean; children?: ReactNode;
};

/** Carta na mesa: índice legível, marca de destaque e movimento. Vira botão quando tem `onClick`. */
export function CartaMesa({ face, id, de, pilha, vira, atraso, marca, apagada, titulo, className, onClick, pressionada, children }: Props) {
  const ref = useRef<HTMLButtonElement & HTMLSpanElement>(null);
  usePrefs();
  const verso = !!face.verso || !face.valor;
  useVoo(ref, { id, src: srcCarta(face), verso, de, pilha, vira, atraso });
  const props = { className: `cm ${className ?? ''}`, 'data-marca': marca, 'data-apagada': apagada || undefined, title: titulo };
  const dentro = <><Carta {...face} titulo={titulo ?? nomeCarta(face)} />{!verso && <Indice face={face} />}{children}</>;
  return onClick
    ? <button type="button" ref={ref} {...props} aria-pressed={pressionada} onClick={onClick}>{dentro}</button>
    : <span ref={ref} {...props}>{dentro}</span>;
}

/** Carta pequena só com índice e naipe: legível onde a arte viraria borrão. */
export function Mini({ face, marca, titulo }: { face: Face; marca?: Marca; titulo?: string }) {
  if (face.verso || !face.valor) return <span className="mini mini--verso"><Carta verso /></span>;
  return (
    <span className="mini" role="img" aria-label={titulo ?? nomeCarta(face)} title={titulo} data-verm={vermelho(face) || undefined} data-marca={marca}>
      <b>{ehJoker(face.valor) ? '★' : letra(face.valor)}</b>{face.naipe && <i>{SIMBOLO[face.naipe]}</i>}
    </span>
  );
}
