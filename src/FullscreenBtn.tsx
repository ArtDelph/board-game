import { useCallback, useEffect, useState } from 'react';

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };

const atual = () => { const d = document as FsDoc; return !!(d.fullscreenElement ?? d.webkitFullscreenElement); };

/** Botao fixo de tela cheia (atalho F). Estado sempre vem do evento fullscreenchange. */
export function FullscreenBtn() {
  const [cheia, setCheia] = useState(atual);
  const alternar = useCallback(async () => {
    try {
      const d = document as FsDoc;
      const el = document.documentElement as FsEl;
      if (atual()) await (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.());
      else await (el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.());
    } catch { /* sem suporte ou negado: ignora */ }
  }, []);
  useEffect(() => {
    const sync = () => setCheia(atual());
    const tecla = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      alternar();
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    window.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
      window.removeEventListener('keydown', tecla);
    };
  }, [alternar]);
  const rotulo = cheia ? 'Sair da tela cheia (F)' : 'Entrar em tela cheia (F)';
  return (
    <button type="button" className="fs-btn" onClick={alternar} aria-label={rotulo} title={rotulo} aria-pressed={cheia}>
      <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {cheia ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
      </svg>
    </button>
  );
}
