import { useCallback, useEffect, useRef, useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import type { LobbyAPI } from 'boardgame.io';
import { clientes } from './games/clientes';
import { tokenConta } from './Conta';
import { API } from './grupoApi';
import { comRetry, msgErro } from './conexao';
import { ComoJogar } from './ComoJogar';
import { Carregando, Convite, Estado, voltarLobby } from './salaUi';
import { games } from '../games';
import { dadosJogador } from './prefs';

const lobby = new LobbyClient({ server: API });
type Cred = { playerID: string; credentials: string };
type Fase = 'carregando' | 'ok' | 'inexistente' | 'erro';

/** 404 da partida (nao confundir com "Game not found" = servidor desatualizado). */
const semSala = (e: unknown) => {
  const s = `${(e as Error)?.message ?? e} ${String((e as { details?: unknown })?.details ?? '')}`;
  return /404|not found/i.test(s) && !/Game .* not found/i.test(s);
};
const lerCred = (chave: string): Cred | null => {
  try { const c = JSON.parse(localStorage.getItem(chave) ?? 'null'); return c?.credentials ? c : null; } catch { return null; }
};

type Pausa = { pausadaEm: number | null; expiraEm: number | null; max?: number };
const hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Estado de pausa da sala (GET a cada 20s). Pausada = guardada ate 3 h sem jogadas; qualquer jogada despausa. */
function usePausa(matchID: string) {
  const [p, setP] = useState<Pausa | null>(null);
  const ler = useCallback(() => fetch(`${API}/partida/${matchID}/pausa`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null)).then((x) => x && setP(x)).catch(() => {}), [matchID]);
  useEffect(() => {
    ler();
    const t = setInterval(() => { if (document.visibilityState !== 'hidden') ler(); }, 20000);
    return () => clearInterval(t);
  }, [ler]);
  return [p, setP, ler] as const;
}

/** Botao fixo Pausar/Retomar (5o slot da fileira do topo) com a hora limite quando pausada. */
function PausaBtn({ matchID, cred }: { matchID: string; cred: Cred }) {
  const [p, setP] = usePausa(matchID);
  const [busy, setBusy] = useState(false);
  const pausada = !!p?.pausadaEm && !!p.expiraEm && p.expiraEm > Date.now();
  async function alternar() {
    setBusy(true);
    try {
      const r = await fetch(`${API}/partida/${matchID}/pausa`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...cred, pausar: !pausada }) });
      if (r.ok) setP(await r.json());
    } catch { /* rede: o proximo GET corrige */ } finally { setBusy(false); }
  }
  const dica = pausada ? `Sala pausada: guardada até ${hora(p!.expiraEm!)}. Clique para retomar (qualquer jogada também retoma).` : 'Pausar sala: guarda a partida por até 3 h sem jogadas (sem pausa, sala parada expira em 30 min).';
  return (
    <button type="button" className={`fs-btn pausa-btn${pausada ? ' is-pausada' : ''}`} onClick={alternar} disabled={busy} aria-label={dica} title={dica} aria-pressed={pausada}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        {pausada ? <path d="M7 5l12 7-12 7z" /> : <path d="M6 5h4v14H6zM14 5h4v14h-4z" />}
      </svg>
      {pausada && <span className="pausa-txt" role="status">até {hora(p!.expiraEm!)}</span>}
    </button>
  );
}

