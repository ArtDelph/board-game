import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Lupa sobre uma carta: abre janela com a carta ampliada (children) e, opcionalmente, o que ela faz. */
/** `miniatura`: em vez do botao da lupa, a propria miniatura vira o botao que abre a janela. */
export function Ampliar({ titulo, descricao, miniatura, children }: { titulo: string; descricao?: ReactNode; miniatura?: ReactNode; children?: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <>
      {miniatura ? (
        <button type="button" className="ampliar-carta" onClick={() => setAberto(true)} aria-label={`Ver carta: ${titulo}`} title="Clique para ver a carta">
          {miniatura}
        </button>
      ) : (
        <button type="button" className="ampliar-btn" onClick={() => setAberto(true)} aria-label={`Ampliar carta: ${titulo}`} title="Ampliar">
          <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></svg>
        </button>
      )}
      <dialog ref={ref} className="ampliar-dlg" aria-label={titulo} onClose={() => setAberto(false)} onClick={(e) => e.target === ref.current && setAberto(false)}>
        {aberto && (
          <div className="ampliar-corpo">
            {children && <div className="ampliar-arte">{children}</div>}
            <div className="ampliar-txt">
              <h2>{titulo}</h2>
              {descricao}
              <button type="button" className="hp-btn hp-btn--azul" autoFocus onClick={() => setAberto(false)}>Fechar</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
