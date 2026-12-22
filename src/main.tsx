import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Lobby } from './Lobby';
import { Sala } from './Sala';
import { FullscreenBtn } from './FullscreenBtn';
import { SairBtn } from './SairBtn';
import { CopiarLinkBtn } from './CopiarLinkBtn';
import { Grupo } from './Grupo';
import { Perfil } from './Perfil';
import { Redefinir } from './Redefinir';
import { AvisoServidor } from './conexao';
import { GrupoBarra } from './GrupoBarra';
import { ComoJogar } from './ComoJogar';
import { VozGrupo } from './games/voz';
import { games } from '../games';
import './index.css';
import './aparencia.css';
import './prefs';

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
  useEffect(() => { document.documentElement.toggleAttribute('data-mesa', !!match); }, [match]);
  return (
    <>
      {!match && <AvisoServidor />}
      {q.get('reset') ? <Redefinir token={q.get('reset')!} /> : match ? <Sala key={match} game={q.get('game') ?? 'coup'} matchID={match} /> : grupo ? <Grupo id={grupo} /> : q.get('perfil') ? <Perfil /> : <Lobby />}
      {grupo && <VozGrupo id={grupo} />}
      {match && grupo && <GrupoBarra id={grupo} match={match} />}
      <SairBtn naSala={!!match || !!grupo} grupo={match ? grupo : null} />
      {match && <CopiarLinkBtn />}
      {match && <ComoJogar jogo={q.get('game') ?? 'coup'} nome={games.find((g) => g.meta.id === (q.get('game') ?? 'coup'))?.meta.nome ?? ''} className="fs-btn ajuda-btn">?</ComoJogar>}
      <FullscreenBtn />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
