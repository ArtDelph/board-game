import { useEffect, useRef, useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import type { LobbyAPI } from 'boardgame.io';
import { clientes } from './games/clientes';
import { tokenConta } from './Conta';
import { API } from './grupoApi';
import { comRetry, msgErro } from './conexao';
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
    comRetry(() => lobby.getMatch(game, matchID)).then((m) => {
      if (!m.players.find((p) => String(p.id) === cred.playerID)?.name) { localStorage.removeItem(chave); setCred(null); }
    }).catch((e) => {
      if (/404|not found/i.test(String(e))) { localStorage.removeItem(chave); setCred(null); }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!cred) comRetry(() => lobby.getMatch(game, matchID)).then((m) => { setErro(''); setMatch(m); }).catch((e) => setErro(msgErro(e)));
  }, [cred, game, matchID]);

  const tentou = useRef(false);
  const [logado, setLogado] = useState(!!tokenConta());
  // Logado: entra sozinho no primeiro assento livre com o nome da conta.
  useEffect(() => {
    if (cred || !match || tentou.current || !logado) return;
    tentou.current = true;
    fetch(`${API}/conta/eu`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((u) => entrar(u.nome))
      .catch(() => { tentou.current = false; setLogado(false); });
  }, [match, cred]); // eslint-disable-line react-hooks/exhaustive-deps

  async function entrar(nomeJogador: string) {
    try {
      const livre = match?.players.find((p) => !p.name);
      if (!livre) { setErro('Sala cheia.'); return; }
      const playerID = String(livre.id);
      const { playerCredentials } = await comRetry(() => lobby.joinMatch(game, matchID, { playerID, playerName: nomeJogador || `Jogador ${livre.id + 1}` }));
      const tk = tokenConta();
      if (tk) {
        const q = new URLSearchParams({ matchID, playerID, credentials: playerCredentials });
        fetch(`${API}/conta/assento?${q}`, { method: 'POST', headers: { authorization: `Bearer ${tk}` } }).catch(() => {});
      }
      const c = { playerID, credentials: playerCredentials };
      localStorage.setItem(chave, JSON.stringify(c));
      setCred(c);
    } catch (e) {
      setErro(msgErro(e));
      tentou.current = false;
    }
  }

  if (!Cliente) return <main className="ui-pagina"><p className="ui-msg ui-msg--erro" role="alert">Jogo desconhecido: {game}</p></main>;
  if (cred) return <Cliente matchID={matchID} playerID={cred.playerID} credentials={cred.credentials} />;
  const livres = match?.players.filter((p) => !p.name) ?? [];
  const ocupados = match?.players.filter((p) => p.name) ?? [];
  return (
    <main className="ui-pagina">
      <header className="ui-cab">
        <p className="ui-pre">Sala {matchID}</p>
        <h1>Entrar na <em>mesa</em></h1>
      </header>
      <section className="ui-card">
        {!match && !erro && <p className="ui-mudo" role="status">Carregando sala…</p>}
        {match && ocupados.length > 0 && <p className="ui-mudo">Na mesa: {ocupados.map((p) => p.name).join(', ')}</p>}
        {match && livres.length === 0 && <p className="ui-mudo">Sala cheia.</p>}
        {match && livres.length > 0 && logado && <p className="ui-mudo" role="status">Entrando com a sua conta…</p>}
        {match && livres.length > 0 && !logado && (
          <form onSubmit={(e) => { e.preventDefault(); entrar(nome.trim()); }}>
            <label className="ui-campo">
              <span>Seu nome</span>
              <input value={nome} maxLength={20} autoComplete="nickname" placeholder="Como os amigos te chamam" onChange={(e) => setNome(e.target.value)} />
            </label>
            <button type="submit" className="hp-btn hp-btn--cheio">Entrar</button>
          </form>
        )}
        <ComoJogar jogo={game} nome={games.find((g) => g.meta.id === game)?.meta.nome ?? game} />
      </section>
      {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
    </main>
  );
}
