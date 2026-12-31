import { useCallback, useEffect, useRef, useState } from 'react';
import type { LobbyAPI } from 'boardgame.io';
import { clientes } from './games/clientes';
import { sincronizarEu, tokenConta } from './Conta';
import { API, chamar, guardarNome, lerNome } from './grupoApi';
import { comRetry, msgErro } from './conexao';
import { ComoJogar } from './ComoJogar';
import { Carregando, Convite, Estado, voltarLobby } from './salaUi';
import { catalogo as games } from '../games/metas';
import { TelaCarregando } from './TelaCarregando';
import { navegar } from './nav';
import { chaveSala, lerCred, lobby, semSala, sentar, type Cred } from './assento';

type Fase = 'carregando' | 'ok' | 'inexistente' | 'erro';

type Pausa = { pausadaEm: number | null; expiraEm: number | null; max?: number };
const hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Estado de pausa da sala (GET a cada 20s, único por sala). Pausada = guardada ate 3 h sem jogadas; qualquer jogada despausa. */
function usePausa(matchID: string) {
  const [p, setP] = useState<Pausa | null>(null);
  const ler = useCallback(() => fetch(`${API}/partida/${matchID}/pausa`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null)).then((x) => x && setP(x)).catch(() => {}), [matchID]);
  useEffect(() => {
    ler();
    const t = setInterval(() => { if (document.visibilityState !== 'hidden') ler(); }, 20000);
    return () => clearInterval(t);
  }, [ler]);
  return [p, setP] as const;
}

/** Botao fixo Pausar/Retomar (6o slot da fileira do topo) com a hora limite quando pausada. */
function PausaBtn({ matchID, cred, p, setP }: { matchID: string; cred: Cred; p: Pausa | null; setP: (v: Pausa) => void }) {
  const [busy, setBusy] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const pausada = !!p?.pausadaEm && !!p.expiraEm && p.expiraEm > Date.now();
  async function alternar() {
    setBusy(true); setFalhou(false);
    try {
      const r = await fetch(`${API}/partida/${matchID}/pausa`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...cred, pausar: !pausada }) });
      if (r.ok) setP(await r.json()); else setFalhou(true);
    } catch { setFalhou(true); } finally { setBusy(false); }
  }
  const dica = falhou ? 'Não consegui mudar a pausa. Toque para tentar de novo.' : pausada ? `Sala pausada: guardada até ${hora(p!.expiraEm!)}. Clique para retomar (qualquer jogada também retoma).` : 'Pausar sala: guarda a partida por até 3 h sem jogadas (sem pausa, sala parada expira em 30 min).';
  return (
    <button type="button" className={`fs-btn pausa-btn${pausada ? ' is-pausada' : ''}${falhou ? ' is-falha' : ''}`} onClick={alternar} disabled={busy} aria-label={dica} title={dica} aria-pressed={pausada}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        {pausada ? <path d="M7 5l12 7-12 7z" /> : <path d="M6 5h4v14H6zM14 5h4v14h-4z" />}
      </svg>
      {pausada && <span className="pausa-txt" role="status">até {hora(p!.expiraEm!)}</span>}
    </button>
  );
}

/** Botao fixo Desfazer (5o slot da fileira do topo): volta a ultima jogada, so para quem a fez. */
function DesfazerBtn({ matchID, cred }: { matchID: string; cred: Cred }) {
  const [busy, setBusy] = useState(false);
  async function desfazer() {
    if (!confirm('Desfazer a sua última jogada?')) return;
    setBusy(true);
    try {
      const r = await fetch(`${API}/partida/${matchID}/desfazer`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cred) });
      if (!r.ok) alert('Não consegui desfazer. Tente de novo.');
      else { const { erro } = await r.json(); if (erro) alert(erro); }
    } catch { alert('Sem conexão com o servidor.'); } finally { setBusy(false); }
  }
  const dica = 'Desfazer a sua última jogada';
  return (
    <button type="button" className="fs-btn desfazer-btn" onClick={desfazer} disabled={busy} aria-label={dica} title={dica}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-4" />
      </svg>
    </button>
  );
}

