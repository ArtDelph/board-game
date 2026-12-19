import { createRoot } from 'react-dom/client';
import { Lobby } from './Lobby';
import { Sala } from './Sala';
import { FullscreenBtn } from './FullscreenBtn';
import { SairBtn } from './SairBtn';
import { CopiarLinkBtn } from './CopiarLinkBtn';
import { Grupo } from './Grupo';
import { Perfil } from './Perfil';
import { Redefinir } from './Redefinir';
import { GrupoBarra } from './GrupoBarra';
import { ComoJogar } from './ComoJogar';
import { games } from '../games';
import './index.css';

const q = new URLSearchParams(location.search);
const match = q.get('match');
const grupo = q.get('grupo');

createRoot(document.getElementById('root')!).render(
  <>
    {q.get('reset') ? <Redefinir token={q.get('reset')!} /> : match ? <Sala game={q.get('game') ?? 'coup'} matchID={match} /> : grupo ? <Grupo id={grupo} /> : q.get('perfil') ? <Perfil /> : <Lobby />}
    {match && grupo && <GrupoBarra id={grupo} match={match} />}
    <SairBtn naSala={!!match || !!grupo} grupo={match ? grupo : null} />
    {match && <CopiarLinkBtn />}
    {match && <ComoJogar jogo={q.get('game') ?? 'coup'} nome={games.find((g) => g.meta.id === (q.get('game') ?? 'coup'))?.meta.nome ?? ''} className="fs-btn ajuda-btn">?</ComoJogar>}
    <FullscreenBtn />
  </>,
);
