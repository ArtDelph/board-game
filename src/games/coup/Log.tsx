import { useEffect, useRef, type CSSProperties } from 'react';
import { arte } from './util';
import type { ItemLog } from './useLog';

const ICONE = { bloqueio: 'bloquear', verdade: 'contestar', blefe: 'contestar', perda: 'alvo', turno: 'passar' } as const;

export function Log({ itens }: { itens: ItemLog[] }) {
  const { Icone } = arte;
  const lista = useRef<HTMLOListElement>(null);
  // Mantem o item mais recente visivel.
  useEffect(() => {
    const el = lista.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [itens.length]);
  return (
    <section className="coup-logbox" aria-label="Histórico de ações">
      <h3 className="coup-logbox__tit">Histórico{itens.length > 0 && <span className="coup-logbox__n">{itens.length}</span>}</h3>
      <ol className="coup-log" ref={lista} role="log" aria-live="polite" tabIndex={0}>
        {itens.map((i, idx) => {
          const cor = i.carta ? arte.tokens.cartas[i.carta].botao : undefined;
          const icone = i.tipo === 'acao' && i.acao ? i.acao : ICONE[i.tipo as keyof typeof ICONE];
          return (
            <li key={i.k} className="coup-log__item" data-tipo={i.tipo} data-novo={idx === itens.length - 1 || undefined} style={cor ? ({ '--c': cor } as CSSProperties) : undefined}>
              <span className="coup-log__ico">{icone && <Icone id={icone} tamanho={16} />}</span>
              <span className="coup-log__txt">{i.t}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
