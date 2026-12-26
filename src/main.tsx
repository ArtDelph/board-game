import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Lobby } from './Lobby';
import { Sala } from './Sala';
import { FullscreenBtn } from './FullscreenBtn';
import { SairBtn } from './SairBtn';
import { CopiarLinkBtn } from './CopiarLinkBtn';
import { AvisoServidor } from './conexao';
import { GrupoBarra } from './GrupoBarra';
import { manterPresenca } from './presenca';
import { ComoJogar } from './ComoJogar';
import { marcarRecente } from './inicio/recentes';
import { importar } from './importar';
import { Opcional } from './Opcional';
import { TelaCarregando } from './TelaCarregando';
import { TelaErro } from './TelaErro';
import { catalogo as games } from '../games/metas';
import './index.css';
import './aparencia.css';
import './prefs';

const Grupo = lazy(() => importar(() => import('./Grupo')).then((m) => ({ default: m.Grupo })));
const Perfil = lazy(() => importar(() => import('./Perfil')).then((m) => ({ default: m.Perfil })));
const Redefinir = lazy(() => importar(() => import('./Redefinir')).then((m) => ({ default: m.Redefinir })));
const VozGrupo = lazy(() => import('./games/voz').then((m) => ({ default: m.VozGrupo })));

function App() {
  const [busca, setBusca] = useState(location.search);
  useEffect(() => {
    const f = () => setBusca(location.search);
    addEventListener('bg:nav', f);
    addEventListener('popstate', f);
    return () => { removeEventListener('bg:nav', f); removeEventListener('popstate', f); };
  }, []);
  const q = new URLSearchParams(busca);
  const match = q.get('match');
  const grupo = q.get('grupo');
  useEffect(manterPresenca, []);
  const jogando = match ? q.get('game') ?? 'coup' : '';
  useEffect(() => { if (jogando) marcarRecente(jogando); }, [jogando]);
  useEffect(() => { document.documentElement.toggleAttribute('data-mesa', !!match); }, [match]);
  return (
    <>
      {!match && <AvisoServidor />}
      <TelaErro key={busca}>
        <Suspense fallback={<TelaCarregando />}>
          {q.get('reset') ? <Redefinir token={q.get('reset')!} /> : match ? <Sala key={match} game={q.get('game') ?? 'coup'} matchID={match} /> : grupo ? <Grupo id={grupo} /> : q.get('perfil') ? <Perfil /> : <Lobby />}
        </Suspense>
      </TelaErro>
      {grupo && <Opcional><Suspense fallback={null}><VozGrupo id={grupo} /></Suspense></Opcional>}
      {match && grupo && <GrupoBarra id={grupo} match={match} />}
      {(match || grupo) && <SairBtn grupo={grupo} match={match} />}
      {match && <CopiarLinkBtn />}
      {match && <ComoJogar jogo={q.get('game') ?? 'coup'} nome={games.find((g) => g.meta.id === (q.get('game') ?? 'coup'))?.meta.nome ?? ''} className="fs-btn ajuda-btn" naMesa>?</ComoJogar>}
      <FullscreenBtn />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
