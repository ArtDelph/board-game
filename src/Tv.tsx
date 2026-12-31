import { Suspense, useEffect, useRef, useState } from 'react';
import type { LobbyAPI } from 'boardgame.io';
import { clientes } from './games/clientes';
import { catalogo } from '../games/metas';
import { lobby, semSala } from './assento';
import { comRetry } from './conexao';
import { navegar } from './nav';
import { Estado, voltarLobby } from './salaUi';
import { TelaCarregando } from './TelaCarregando';
import { useGrupo } from './grupoApi';

function telaCheia() {
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  else el.webkitRequestFullscreen?.();
}

/** Coluna à direita reservada para os botões fixos (tela cheia e sair). */
const COLUNA = 60;
const MINIMO = 0.35;

/** Há área grande da mesa rolando ou cortada? Listas (histórico) rolam de propósito e não contam. */
function sobra(doc: Document) {
  const tela = doc.documentElement;
  return [tela, ...doc.querySelectorAll<HTMLElement>('body, body *')].some((el) => {
    if (el.clientWidth < tela.clientWidth * 0.5 || el.clientHeight < tela.clientHeight * 0.3 || /^(UL|OL)$/.test(el.tagName)) return false;
    if (el.scrollHeight - el.clientHeight <= 6 && el.scrollWidth - el.clientWidth <= 6) return false;
    return el === tela || el === doc.body || doc.defaultView!.getComputedStyle(el).overflowY !== 'visible';
  });
}

/** A mesa roda num quadro maior que a TV e é reduzida até caber inteira, sem rolagem (o controle remoto não rola).
 *  Num quadro próprio, `dvh` e media queries de qualquer jogo acompanham o tamanho virtual. */
