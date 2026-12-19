import { navegar } from './nav';
import { useEffect } from 'react';
import { chamar, lerId, useGrupo } from './grupoApi';

/** Barra na sala de jogo de um grupo: acompanha o lider e permite trocar de jogo juntos. */
export function GrupoBarra({ id, match }: { id: string; match: string }) {
  const { g } = useGrupo(id);
  const eu = lerId(id);
  const voltar = () => navegar(`?grupo=${id}`);
  const saiu = !!g && g.jogo?.match !== match;
  useEffect(() => { if (saiu) voltar(); }, [saiu]); // eslint-disable-line react-hooks/exhaustive-deps
  if (saiu) return null;
  const lider = !!g && !!eu && g.lider === eu.pid;
  return (
    <div className="grupo-barra">
      <span>Grupo {id}{g ? ` · líder: ${g.membros.find((m) => m.pid === g.lider)?.nome ?? '?'}` : ''}</span>
      {lider && eu && (
        <button type="button" className="hp-btn" onClick={() => chamar(`/grupo/${id}/limpar`, { token: eu.token }).then(voltar)}>Trocar de jogo</button>
      )}
    </div>
  );
}

/** Fim de jogo num grupo: o lider leva todos de volta a sala do grupo (a chamada de voz continua ligada). */
export function FimDeJogo({ id }: { id: string }) {
  const { g } = useGrupo(id);
  const eu = lerId(id);
  if (!g || !eu) return null;
  const lider = g.lider === eu.pid;
  return (
    <div className="fim-grupo" role="status">
      {lider
        ? <button type="button" className="hp-btn hp-btn--azul" onClick={() => chamar(`/grupo/${id}/limpar`, { token: eu.token }).then(() => navegar(`?grupo=${id}`))}>Continuar em grupo</button>
        : <span>Aguardando o líder ({g.membros.find((m) => m.pid === g.lider)?.nome}) continuar o grupo…</span>}
    </div>
  );
}
