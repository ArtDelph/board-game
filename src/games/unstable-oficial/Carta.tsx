import type { ReactNode } from 'react';
import { CARTAS, PACOTES, def } from '../../../games/unstable-oficial/cartas';
import catalogo from '../../../games/unstable-oficial/catalogo/catalogo.json';
import { NOME_TIPO } from '../../../assets/unstable';
import { meta } from '../../../games/unstable-oficial/meta';
import versoUrl from '../../../assets/unstable-oficial/verso.webp';
import { Ampliar } from '../../Ampliar';
import ptTextos from '../../../games/unstable-oficial/catalogo/pt.json';

/** Texto da carta em portugues (o oficial em ingles fica na imagem); sem traducao, mostra o original. */
const traduz = (t: string) => (ptTextos as Record<string, string>)[t] ?? t;

export type Zona = 'mao' | 'estabulo' | 'descarte' | 'resposta' | 'bercario' | 'lista' | 'oculta';

// Arte oficial: jpg = carta completa (moldura/texto em ingles); webp com arte:'quadrada' = so ilustracao (moldura papelaria aqui).
const ARQ = import.meta.glob('../../../assets/unstable-oficial/cartas/*', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const POR_ARQ: Record<string, string> = Object.fromEntries(Object.entries(ARQ).map(([k, v]) => [k.split('/').pop()!, v]));
const QUADRADA = new Set((catalogo as { id: string; arte?: string }[]).filter((c) => c.arte === 'quadrada').map((c) => c.id));
const IMG: Record<string, string> = Object.fromEntries(CARTAS.filter((d) => d.arquivo && POR_ARQ[d.arquivo]).map((d) => [d.id, POR_ARQ[d.arquivo!]]));

/** Verso oficial (baralho) ou Bercario (mesmo verso com rotulo). */
export function Verso({ bercario = false }: { bercario?: boolean }) {
  return (
    <div className="uo-verso" data-verso={bercario ? 'bercario' : 'baralho'}>
      <img className="uo-img" src={versoUrl} alt={bercario ? 'Berçário' : meta.nome} draggable={false} />
      {bercario && <strong className="uo-verso__rot">Berçário</strong>}
    </div>
  );
}

/** Face: carta oficial inteira (jpg) ou ilustracao quadrada com moldura papelaria; sem imagem, bloco de texto. */
export function Face({ id, grande = false }: { id: string; grande?: boolean }) {
  if (id === '?') return <Verso />;
  const d = def(id);
  if (!d) return <Verso />;
  const url = IMG[d.id];
  if (url && !QUADRADA.has(d.id)) return <img className="uo-img" src={url} alt={d.nome} draggable={false} loading="lazy" />;
  return (
    <div className="uo-bloco" data-tipo={d.tipo} data-grande={grande || undefined} data-arte={url ? '' : undefined}>
      <strong className="uo-bloco__nome">{d.nome}</strong>
      {url && <img className="uo-bloco__arte" src={url} alt="" draggable={false} loading="lazy" />}
      <span className="uo-bloco__tipo">{NOME_TIPO[d.tipo]}</span>
      <span className="uo-bloco__txt">{traduz(d.texto)}</span>
    </div>
  );
}

/** Texto da ampliacao: tipo, texto oficial e pacote. */
export function Descricao({ id }: { id: string }) {
  const d = def(id);
  if (!d) return null;
  return (
    <>
      <p className="uo-desc__tipo" data-tipo={d.tipo}>{NOME_TIPO[d.tipo]}</p>
      <p lang="pt-BR">{traduz(d.texto)}</p>
      <p className="uo-desc__en">Pacote {PACOTES.find((p) => p.id === d.pacote)?.nome}</p>
    </>
  );
}

interface Props {
  id: string;
  zona: Zona;
  /** clicar escolhe/joga (a ampliacao fica na lupa); sem isto, clicar amplia */
  onClick?: () => void;
  dica?: string;
  sel?: boolean;
  opcao?: boolean;
  draggable?: boolean;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  extra?: ReactNode;
}

/** Carta da mesa. data-carta/data-tipo/data-zona ficam estaveis para animacao e som. */
export function Carta({ id, zona, onClick, dica, sel, opcao, draggable, onDragStart, onDragEnd, extra }: Props) {
  const oculta = id === '?';
  const d = oculta ? undefined : def(id);
  const attrs = {
    className: 'uo-carta',
    'data-carta': id,
    'data-tipo': d?.tipo,
    'data-zona': zona,
    'data-sel': sel || undefined,
    'data-opcao': opcao || undefined,
  };
  if (oculta || !d) return <div {...attrs}><Verso /></div>;
  const grande = <div className="uo-ampliada"><Face id={id} grande /></div>;
  return (
    <div {...attrs}
      draggable={draggable || undefined}
      onDragStart={draggable ? (e) => { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; onDragStart?.(); } : undefined}
      onDragEnd={draggable ? onDragEnd : undefined}>
      {onClick ? (
        <>
          <button type="button" className="uo-carta__btn" onClick={onClick} aria-label={dica ?? d.nome} data-dica={dica}>
            <Face id={id} />
          </button>
          <Ampliar titulo={d.nome} descricao={<Descricao id={id} />}>{grande}</Ampliar>
        </>
      ) : (
        <Ampliar titulo={d.nome} descricao={<Descricao id={id} />} miniatura={<Face id={id} />}>{grande}</Ampliar>
      )}
      {extra}
    </div>
  );
}
