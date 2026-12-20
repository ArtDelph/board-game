import { useEffect, useRef, useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { comRetry, msgErro } from './conexao';
import { games } from '../games';
import { ComoJogar } from './ComoJogar';
import { CoupOpcoes, setupCoup, type Duq, type Emb, type Vars } from './CoupOpcoes';
import { tokenConta, Avatar, type Eu } from './Conta';
import { navegar } from './nav';
import { API, chamar, lerId, salvarId, useGrupo, type Identidade } from './grupoApi';

const lobby = new LobbyClient({ server: API });

/** Sala de espera do grupo: lider escolhe o jogo e todos entram juntos nos assentos. */
export function Grupo({ id }: { id: string }) {
  const [eu, setEu] = useState<Identidade | null>(() => lerId(id));
  const [nome, setNome] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [jogoId, setJogoId] = useState(games[0].meta.id);
  const [tema, setTema] = useState('funbox');
  const [emb, setEmb] = useState<Emb>('');
  const [duq, setDuq] = useState<Duq>('');
  const [vars, setVars] = useState<Vars>({});
  const { g, erro } = useGrupo(id);
  const entrando = useRef(false);
  const [amigos, setAmigos] = useState<Pick<Eu, 'id' | 'nome' | 'avatar'>[]>([]);
  const [convidados, setConvidados] = useState<Set<number>>(new Set());

  // Quando o lider inicia um jogo, cada membro pega o assento da sua posicao e vai para a sala.
  useEffect(() => {
    if (!g?.jogo || !eu || entrando.current) return;
    const { game, match, tema: t } = g.jogo;
    const pos = g.membros.findIndex((m) => m.pid === eu.pid);
    entrando.current = true;
    (async () => {
      const chave = `bg:${game}:${match}`;
      if (!localStorage.getItem(chave) && pos >= 0 && pos < g.jogo!.n) {
        try {
          const { playerCredentials } = await comRetry(() => lobby.joinMatch(game, match, { playerID: String(pos), playerName: g.membros[pos].nome }));
          localStorage.setItem(chave, JSON.stringify({ playerID: String(pos), credentials: playerCredentials }));
        } catch (e) { setMsg(msgErro(e)); entrando.current = false; return; }
      }
      navegar(`?game=${game}&match=${match}&tema=${t}&grupo=${id}`);
    })();
  }, [g, eu, id]);

  useEffect(() => {
    if (!tokenConta()) return;
    fetch(`${API}/amigos`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => setAmigos(d.amigos)).catch(() => {});
  }, []);
  async function convidar(amigo: number) {
    const r = await fetch(`${API}/amigos/convidar?${new URLSearchParams({ id: String(amigo), grupo: id })}`, { method: 'POST', headers: { authorization: `Bearer ${tokenConta()}` } });
    if (r.ok) setConvidados((s) => new Set(s).add(amigo)); else setMsg(await r.text());
  }

  async function entrar() {
    try {
      const r = await chamar<Identidade>(`/grupo/${id}/entrar`, { nome });
      salvarId(id, r);
      setEu(r);
    } catch (e) { setMsg(String(e)); }
  }

  async function iniciar() {
    if (!g || !eu) return;
    const meta = games.find((x) => x.meta.id === jogoId)!.meta;
    setBusy(true);
    setMsg('');
    try {
      const { matchID } = await comRetry(() => lobby.createMatch(meta.id, { numPlayers: g.membros.length, setupData: meta.id === 'coup' ? setupCoup(emb, duq, tema, vars) : undefined }));
      await chamar(`/grupo/${id}/jogo`, { token: eu.token, game: meta.id, match: matchID, tema });
    } catch (e) { setMsg(msgErro(e)); } finally { setBusy(false); }
  }

  async function sair() {
    if (eu) await chamar(`/grupo/${id}/sair`, { token: eu.token }).catch(() => {});
    localStorage.removeItem(`bg:grupo:${id}`);
    location.href = location.pathname;
  }

  const link = `${location.origin}${location.pathname}?grupo=${id}`;
  if (erro && !g) return <main className="ui-pagina"><p className="ui-msg ui-msg--erro" role="alert">Grupo não encontrado ou servidor fora do ar.</p><a className="hp-btn" href={location.pathname}>Voltar ao lobby</a></main>;
  if (!eu) {
    return (
      <main className="ui-pagina">
        <header className="ui-cab"><p className="ui-pre">Grupo {id}</p><h1>Entrar no <em>grupo</em></h1></header>
        <form className="ui-card" onSubmit={(e) => { e.preventDefault(); entrar(); }}>
          <label className="ui-campo"><span>Seu nome</span><input value={nome} maxLength={20} placeholder="Como os amigos te chamam" onChange={(e) => setNome(e.target.value)} /></label>
          <button type="submit" className="hp-btn">Entrar</button>
          {msg && <p className="ui-msg ui-msg--erro" role="alert">{msg}</p>}
        </form>
      </main>
    );
  }
  if (!g) return <main className="ui-pagina"><p className="ui-mudo" role="status">Carregando grupo…</p></main>;

  const lider = g.lider === eu.pid;
  const meta = games.find((x) => x.meta.id === jogoId)!.meta;
  const n = g.membros.length;
  const cabe = n >= meta.minPlayers && n <= meta.maxPlayers;
  return (
    <main className="ui-pagina">
      <header className="ui-cab"><p className="ui-pre">Grupo {id}</p><h1>Jogar <em>juntos</em></h1></header>
      <section className="ui-card">
        <ul className="ui-assentos" aria-label="Membros do grupo">
          {g.membros.map((m) => (
            <li key={m.pid}>
              <span className="ui-assento ui-assento--ocupado">
                <small>{m.pid === g.lider ? '👑 Líder' : 'Membro'}{m.pid === eu.pid ? ' · você' : ''}</small>
                {m.nome}
              </span>
              {lider && m.pid !== eu.pid && (
                <button type="button" className="ui-btn" onClick={() => chamar(`/grupo/${id}/lider`, { token: eu.token, novo: String(m.pid) })}>Tornar líder</button>
              )}
            </li>
          ))}
        </ul>
        <div>
          <button type="button" className="hp-btn" onClick={() => navigator.clipboard.writeText(link).then(() => setMsg('Link do grupo copiado.'))}>Copiar link do grupo</button>
          <button type="button" className="hp-btn" onClick={sair}>Sair do grupo</button>
        </div>
      </section>

      {amigos.length > 0 && (
        <section className="ui-card">
          <h2>Convidar amigos</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
            {amigos.map((a) => (
              <li key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Avatar eu={a} size={28} /><strong style={{ flex: 1 }}>{a.nome}</strong>
                <button type="button" className="ui-btn" disabled={convidados.has(a.id)} onClick={() => convidar(a.id)}>{convidados.has(a.id) ? 'Convidado' : 'Convidar'}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="ui-card">
        {lider ? (
          <>
            <h2>Escolha o jogo</h2>
            <div role="group" aria-label="Jogo">
              {games.map((x) => (
                <button key={x.meta.id} type="button" className="ui-btn" aria-pressed={x.meta.id === jogoId} style={x.meta.id === jogoId ? { background: '#f2b632' } : undefined} onClick={() => setJogoId(x.meta.id)}>
                  {x.meta.nome} ({x.meta.minPlayers}–{x.meta.maxPlayers})
                </button>
              ))}
            </div>
            {jogoId === 'coup' && (
              <label className="ui-campo"><span>Tema das cartas</span>
                <select value={tema} onChange={(e) => setTema(e.target.value)}><option value="funbox">Funbox</option><option value="classico">Clássico</option></select>
              </label>
            )}
            {jogoId === 'coup' && (
              <CoupOpcoes emb={emb} setEmb={setEmb} duq={duq} setDuq={setDuq} tema={tema} vars={vars} setVars={setVars} />
            )}
            {!cabe && <p className="ui-msg ui-msg--erro">{meta.nome} precisa de {meta.minPlayers}–{meta.maxPlayers} jogadores; o grupo tem {n}.</p>}
            <ComoJogar jogo={meta.id} nome={meta.nome} />
            <button type="button" className="hp-btn" disabled={!cabe || busy} onClick={iniciar}>{busy ? 'Criando…' : `Jogar ${meta.nome} com o grupo`}</button>
          </>
        ) : (
          <><ComoJogar jogo={g.jogo?.game ?? jogoId} nome={games.find((x) => x.meta.id === (g.jogo?.game ?? jogoId))!.meta.nome} />
          <p className="ui-mudo" role="status">Aguardando o líder ({g.membros.find((m) => m.pid === g.lider)?.nome}) escolher o jogo…</p></>
        )}
        {msg && <p className="ui-msg" role="status">{msg}</p>}
      </section>
    </main>
  );
}
