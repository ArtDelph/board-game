import { navegar } from './nav';
import { sairDaMesa } from './grupoJogo';
/** Botão fixo de sair: numa mesa de grupo volta para o grupo (sem sair dele); fora disso, para o início. */
export function SairBtn({ grupo, match }: { grupo?: string | null; match?: string | null }) {
  const daMesa = !!grupo && !!match;
  const rotulo = daMesa ? 'Voltar ao grupo' : grupo ? 'Ir para o início' : 'Sair da sala';
  const sair = () => {
    if (daMesa) { sairDaMesa(match!); navegar(`?grupo=${grupo}`); } else location.href = location.pathname;
  };
  return (
    <button type="button" className="fs-btn sair-btn" onClick={sair} aria-label={rotulo} title={rotulo}>
      <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" />
      </svg>
    </button>
  );
}
