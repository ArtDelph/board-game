import { useEffect, useRef, useState } from 'react';
import { comRetry, msgErro } from './conexao';
import { catalogo as games } from '../games/metas';
import { cabe, faixa } from '../games/types';
import { lobby, sentar } from './assento';
import { ComoJogar } from './ComoJogar';
import { situacao, usePresenca } from './presenca';
import { CoupOpcoes, setupCoup, type Duq, type Emb, type Vars } from './CoupOpcoes';
import { tokenConta, Avatar, type Eu } from './Conta';
import { navegar } from './nav';
import { API, chamar, lerId, salvarId, textoErro, useGrupo, type Identidade } from './grupoApi';
import { Convite, Estado, voltarLobby } from './salaUi';
import { CAPAS } from './inicio/dados';
import { Votacao } from './Votacao';
import { TelaCarregando } from './TelaCarregando';

/** Opcoes minimas para o setup aceitar o tamanho do grupo (Saboteur >10 exige S2; EK >5 exige Party Pack). */
const setupGrupo = (jogo: string, n: number) =>
  jogo === 'saboteur' && n > 10 ? { expansao: 's2' } : jogo === 'exploding-kittens' ? { baralho: n > 5 ? 'party' : 'original', expansoes: [] } : undefined;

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
  const { g, erro, inexistente } = useGrupo(id);
  const [tentarDeNovo, setTentarDeNovo] = useState(0);
  const entrando = useRef(false);
  const presenca = usePresenca();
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
          await sentar(game, match, String(pos), g.membros[pos].nome);
        } catch (e) { setMsg(`${msgErro(e)} Use "Tentar entrar de novo".`); return; }
      }
      navegar(`?game=${game}&match=${match}&tema=${t}&grupo=${id}`);
    })();
  }, [g, eu, id, tentarDeNovo]);

  useEffect(() => {
    if (!tokenConta()) return;
    fetch(`${API}/amigos`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => setAmigos(d.amigos)).catch(() => {});
  }, []);
  async function convidar(amigo: number) {
    const r = await fetch(`${API}/amigos/convidar?${new URLSearchParams({ id: String(amigo), grupo: id })}`, { method: 'POST', headers: { authorization: `Bearer ${tokenConta()}` } });
    if (r.ok) setConvidados((s) => new Set(s).add(amigo)); else setMsg(await r.text().catch(() => 'Não consegui convidar.'));
  }

  async function entrar() {
    if (!nome.trim()) { setMsg('Digite seu nome.'); return; }
    setBusy(true); setMsg('');
    try {
      const r = await comRetry(() => chamar<Identidade>(`/grupo/${id}/entrar`, { nome: nome.trim() }));
      salvarId(id, r);
      setEu(r);
    } catch (e) { setMsg(/cheio/i.test(textoErro(e)) ? 'Grupo cheio (máximo 8 pessoas).' : msgErro(e)); } finally { setBusy(false); }
  }

  async function iniciar() {
    if (!g || !eu) return;
    const meta = games.find((x) => x.meta.id === jogoId)!.meta;
    setBusy(true);
    setMsg('');
    try {
      const { matchID } = await comRetry(() => lobby.createMatch(meta.id, { numPlayers: g.membros.length, setupData: meta.id === 'coup' ? setupCoup(emb, duq, tema, vars) : setupGrupo(meta.id, g.membros.length) }));
      await chamar(`/grupo/${id}/jogo`, { token: eu.token, game: meta.id, match: matchID, tema });
    } catch (e) { setMsg(msgErro(e)); } finally { setBusy(false); }
  }

  async function sair() {
    if (eu) await chamar(`/grupo/${id}/sair`, { token: eu.token }).catch(() => {});
    localStorage.removeItem(`bg:grupo:${id}`);
    location.href = location.pathname;
  }

  const link = `${location.origin}${location.pathname}?grupo=${id}`;
  const voltar = <button type="button" className="ui-btn" onClick={voltarLobby}>Voltar ao início</button>;
  if (inexistente) {
    localStorage.removeItem(`bg:grupo:${id}`);
    return <Estado titulo="Grupo não encontrado" erro texto="O grupo acabou ou o servidor reiniciou. Crie um grupo novo e mande o link de novo.">
      <a className="ui-btn ui-btn--primario" href={`${location.pathname}#grupo`}>Criar grupo novo</a>{voltar}
    </Estado>;
  }
  if (erro && !g) {
    return <Estado titulo="Abrindo o grupo" texto="Sem resposta do servidor; tentando de novo sozinho…">
      <button type="button" className="ui-btn ui-btn--primario" onClick={() => location.reload()}>Tentar de novo</button>{voltar}
    </Estado>;
  }
  if (!eu) {
    return (
      <main className="ui-pagina">
        <header className="ui-cab"><h1>Entrar no <em>grupo</em></h1><p className="ui-sub">A turma joga junta e troca de jogo sem sair.</p></header>
        <form className="ui-card" onSubmit={(e) => { e.preventDefault(); entrar(); }}>
          <label className="ui-campo"><span>Seu nome</span><input value={nome} maxLength={20} required autoFocus autoComplete="nickname" placeholder="Como os amigos te chamam" onChange={(e) => setNome(e.target.value)} /></label>
          {g && <p className="ui-mudo">No grupo: {g.membros.map((m) => m.nome).join(', ') || 'ninguém ainda'}</p>}
          <button type="submit" className="ui-btn ui-btn--primario" disabled={busy}>{busy ? 'Entrando…' : 'Entrar no grupo'}</button>
          {msg && <p className="ui-msg ui-msg--erro" role="alert">{msg}</p>}
          {voltar}
        </form>
      </main>
    );
  }
  if (!g) return <TelaCarregando texto="Carregando grupo…">{voltar}</TelaCarregando>;

  const lider = g.lider === eu.pid;
  const meta = games.find((x) => x.meta.id === jogoId)!.meta;
  const n = g.membros.length;
  const serve = cabe(meta, n);
  const cabem = games.filter((x) => cabe(x.meta, n));
  return (
    <main className="ui-pagina">
      <header className="ui-cab"><h1>Jogar <em>juntos</em></h1><p className="ui-sub">{n === 1 ? 'Só você por enquanto. Mande o link do grupo.' : `${n} pessoas no grupo`}</p></header>
      <section className="ui-card">
        {!!g.partidas && <h2>Placar da noite <small className="ui-mudo">{g.partidas === 1 ? '1 partida' : `${g.partidas} partidas`}</small></h2>}
        <ul className="ui-assentos" aria-label="Membros do grupo">
          {g.membros.map((m) => (
            <li key={m.pid}>
              <span className="ui-assento" data-frente={(!!m.vitorias && m.vitorias === Math.max(...g.membros.map((x) => x.vitorias ?? 0))) || undefined}>
                <small>{m.pid === g.lider ? 'Líder' : 'Membro'}{m.pid === eu.pid ? ' · você' : ''}</small>
                {m.nome}
                {!!g.partidas && <small className="gr-vit">{m.vitorias === 1 ? '1 vitória' : `${m.vitorias ?? 0} vitórias`}</small>}
              </span>
              {lider && m.pid !== eu.pid && (
                <button type="button" className="ui-btn" onClick={() => chamar(`/grupo/${id}/lider`, { token: eu.token, novo: String(m.pid) }).catch((e) => setMsg(textoErro(e)))}>Tornar líder</button>
              )}
            </li>
          ))}
        </ul>
        <button type="button" className="ui-btn" onClick={sair}>Sair do grupo</button>
      </section>
      <section className="ui-card"><Convite link={link} titulo="Link do grupo" /></section>

      {amigos.length > 0 && (
        <section className="ui-card">
          <h2>Convidar amigos</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
            {[...amigos].sort((a, b) => Number(b.id in presenca.online) - Number(a.id in presenca.online)).map((a) => (
              <li key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Avatar eu={a} size={28} /><strong style={{ flex: 1, textAlign: 'left' }}>{a.nome}<small className="gr-situacao" data-online={a.id in presenca.online || undefined}>{situacao(presenca, a.id)}</small></strong>
                <button type="button" className="ui-btn" disabled={convidados.has(a.id)} onClick={() => convidar(a.id)}>{convidados.has(a.id) ? 'Convidado' : 'Convidar'}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Votacao g={g} eu={eu} lider={lider} onEscolher={setJogoId} />

      <section className="ui-card">
        {lider ? (
          <>
            <h2>Escolha o jogo</h2>
            <p className="ui-mudo">{cabem.length} jogos cabem {n === 1 ? '1 pessoa' : `${n} pessoas`}</p>
            <div className="gr-jogos" role="group" aria-label="Jogo">
              {[...cabem, ...games.filter((x) => !cabem.includes(x))].map(({ meta: m }) => (
                <button key={m.id} type="button" aria-pressed={m.id === jogoId} disabled={!cabe(m, n)} onClick={() => setJogoId(m.id)}>
                  {CAPAS[m.id] && <img src={CAPAS[m.id]} alt="" loading="lazy" />}<strong>{m.nome}</strong><span>{faixa(m)}</span>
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
            {!serve && <p className="ui-msg ui-msg--erro" role="alert">{meta.nome} é para {faixa(meta)}; o grupo tem {n}.</p>}
            <ComoJogar jogo={meta.id} nome={meta.nome} />
            <button type="button" className="ui-btn ui-btn--primario" disabled={!serve || busy} onClick={iniciar}>{busy ? 'Criando…' : `Jogar ${meta.nome} com o grupo`}</button>
          </>
        ) : (
          <><ComoJogar jogo={g.jogo?.game ?? jogoId} nome={games.find((x) => x.meta.id === (g.jogo?.game ?? jogoId))!.meta.nome} />
          <p className="ui-mudo" role="status">Aguardando o líder ({g.membros.find((m) => m.pid === g.lider)?.nome}) escolher o jogo…</p></>
        )}
        {msg && <p className="ui-msg" role="status">{msg}</p>}
        {g.jogo && msg && <button type="button" className="ui-btn" onClick={() => { entrando.current = false; setMsg(''); setTentarDeNovo((x) => x + 1); }}>Tentar entrar de novo</button>}
      </section>
    </main>
  );
}
