import type { ReactNode } from 'react';
import { def } from '../../../games/exploding-kittens/cartas';
import { Ampliar } from '../../Ampliar';

const urls = import.meta.glob('../../../assets/exploding-kittens/cartas/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
const IMG: Record<string, string> = Object.fromEntries(Object.entries(urls).map(([k, v]) => [k.split('/').pop()!.replace('.webp', ''), v]));
const TIPO: Record<string, string> = { acao: 'Ação', gato: 'Gato', reativa: 'Reação', defuse: 'Defuse', kitten: 'Kitten', especial: 'Especial' };

export const nomeCarta = (id: string) => (id === '?' ? 'Carta oculta' : def(id)?.nome ?? id);

/** Verso: papel azul com o nome do jogo. */
export function Verso({ rot }: { rot?: string }) {
  return <div className="ek-face ek-face--verso"><strong>{rot ?? 'Exploding Kittens'}</strong></div>;
}

/** Face: moldura de papel com borda azul; a arte (~91px) fica centrada como icone, nome embaixo. */
export function Face({ id, grande = false }: { id: string; grande?: boolean }) {
  const d = id === '?' ? undefined : def(id);
  if (!d) return <Verso />;
  return (
    <div className="ek-face" data-tipo={d.tipo} data-grande={grande || undefined}>
      <img src={IMG[d.arte]} alt="" draggable={false} loading="lazy" />
      <strong>{d.nome}</strong>
    </div>
  );
}

function Descricao({ id }: { id: string }) {
  const d = def(id);
  return (<><p className="ek-desc__tipo">{TIPO[d.tipo]}</p><p>{d.textoPt}</p></>);
}

interface Props { id: string; onClick?: () => void; dica?: string; sel?: boolean; opcao?: boolean; marca?: boolean; extra?: ReactNode; mini?: boolean }

/** Carta da mesa: clique joga/escolhe (lupa amplia); sem onClick, clicar amplia. */
export function Carta({ id, onClick, dica, sel, opcao, marca, extra, mini }: Props) {
  const d = id === '?' ? undefined : def(id);
  const attrs = { className: 'ek-carta', 'data-carta': id, 'data-sel': sel || undefined, 'data-opcao': opcao || undefined, 'data-marca': marca || undefined, 'data-mini': mini || undefined };
  if (!d) return <div {...attrs}><Verso />{extra}</div>;
  const grande = <div className="ek-ampliada"><Face id={id} grande /></div>;
  return (
    <div {...attrs}>
      {onClick ? (
        <>
          <button type="button" className="ek-carta__btn" onClick={onClick} aria-label={dica ?? d.nome} data-dica={dica}><Face id={id} /></button>
          <Ampliar titulo={d.nome} descricao={<Descricao id={id} />}>{grande}</Ampliar>
        </>
      ) : (
        <Ampliar titulo={d.nome} descricao={<Descricao id={id} />} miniatura={<Face id={id} />}>{grande}</Ampliar>
      )}
      {marca && <span className="ek-carta__marca" title="Marcada: todos veem">Marcada</span>}
      {extra}
    </div>
  );
}
