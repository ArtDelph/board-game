import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { lerId, useGrupo } from './grupoApi';
import { assistir, irParaMesa, minhaCadeira } from './grupoJogo';
import { importar } from './importar';
import { navegar } from './nav';

const TrocarJogo = lazy(() => importar(() => import('./EscolherJogo')).then((m) => ({ default: m.TrocarJogo })));

/** Barra na mesa de um grupo: troca de jogo por cima da partida e leva todos direto para a mesa nova. */
export function GrupoBarra({ id, match }: { id: string; match: string }) {
  const { g, inexistente } = useGrupo(id);
  const eu = lerId(id);
  const [aberta, setAberta] = useState(false);
  const indo = useRef(false);
  const excluido = !!eu && !!g?.expulsos?.includes(eu.pid);
  const saiu = !!g && g.jogo?.match !== match;
  useEffect(() => {
    if (!saiu || !g || excluido || indo.current) return;
    indo.current = true;
    const paraGrupo = () => navegar(`?grupo=${id}`);
    if (eu && minhaCadeira(g, eu) !== null) irParaMesa(g, eu).then((foi) => { if (!foi) paraGrupo(); }, paraGrupo).finally(() => { indo.current = false; });
    else {
      indo.current = false;
      // Quem está assistindo acompanha o grupo para o jogo novo.
      if (g.jogo && new URLSearchParams(location.search).has('ver')) assistir(g); else paraGrupo();
    }
  }, [saiu, g?.jogo?.match]); // eslint-disable-line react-hooks/exhaustive-deps
  // Jogo trocado ou outra mesa: a janela de troca fecha para todos.
  useEffect(() => { setAberta(false); }, [match, g?.jogo?.match]);
  if (!g || !eu || inexistente || saiu || excluido) return null;
  const lider = g.lider === eu.pid;
  const pedidos = new Set(g.membros.flatMap((m) => m.votos ?? [])).size;
  return (
    <div className="grupo-barra">
      <button type="button" className="hp-btn" onClick={() => setAberta(true)} title={lider ? 'Trocar de jogo com o grupo' : 'Pedir outro jogo ao líder'}>
        {lider ? 'Trocar jogo' : 'Pedir jogo'}{lider && pedidos > 0 && <b aria-label={`${pedidos} pedidos`}>{pedidos}</b>}
      </button>
      {aberta && <Suspense fallback={null}><TrocarJogo g={g} eu={eu} aoFechar={() => setAberta(false)} /></Suspense>}
    </div>
  );
}