/** Sala por link: ?game=coup&match=ID. Credenciais guardadas em localStorage. */
export function Sala({ game, matchID }: { game: string; matchID: string }) {
  const chave = `bg:${game}:${matchID}`;
  const [cred, setCred] = useState<Cred | null>(() => lerCred(chave));
  const [match, setMatch] = useState<LobbyAPI.Match | null>(null);
  const [fase, setFase] = useState<Fase>('carregando');
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const [entrando, setEntrando] = useState(false);
  const Cliente = clientes[game];
  const [pausa] = usePausa(matchID);
  const nomeJogo = games.find((g) => g.meta.id === game)?.meta.nome ?? game;
  const link = `${location.origin}${location.pathname}?${new URLSearchParams({ game, match: matchID, ...(new URLSearchParams(location.search).get('tema') ? { tema: new URLSearchParams(location.search).get('tema')! } : {}) })}`;

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setFase('carregando');
    try {
      const m = await comRetry(() => lobby.getMatch(game, matchID));
      setMatch(m); setFase('ok');
      return m;
    } catch (e) {
      if (semSala(e)) setFase('inexistente');
      else if (!silencioso) { setErro(msgErro(e)); setFase('erro'); }
      return null;
    }
  }, [game, matchID]);

  // Reconexao: credencial salva so vale se a partida ainda existe e o assento continua ocupado.
  useEffect(() => {
    if (!cred || !Cliente) return;
    comRetry(() => lobby.getMatch(game, matchID)).then((m) => {
      if (!m.players.find((p) => String(p.id) === cred.playerID)?.name) { localStorage.removeItem(chave); setCred(null); }
    }).catch((e) => { if (semSala(e)) { localStorage.removeItem(chave); setCred(null); } });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fora da mesa: carrega e atualiza os assentos a cada 4s.
  useEffect(() => {
    if (cred || !Cliente) return;
    carregar();
    const t = setInterval(() => { if (document.visibilityState !== 'hidden') carregar(true); }, 4000);
    return () => clearInterval(t);
  }, [cred, carregar, Cliente]);

  const tentou = useRef(false);
  const [logado, setLogado] = useState(!!tokenConta());
  // Logado: entra sozinho no primeiro assento livre com o nome da conta.
  useEffect(() => {
    if (cred || !match || match.gameover || tentou.current || !logado || !match.players.some((p) => !p.name)) return;
    tentou.current = true;
    fetch(`${API}/conta/eu`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((u) => entrar(u.nome))
      .catch(() => setLogado(false));
  }, [match, cred]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Busca o estado atual antes de sentar; se o assento foi pego no meio, tenta o próximo livre uma vez. */
  async function entrar(nomeJogador: string) {
    setEntrando(true); setErro('');
    try {
      for (let t = 0; t < 2; t++) {
        const m = (await carregar(true)) ?? match;
        const livre = m?.players.find((p) => !p.name);
        if (!m || !livre) { setErro(m ? 'Sala lotada: todos os assentos foram ocupados.' : 'Não consegui ler a sala. Tente de novo.'); setLogado(false); return; }
        const playerID = String(livre.id);
        try {
          const { playerCredentials } = await comRetry(() => lobby.joinMatch(game, matchID, { playerID, playerName: nomeJogador || `Jogador ${livre.id + 1}`, data: dadosJogador() }));
          const tk = tokenConta();
          if (tk) {
            const q = new URLSearchParams({ matchID, playerID, credentials: playerCredentials });
            fetch(`${API}/conta/assento?${q}`, { method: 'POST', headers: { authorization: `Bearer ${tk}` } }).catch(() => {});
          }
          const c = { playerID, credentials: playerCredentials };
          localStorage.setItem(chave, JSON.stringify({ ...c, t: Date.now() }));
          setCred(c);
          return;
        } catch (e) {
          if (semSala(e)) { setFase('inexistente'); return; }
          if (t === 1) { setErro(msgErro(e)); setLogado(false); }
        }
      }
    } finally { setEntrando(false); }
  }

  if (!Cliente) {
    return <Estado titulo="Jogo desconhecido" erro texto={`O link aponta para "${game}", que não existe aqui. Confira o link com quem convidou.`}>
      <button type="button" className="ui-btn ui-btn--primario" onClick={voltarLobby}>Voltar ao lobby</button>
    </Estado>;
  }
  if (cred) return <><Cliente matchID={matchID} playerID={cred.playerID} credentials={cred.credentials} /><PausaBtn matchID={matchID} cred={cred} /></>;

  const voltar = <button type="button" className="ui-btn" onClick={voltarLobby}>Voltar ao lobby</button>;
  if (fase === 'carregando' && !match) {
    return <main className="ui-pagina"><header className="ui-cab"><p className="ui-pre">{nomeJogo}</p><h1>Abrindo a <em>sala</em></h1></header>
      <section className="ui-card"><Carregando texto="Carregando sala…" />{voltar}</section></main>;
  }
  if (fase === 'inexistente') {
    return <Estado titulo="Sala encerrada por inatividade" erro texto="Salas sem jogadas expiram em 30 min (pausadas, em até 3 h). Também pode ser um link errado.">
      <a className="ui-btn ui-btn--primario" href={`${location.pathname}#mesa`}>Criar nova sala</a>{voltar}
    </Estado>;
  }
  if (fase === 'erro' && !match) {
    return <Estado titulo="Não consegui abrir a sala" erro texto={erro}>
      <button type="button" className="ui-btn ui-btn--primario" onClick={() => carregar()}>Tentar de novo</button>{voltar}
    </Estado>;
  }
  if (match?.gameover) {
    return <Estado titulo="Partida encerrada" texto="Esta partida já terminou. Crie uma nova sala para jogar de novo.">
      <a className="ui-btn ui-btn--primario" href={`${location.pathname}#mesa`}>Criar nova sala</a>{voltar}
    </Estado>;
  }

  const players = match?.players ?? [];
  const pausada = !!pausa?.pausadaEm && !!pausa.expiraEm && pausa.expiraEm > Date.now();
  const livres = players.filter((p) => !p.name).length;
  return (
    <main className="ui-pagina">
      <header className="ui-cab">
        <p className="ui-pre">{nomeJogo} · {players.length} lugares</p>
        <h1>Entrar na <em>mesa</em></h1>
      </header>
      <section className="ui-card" aria-labelledby="sala-assentos">
        <h2 id="sala-assentos">Assentos <small className="ui-mudo">({players.length - livres}/{players.length})</small></h2>
        <ul className="ui-assentos">
          {players.map((p) => (
            <li key={p.id}>
              <span className={`ui-assento${p.name ? '' : ' ui-assento--livre'}`}>
                <small>Assento {p.id + 1}</small>{p.name ?? 'Livre'}
              </span>
            </li>
          ))}
        </ul>
        {pausada && <p className="ui-mudo" role="status">Sala pausada: guardada até {hora(pausa!.expiraEm!)}.</p>}
        {livres === 0 && <p className="ui-msg ui-msg--erro" role="alert">Sala lotada. Peça um novo link a quem criou a sala.</p>}
        {livres > 0 && logado && <Carregando texto="Entrando com a sua conta…" />}
        {livres > 0 && !logado && (
          <form className="ui-form" onSubmit={(e) => { e.preventDefault(); if (!entrando) entrar(nome.trim()); }}>
            <label className="ui-campo">
              <span>Seu nome</span>
              <input value={nome} maxLength={20} autoComplete="nickname" autoFocus placeholder="Como os amigos te chamam" onChange={(e) => setNome(e.target.value)} />
            </label>
            <button type="submit" className="ui-btn ui-btn--primario" disabled={entrando}>{entrando ? 'Entrando…' : 'Sentar e jogar'}</button>
          </form>
        )}
        {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
        <div className="ui-link"><ComoJogar jogo={game} nome={nomeJogo} />{voltar}</div>
      </section>
      <section className="ui-card"><Convite link={link} titulo="Link de convite" /></section>
    </main>
  );
}
