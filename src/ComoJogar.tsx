import { useEffect, useRef } from 'react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ajuda } from '../games/ajuda';

/** Botão + janela "Como jogar" com o resumo das regras do jogo. */
export function ComoJogar({ jogo, nome, className = 'hp-btn', children }: { jogo: string; nome: string; className?: string; children?: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const a = ajuda[jogo];
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  if (!a) return null;
  return (
    <>
      <button type="button" className={className} onClick={() => setAberto(true)} {...(children ? { 'aria-label': `Como jogar ${nome}`, title: `Como jogar ${nome}` } : {})}>{children ?? `Como jogar ${nome}`}</button>
      <dialog ref={ref} onClose={() => setAberto(false)} onClick={(e) => e.target === ref.current && setAberto(false)} aria-label={`Como jogar ${nome}`}
        style={{ maxWidth: 520, width: '92vw', border: '3px solid #1b2250', borderRadius: 16, background: '#f7f0df', color: '#1b2250', padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Como jogar {nome}</h2>
        <p><strong>Objetivo:</strong> {a.objetivo}</p>
        <ol style={{ paddingLeft: 20, display: 'grid', gap: 6 }}>{a.passos.map((p) => <li key={p}>{p}</li>)}</ol>
        <p style={{ marginBottom: 4 }}><strong>Dicas</strong></p>
        <ul style={{ paddingLeft: 20, marginTop: 0 }}>{a.dicas.map((p) => <li key={p}>{p}</li>)}</ul>
        <button type="button" className="hp-btn hp-btn--azul" autoFocus onClick={() => setAberto(false)}>Entendi</button>
      </dialog>
    </>
  );
}
