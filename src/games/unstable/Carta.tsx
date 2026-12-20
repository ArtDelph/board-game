import type { ReactNode } from 'react';
import { PACOTES, def, slugDe } from '../../../games/unstable/cartas';
import { IMG, NOME_TIPO } from '../../../assets/unstable';
import { meta } from '../../../games/unstable/meta';
import { Ampliar } from '../../Ampliar';

export type Zona = 'mao' | 'estabulo' | 'descarte' | 'resposta' | 'bercario' | 'lista' | 'oculta';

/** Verso: bloco liso de texto (arte do verso aguarda aprovacao). */
export function Verso({ bercario = false }: { bercario?: boolean }) {
  return (
    <div className="un-bloco un-bloco--verso" data-verso={bercario ? 'bercario' : 'baralho'}>
      <strong>{bercario ? 'Berçário' : meta.nome}</strong>
    </div>
  );
}

/** Face: imagem aprovada quando existir (hoje nenhuma); senao, bloco liso com nome + tipo + texto PT-BR. */
export function Face({ id, grande = false }: { id: string; grande?: boolean }) {
  if (id === '?') return <Verso />;
  const d = def(id);
  if (!d) return <Verso />;
  const url = IMG[d.id];
  if (url) return <img className="un-img" src={url} alt={d.nome} draggable={false} loading="lazy" />;
  return (
    <div className="un-bloco" data-tipo={d.tipo} data-grande={grande || undefined}>
      <strong className="un-bloco__nome">{d.nome}</strong>
      <span className="un-bloco__tipo">{NOME_TIPO[d.tipo]}</span>
      <span className="un-bloco__txt">{d.texto}</span>
    </div>
  );
}

/** Texto da ampliacao: tipo e texto da carta. */
export function Descricao({ id }: { id: string }) {
  const d = def(id);
  if (!d) return null;
  return (
    <>
      <p className="un-desc__tipo" data-tipo={d.tipo}>{NOME_TIPO[d.tipo]}</p>
      <p>{d.texto}</p>
      {d.pacote && <p className="un-desc__en">Pacote {PACOTES.find((p) => p.id === d.pacote)?.nome}</p>}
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

/** Carta da mesa. data-carta/data-slug/data-tipo/data-zona ficam estaveis para animacao e som. */
export function Carta({ id, zona, onClick, dica, sel, opcao, draggable, onDragStart, onDragEnd, extra }: Props) {
  const oculta = id === '?';
  const d = oculta ? undefined : def(id);
  const attrs = {
    className: 'un-carta',
    'data-carta': id,
    'data-slug': oculta ? undefined : slugDe(id),
    'data-tipo': d?.tipo,
    'data-zona': zona,
    'data-sel': sel || undefined,
    'data-opcao': opcao || undefined,
  };
  if (oculta || !d) return <div {...attrs}><Verso /></div>;
  const lupa = (
    <Ampliar titulo={d.nome} descricao={<Descricao id={id} />}>
      <div className="un-ampliada"><Face id={id} grande /></div>
    </Ampliar>
  );
  return (
    <div {...attrs}
      draggable={draggable || undefined}
      onDragStart={draggable ? (e) => { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; onDragStart?.(); } : undefined}
      onDragEnd={draggable ? onDragEnd : undefined}>
      {onClick ? (
        <>
          <button type="button" className="un-carta__btn" onClick={onClick} aria-label={dica ?? d.nome} data-dica={dica}>
            <Face id={id} />
          </button>
          {lupa}
        </>
      ) : (
        <Ampliar titulo={d.nome} descricao={<Descricao id={id} />} miniatura={<Face id={id} />}>
          <div className="un-ampliada"><Face id={id} grande /></div>
        </Ampliar>
      )}
      {extra}
    </div>
  );
}
