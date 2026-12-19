import { useState } from 'react';

/** Botão fixo "Copiar link" da sala (game, match e tema; sem grupo). */
export function CopiarLinkBtn() {
  const [ok, setOk] = useState(false);
  async function copiar() {
    const q = new URLSearchParams(location.search);
    const l = new URLSearchParams();
    for (const k of ['game', 'match', 'tema']) if (q.get(k)) l.set(k, q.get(k)!);
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}?${l}`);
      setOk(true);
      setTimeout(() => setOk(false), 1800);
    } catch { /* sem permissao de area de transferencia */ }
  }
  const rotulo = ok ? 'Link copiado!' : 'Copiar link da sala';
  return (
    <button type="button" className="fs-btn copiar-btn" onClick={copiar} aria-label={rotulo} title={rotulo} style={ok ? { background: '#f7dc7a' } : undefined}>
      <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {ok ? <path d="M5 12l5 5 9-10" /> : <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />}
      </svg>
    </button>
  );
}
