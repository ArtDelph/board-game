import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FullscreenBtn } from './FullscreenBtn';
import { SairBtn } from './SairBtn';
import { CopiarLinkBtn } from './CopiarLinkBtn';
import { AvisoServidor } from './conexao';
import { GrupoBarra } from './GrupoBarra';
import { manterPresenca } from './presenca';
import { marcarRecente } from './inicio/recentes';
import { importar } from './importar';
import { Opcional } from './Opcional';
import { TelaCarregando } from './TelaCarregando';
import { TelaErro } from './TelaErro';
import { catalogo as games } from '../games/metas';
import './botao.css';
import './index.css';
import './aparencia.css';
import './prefs';
import './controle';
import './tvAntiga';

const Lobby = lazy(() => importar(() => import('./Lobby')).then((m) => ({ default: m.Lobby })));
const Sala = lazy(() => importar(() => import('./Sala')).then((m) => ({ default: m.Sala })));
const Tv = lazy(() => importar(() => import('./Tv')).then((m) => ({ default: m.Tv })));
const TvGrupo = lazy(() => importar(() => import('./Tv')).then((m) => ({ default: m.TvGrupo })));
const Palco = lazy(() => importar(() => import('./Tv')).then((m) => ({ default: m.Palco })));
const Grupo = lazy(() => importar(() => import('./Grupo')).then((m) => ({ default: m.Grupo })));
const Perfil = lazy(() => importar(() => import('./Perfil')).then((m) => ({ default: m.Perfil })));
const Redefinir = lazy(() => importar(() => import('./Redefinir')).then((m) => ({ default: m.Redefinir })));
const ComoJogar = lazy(() => importar(() => import('./ComoJogar')).then((m) => ({ default: m.ComoJogar })));
const VozGrupo = lazy(() => import('./games/voz').then((m) => ({ default: m.VozGrupo })));
const Musica = lazy(() => import('./musica/Musica').then((m) => ({ default: m.Musica })));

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
  // Modo festa: tela da TV, sem assento.
  const tv = !!match && q.has('tv');
  const tvGrupo = !match && !!grupo && q.has('tv');
  // Assistindo (do grupo ou de sala lotada): mesma mesa da TV, sem assento.
  const vendo = !!match && q.has('ver');
  useEffect(manterPresenca, []);
  const jogo = q.get('game') ?? 'coup';
  const jogando = match ? jogo : '';
  useEffect(() => { if (jogando) marcarRecente(jogando); }, [jogando]);
  useEffect(() => { document.documentElement.toggleAttribute('data-mesa', !!match); }, [match]);
  useEffect(() => { document.documentElement.toggleAttribute('data-tv', tv || tvGrupo); }, [tv, tvGrupo]);
  return (
    <>
      {!match && <AvisoServidor />}
      <TelaErro key={busca}>
        <Suspense fallback={<TelaCarregando />}>
          {q.get('reset') ? <Redefinir token={q.get('reset')!} /> : tv ? <Tv key={`${jogo}:${match}`} game={jogo} matchID={match!} /> : vendo ? <Palco key={`${jogo}:${match}`} game={jogo} matchID={match!} /> : match ? <Sala key={`${jogo}:${match}`} game={jogo} matchID={match} /> : tvGrupo ? <TvGrupo key={grupo} id={grupo!} /> : grupo ? <Grupo id={grupo} /> : q.get('perfil') ? <Perfil /> : <Lobby />}
        </Suspense>
      </TelaErro>
      {grupo && !tvGrupo && <Opcional><Suspense fallback={null}><VozGrupo id={grupo} /></Suspense></Opcional>}
      {/* Playlist: em grupo, a mesma segue de um jogo para o outro. */}
      {(match || (grupo && !tvGrupo)) && <Opcional><Suspense fallback={null}><Musica key={grupo ?? match} game={grupo ? 'grupo' : jogo} match={grupo ?? match!} /></Suspense></Opcional>}
      {match && grupo && <GrupoBarra id={grupo} match={match} />}
      {(match || grupo) && <SairBtn grupo={grupo} match={match} />}
      {match && !tv && !vendo && <CopiarLinkBtn />}
      {match && !tv && (
        <Opcional>
          <Suspense fallback={null}>
            <ComoJogar jogo={jogo} nome={games.find((g) => g.meta.id === jogo)?.meta.nome ?? ''} className="fs-btn ajuda-btn" naMesa>?</ComoJogar>
          </Suspense>
        </Opcional>
      )}
      <FullscreenBtn />
    </>
  );
}

// Modo festa: o quadro da mesa dentro da tela da TV.
const palco = new URLSearchParams(location.search);
if (palco.has('palco')) document.documentElement.setAttribute('data-mesa', '');
createRoot(document.getElementById('root')!).render(palco.has('palco')
  ? <Suspense fallback={<TelaCarregando />}><Palco game={palco.get('game') ?? ''} matchID={palco.get('match') ?? ''} /></Suspense>
  : <App />);