/** Sala por link: ?game=coup&match=ID. Credenciais guardadas em localStorage. */
export function Sala({ game, matchID }: { game: string; matchID: string }) {
  const chave = chaveSala(game, matchID);
  const [cred, setCred] = useState<Cred | null>(() => lerCred(game, matchID));
  const [match, setMatch] = useState<LobbyAPI.Match | null>(null);
  const [fase, setFase] = useState<Fase>('carregando');
  const [nome, setNome] = useState(lerNome);
  const [erro, setErro] = useState('');
  const [entrando, setEntrando] = useState(false);
  const Cliente = clientes[game];
  const [pausa, setPausa] = usePausa(matchID);
  const nomeJogo = games.find((g) => g.meta.id === game)?.meta.nome ?? game;
  const temaUrl = new URLSearchParams(location.search).get('tema');
  const link = `${location.origin}${location.pathname}?${new URLSearchParams({ game, match: matchID, ...(temaUrl ? { tema: temaUrl } : {}) })}`;
  const montado = useRef(true);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso && montado.current) setFase('carregando');
    try {
      const m = await comRetry(() => lobby.getMatch(game, matchID));
      if (montado.current) { setMatch(m); setFase('ok'); }
      return m;
    } catch (e) {
      if (!montado.current) return null;
      if (semSala(e)) setFase('inexistente');
      else if (!silencioso) { setErro(msgErro(e)); setFase('erro'); }
      return null;
    }
  }, [game, matchID]);

  // Reconexao: credencial salva so vale se a partida ainda existe e o assento continua ocupado.
  useEffect(() => {
    if (!cred || !Cliente) return;
    let vivo = true;
    comRetry(() => lobby.getMatch(game, matchID)).then((m) => {
      if (!vivo) return;
      if (!m.players.find((p) => String(p.id) === cred.playerID)?.name) {
        try { localStorage.removeItem(chave); } catch { /* ok */ }
        setMatch(m); setFase('ok'); setCred(null);
      }
    }).catch((e) => {
      if (!vivo) return;
      if (semSala(e)) { try { localStorage.removeItem(chave); } catch { /* ok */ } setFase('inexistente'); setCred(null); }
    });
    return () => { vivo = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fora da mesa: carrega e atualiza os assentos a cada 4s.
  useEffect(() => {
    if (cred || !Cliente) return;
    if (fase !== 'inexistente') void carregar();
    const t = setInterval(() => { if (document.visibilityState !== 'hidden') void carregar(true); }, 4000);
    return () => clearInterval(t);
  }, [cred, carregar, Cliente]); // eslint-disable-line react-hooks/exhaustive-deps

  const tentou = useRef(false);
  const [logado, setLogado] = useState(!!tokenConta());
  // Logado: entra sozinho no primeiro assento livre com o nome da conta.
  useEffect(() => {
    if (cred || !match || match.gameover || tentou.current || !logado || !match.players.some((p) => !p.name)) return;
    tentou.current = true;
    let vivo = true;
    sincronizarEu()
      .then((u) => { if (!vivo) return; if (u) void entrar(u.nome); else setLogado(false); })
      .catch(() => { if (vivo) setLogado(false); });
    return () => { vivo = false; };
  }, [match, cred]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Busca o estado atual antes de sentar; se o assento foi pego no meio, tenta o próximo livre uma vez. */
  async function entrar(nomeJogador: string) {
    if (nomeJogador) guardarNome(nomeJogador);
    setEntrando(true); setErro('');
    try {
      for (let t = 0; t < 2; t++) {
        const m = (await carregar(true)) ?? match;
        if (!montado.current) return;
        const livre = m?.players.find((p) => !p.name);
        if (!m || !livre) { setErro(m ? 'Sala lotada.' : 'Não consegui ler a sala. Tente de novo.'); setLogado(false); return; }
        const playerID = String(livre.id);
        try {
          const novaCred = await sentar(game, matchID, playerID, nomeJogador || `Jogador ${livre.id + 1}`);
          if (montado.current) setCred(novaCred);
          return;
        } catch (e) {
          if (!montado.current) return;
          if (semSala(e)) { setFase('inexistente'); return; }
          if (t === 1) { setErro(msgErro(e)); setLogado(false); }
        }
      }
    } finally { if (montado.current) setEntrando(false); }
  }

  if (!Cliente) {
    return <Estado titulo="Jogo desconhecido" erro texto={`O link aponta para "${game}", que não existe aqui. Confira o link com quem convidou.`}>
      <button type="button" className="ui-btn ui-btn--primario" onClick={voltarLobby}>Voltar ao início</button>
    </Estado>;
  }
  if (cred) return <><Cliente matchID={matchID} playerID={cred.playerID} credentials={cred.credentials} /><DesfazerBtn matchID={matchID} cred={cred} /><PausaBtn matchID={matchID} cred={cred} p={pausa} setP={setPausa} /></>;

  const voltar = <button type="button" className="ui-btn" onClick={voltarLobby}>Voltar ao início</button>;
  if (fase === 'carregando' && !match) {
    return <TelaCarregando texto="Carregando sala…">{voltar}</TelaCarregando>;
  }
  if (fase === 'inexistente') {
    return <Estado titulo="Sala encerrada por inatividade" erro texto="Salas sem jogadas expiram em 30 min (pausadas, em até 3 h). Também pode ser um link errado.">
      <button type="button" className="ui-btn ui-btn--primario" onClick={voltarLobby}>Criar nova sala</button>{voltar}
    </Estado>;
  }
  if (fase === 'erro' && !match) {
    return <Estado titulo="Não consegui abrir a sala" erro texto={erro}>
      <button type="button" className="ui-btn ui-btn--primario" onClick={() => carregar()}>Tentar de novo</button>{voltar}
    </Estado>;
  }
  if (match?.gameover) {
    return <Estado titulo="Partida encerrada" texto="Esta partida já terminou. Crie uma nova sala para jogar de novo.">
      <button type="button" className="ui-btn ui-btn--primario" onClick={voltarLobby}>Criar nova sala</button>{voltar}
    </Estado>;
  }

  const players = match?.players ?? [];
  /** Sala ainda vazia vira modo festa com líder (grupo). Com gente sentada, a TV só acompanha esta mesa. */
  async function usarComoTv() {
    if (players.every((p) => !p.name)) {
      try {
        const { id } = await comRetry(() => chamar<{ id: string }>('/grupo/criar', { tv: '1' }));
        navegar(`?grupo=${id}&tv=1`);
      } catch (e) { setErro(msgErro(e)); }
    } else navegar(`${new URL(link).search}&tv=1`);
  }
  const pausada = !!pausa?.pausadaEm && !!pausa.expiraEm && pausa.expiraEm > Date.now();
  const livres = players.filter((p) => !p.name).length;
  const ehDesktop = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;
  return (
    <main className="ui-pagina">
      <header className="ui-cab">
        <h1>Mesa de <em>{nomeJogo}</em></h1>
        <p className="ui-sub">{livres === 0 ? 'Sem lugar livre' : livres === 1 ? 'Falta só você' : `${livres} lugares livres`}</p>
      </header>
      <section className="ui-card" aria-labelledby="sala-jogadores">
        <h2 id="sala-jogadores">Quem já entrou <small className="ui-mudo">({players.length - livres}/{players.length})</small></h2>
        {livres === players.length
          ? <p className="ui-mudo">Ninguém ainda.</p>
          : <ul className="ui-assentos">{players.filter((p) => p.name).map((p) => <li key={p.id}><span className="ui-assento">{p.name}</span></li>)}</ul>}
        {pausada && <p className="ui-mudo" role="status">Sala pausada: guardada até {hora(pausa!.expiraEm!)}.</p>}
        {livres === 0 && <p className="ui-msg ui-msg--erro" role="alert">Sala lotada. Peça um novo link a quem criou a sala.</p>}
        {livres > 0 && logado && <Carregando texto="Entrando com a sua conta…" />}
        {livres > 0 && !logado && (
          <form className="ui-form" onSubmit={(e) => { e.preventDefault(); if (!entrando) entrar(nome.trim()); }}>
            <label className="ui-campo">
              <span>Seu nome</span>
              <input value={nome} maxLength={20} autoComplete="nickname" autoFocus={ehDesktop} placeholder="Como os amigos te chamam…" onChange={(e) => setNome(e.target.value)} />
            </label>
            <button type="submit" className="ui-btn ui-btn--primario" disabled={entrando}>{entrando ? 'Entrando…' : 'Entrar na partida'}</button>
          </form>
        )}
        {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
        <div className="ui-link"><ComoJogar jogo={game} nome={nomeJogo} />{voltar}<button type="button" className="ui-btn" title="Modo festa: esta tela vira a mesa, com QR code, sem ocupar lugar" onClick={() => void usarComoTv()}>Usar como TV</button></div>
      </section>
      <section className="ui-card"><Convite link={link} titulo="Link de convite" /></section>
    </main>
  );
}