function Mesa({ src }: { src: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [tela, setTela] = useState(() => ({ l: innerWidth, a: innerHeight }));
  const [k, setK] = useState(1);
  useEffect(() => {
    const f = () => { setTela({ l: innerWidth, a: innerHeight }); setK(1); };
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, []);
  // Só diminui (até a tela mudar de tamanho), para não ficar oscilando.
  useEffect(() => {
    let esperou = false;
    const t = setInterval(() => {
      const doc = ref.current?.contentDocument;
      // TV antiga: o CSS ainda está sendo traduzido; mede do começo quando terminar.
      if (doc?.documentElement.hasAttribute('data-css-pendente')) { esperou = true; return; }
      if (esperou) { esperou = false; setK(1); return; }
      if (doc?.body && sobra(doc)) setK((v) => Math.max(MINIMO, v * 0.93));
    }, 500);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="tv-palco">
      <iframe ref={ref} src={src} title="Mesa" allow="autoplay" style={{ width: (tela.l - COLUNA) / k, height: tela.a / k, transform: `scale(${k})` }} />
    </div>
  );
}

/** Conteúdo do quadro (`?palco=1`): só a mesa, como espectadora, sem botões flutuantes. */
export function Palco({ game, matchID }: { game: string; matchID: string }) {
  const Cliente = clientes[game];
  return Cliente ? <Suspense fallback={<TelaCarregando />}><Cliente matchID={matchID} /></Suspense> : null;
}

function useQr(link: string) {
  const [qr, setQr] = useState('');
  useEffect(() => {
    let vivo = true;
    import('uqr').then(({ renderSVG }) => { if (vivo) setQr(`data:image/svg+xml,${encodeURIComponent(renderSVG(link, { border: 4 }))}`); }).catch(() => {});
    return () => { vivo = false; };
  }, [link]);
  return qr;
}

/** Modo festa de grupo (`?grupo=ID&tv=1`): o primeiro a escanear é o líder e escolhe o jogo no celular; a TV acompanha. */
export function TvGrupo({ id }: { id: string }) {
  const { g, erro, inexistente } = useGrupo(id);
  const link = `${location.origin}${location.pathname}?grupo=${id}`;
  const qr = useQr(link);
  const voltar = <button type="button" className="ui-btn ui-btn--primario" onClick={voltarLobby}>Voltar ao início</button>;
  if (inexistente) return <Estado titulo="Sala encerrada" erro texto="Abra o modo festa de novo para gerar outro QR code.">{voltar}</Estado>;
  if (!g) return <TelaCarregando texto={erro ? 'Sem conexão, tentando de novo…' : 'Abrindo a sala…'}>{voltar}</TelaCarregando>;
  if (g.jogo) {
    const { game, match, tema } = g.jogo;
    return <Mesa key={match} src={`?${new URLSearchParams({ game, match, tema, palco: '1' })}`} />;
  }
  const lider = g.membros.find((m) => m.pid === g.lider);
  return (
    <main className="tv">
      {qr ? <img className="tv-qr" src={qr} alt="QR code para entrar na sala" /> : <div className="tv-qr" />}
      <section className="tv-lado">
        <h1>Modo festa</h1>
        <p>Aponte a câmera do celular para o código. Quem entrar primeiro é o líder e escolhe o jogo.</p>
        <h2 role="status">{lider ? `${lider.nome} é o líder` : 'Esperando o líder…'}</h2>
        {!!g.membros.length && <ul className="ui-assentos">{g.membros.map((m) => <li key={m.pid}><span className="ui-assento">{m.nome}</span></li>)}</ul>}
        <p className="tv-link">{link}</p>
        <button type="button" className="ui-btn ui-btn--primario" autoFocus onClick={telaCheia}>Tela cheia</button>
      </section>
    </main>
  );
}

/** Modo festa (`?tv=1`): a TV não ocupa assento. Mostra o QR até a mesa completar e depois só a mesa, como espectadora. */
export function Tv({ game, matchID }: { game: string; matchID: string }) {
  const [match, setMatch] = useState<LobbyAPI.Match | null>(null);
  const [sumiu, setSumiu] = useState(false);
  const Cliente = clientes[game];
  const tema = new URLSearchParams(location.search).get('tema');
  const params = { game, match: matchID, ...(tema ? { tema } : {}) };
  // Link dos celulares: o da sala, sem o `tv`.
  const link = `${location.origin}${location.pathname}?${new URLSearchParams(params)}`;

  useEffect(() => {
    let vivo = true;
    const ler = async () => {
      try {
        const m = (await comRetry(() => lobby.getMatch(game, matchID))) as LobbyAPI.Match & { nextMatchID?: string };
        if (!vivo) return;
        // Revanche pedida nos celulares: a TV vai junto para a sala nova.
        if (m.nextMatchID) navegar(`?${new URLSearchParams({ ...params, match: m.nextMatchID, tv: '1' })}`);
        else setMatch(m);
      } catch (e) { if (vivo && semSala(e)) setSumiu(true); }
    };
    void ler();
    const t = setInterval(ler, 3000);
    return () => { vivo = false; clearInterval(t); };
  }, [game, matchID]); // eslint-disable-line react-hooks/exhaustive-deps

  const qr = useQr(link);

  const voltar = <button type="button" className="ui-btn ui-btn--primario" onClick={voltarLobby}>Voltar ao início</button>;
  if (!Cliente) return <Estado titulo="Jogo desconhecido" erro texto="Confira o link da TV.">{voltar}</Estado>;
  if (sumiu) return <Estado titulo="Sala encerrada" erro texto="Salas sem jogadas expiram em 30 min. Crie uma nova.">{voltar}</Estado>;
  if (!match) return <TelaCarregando texto="Abrindo a mesa…">{voltar}</TelaCarregando>;

  const faltam = match.players.filter((p) => !p.name).length;
  if (!faltam || match.gameover) return <Mesa key={matchID} src={`?${new URLSearchParams({ ...params, palco: '1' })}`} />;

  return (
    <main className="tv">
      {qr ? <img className="tv-qr" src={qr} alt="QR code para entrar na partida" /> : <div className="tv-qr" />}
      <section className="tv-lado">
        <h1>{catalogo.find((g) => g.meta.id === game)?.meta.nome ?? game}</h1>
        <p>Aponte a câmera do celular para o código e entre na mesa.</p>
        <h2 role="status">{faltam === 1 ? 'Falta 1 pessoa' : `Faltam ${faltam} pessoas`}</h2>
        <ul className="ui-assentos">
          {match.players.map((p) => <li key={p.id}>{p.name
            ? <span className="ui-assento">{p.name}</span>
            : <span className="ui-assento ui-assento--livre">esperando…</span>}</li>)}
        </ul>
        <p className="tv-link">{link}</p>
        {/* Controle da TV: o botão já vem focado, é só apertar OK. */}
        <button type="button" className="ui-btn ui-btn--primario" autoFocus onClick={telaCheia}>Tela cheia</button>
      </section>
    </main>
  );
}
