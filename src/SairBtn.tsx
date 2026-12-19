import { API } from './grupoApi';
/** Botao fixo "Sair": na sala volta ao lobby; no lobby fecha a aba (ou vai a uma pagina em branco). */
export function SairBtn({ naSala, grupo }: { naSala: boolean; grupo?: string | null }) {
  const rotulo = naSala ? 'Sair da sala' : 'Sair do site';
  async function sair() {
    if (grupo) {
      const i = JSON.parse(localStorage.getItem(`bg:grupo:${grupo}`) ?? 'null');
      if (i) await fetch(`${API}/grupo/${grupo}/sair?token=${i.token}`, { method: 'POST' }).catch(() => {});
      localStorage.removeItem(`bg:grupo:${grupo}`);
    }
    if (naSala) { location.href = location.pathname; return; }
    window.close();
    setTimeout(() => { location.href = 'about:blank'; }, 150);
  }
  return (
    <button type="button" className="fs-btn sair-btn" onClick={sair} aria-label={rotulo} title={rotulo}>
      <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" />
      </svg>
    </button>
  );
}
