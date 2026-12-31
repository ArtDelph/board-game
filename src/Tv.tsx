import { useEffect, useState } from 'react';
import type { LobbyAPI } from 'boardgame.io';
import { clientes } from './games/clientes';
import { catalogo } from '../games/metas';
import { lobby, semSala } from './assento';
import { comRetry } from './conexao';
import { navegar } from './nav';
import { Estado, voltarLobby } from './salaUi';
import { TelaCarregando } from './TelaCarregando';

/** Modo festa (`?tv=1`): a TV não ocupa assento. Mostra o QR até a mesa completar e depois só a mesa, como espectadora. */
export function Tv({ game, matchID }: { game: string; matchID: string }) {
  const [match, setMatch] = useState<LobbyAPI.Match | null>(null);
  const [sumiu, setSumiu] = useState(false);
  const [qr, setQr] = useState('');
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

  useEffect(() => {
    let vivo = true;
    import('uqr').then(({ renderSVG }) => { if (vivo) setQr(`data:image/svg+xml,${encodeURIComponent(renderSVG(link, { border: 4 }))}`); }).catch(() => {});
    return () => { vivo = false; };
  }, [link]);

  const voltar = <button type="button" className="ui-btn ui-btn--primario" onClick={voltarLobby}>Voltar ao início</button>;
  if (!Cliente) return <Estado titulo="Jogo desconhecido" erro texto="Confira o link da TV.">{voltar}</Estado>;
  if (sumiu) return <Estado titulo="Sala encerrada" erro texto="Salas sem jogadas expiram em 30 min. Crie uma nova.">{voltar}</Estado>;
  if (!match) return <TelaCarregando texto="Abrindo a mesa…">{voltar}</TelaCarregando>;

  const faltam = match.players.filter((p) => !p.name).length;
  if (!faltam || match.gameover) return <Cliente matchID={matchID} />;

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
      </section>
    </main>
  );
}
