import { useEffect, useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import type { LobbyAPI } from 'boardgame.io';
import { clientes } from './games/clientes';
import { tokenConta } from './Conta';
import { API } from './grupoApi';
import { ComoJogar } from './ComoJogar';
import { games } from '../games';

const lobby = new LobbyClient({ server: API });
type Cred = { playerID: string; credentials: string };

/** Sala por link: ?game=coup&match=ID. Credenciais guardadas em localStorage. */
export function Sala({ game, matchID }: { game: string; matchID: string }) {
  const chave = `bg:${game}:${matchID}`;
  const [cred, setCred] = useState<Cred | null>(() => JSON.parse(localStorage.getItem(chave) ?? 'null'));
  const [match, setMatch] = useState<LobbyAPI.Match | null>(null);
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const Cliente = clientes[game];

  // Reconexao: credencial salva so vale se a partida ainda existe e o assento continua ocupado.
  useEffect(() => {
    if (!cred) return;
    lobby.getMatch(game, matchID).then((m) => {
      if (!m.players.find((p) => String(p.id) === cred.playerID)?.name) { localStorage.removeItem(chave); setCred(null); }
    }).catch((e) => {
      if (/404|not found/i.test(String(e))) { localStorage.removeItem(chave); setCred(null); }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!cred) lobby.getMatch(game, matchID).then(setMatch).catch((e) => setErro(String(e)));
  }, [cred, game, matchID]);

  async function entrar(playerID: string) {
    try {
      const { playerCredentials } = await lobby.joinMatch(game, matchID, { playerID, playerName: nome || `Jogador ${Number(playerID) + 1}` });
      const tk = tokenConta();
      if (tk) {
        const q = new URLSearchParams({ matchID, playerID, credentials: playerCredentials });
        fetch(`${API}/conta/assento?${q}`, { method: 'POST', headers: { authorization: `Bearer ${tk}` } }).catch(() => {});
      }
      const c = { playerID, credentials: playerCredentials };
      localStorage.setItem(chave, JSON.stringify(c));
      setCred(c);
    } catch (e) {
      setErro(String(e));
    }
  }

  if (!Cliente) return <main className="ui-pagina"><p className="ui-msg ui-msg--erro" role="alert">Jogo desconhecido: {game}</p></main>;
  if (cred) return <Cliente matchID={matchID} playerID={cred.playerID} credentials={cred.credentials} />;
  const livres = match?.players.filter((p) => !p.name) ?? [];
  return (
    <main className="ui-pagina">
      <header className="ui-cab">
        <p className="ui-pre">Sala {matchID}</p>
        <h1>Escolha seu <em>assento</em></h1>
      </header>
      <section className="ui-card">
        <label className="ui-campo">
          <span>Seu nome</span>
          <input value={nome} maxLength={20} autoComplete="nickname" placeholder="Como os amigos te chamam" onChange={(e) => setNome(e.target.value)} />
        </label>
        {!match && !erro && <p className="ui-mudo" role="status">Carregando sala…</p>}
        {match && (
          <ul className="ui-assentos" aria-label="Assentos">
            {match.players.map((p) => (
              <li key={p.id}>
                {p.name ? (
                  <span className="ui-assento ui-assento--ocupado">
                    <small>Assento {p.id + 1}</small>
                    {p.name}
                  </span>
                ) : (
                  <button type="button" className="ui-assento" onClick={() => entrar(String(p.id))}>
                    <small>Assento {p.id + 1}</small>
                    Sentar aqui
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {match && livres.length === 0 && <p className="ui-mudo">Sala cheia.</p>}
        <ComoJogar jogo={game} nome={games.find((g) => g.meta.id === game)?.meta.nome ?? game} />
      </section>
      {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
    </main>
  );
}
