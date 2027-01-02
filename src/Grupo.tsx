import { useEffect, useRef, useState } from 'react';
import { comRetry, msgErro } from './conexao';
import { catalogo as games } from '../games/metas';
import { situacao, usePresenca } from './presenca';
import { tokenConta, Avatar, type Eu } from './Conta';
import { mudarMusica } from './musica/loja';
import { ChatGrupo } from './ChatGrupo';
import { EscolherJogo } from './EscolherJogo';
import { API, atualizarGrupo, chamar, esquecerGrupo, guardarNome, lerId, lerNome, quemJoga, salvarId, textoErro, useGrupo, type Identidade } from './grupoApi';
import { assistir, irParaMesa, minhaCadeira, saiDaMesa } from './grupoJogo';
import { Carregando, Convite, Estado, voltarLobby } from './salaUi';
import { ResumoNoite } from './ResumoNoite';
import { TelaCarregando } from './TelaCarregando';

/** Página do grupo: quem está, o link e a escolha do próximo jogo. A mesa abre sozinha para todos. */
export function Grupo({ id }: { id: string }) {
  const [eu, setEu] = useState<Identidade | null>(() => lerId(id));
  const [nome, setNome] = useState(lerNome);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [contaEntra, setContaEntra] = useState(() => !!tokenConta());
  const { g, erro, inexistente } = useGrupo(id);
  const entrando = useRef(false);
  // A mesma chave em toda tentativa: resposta perdida não cria uma segunda pessoa.
  const chave = useRef(Math.random().toString(36).slice(2) + Date.now().toString(36));
  const presenca = usePresenca();
  const [amigos, setAmigos] = useState<Pick<Eu, 'id' | 'nome' | 'avatar'>[]>([]);
  const [convidados, setConvidados] = useState<Set<number>>(new Set());

  async function abrirMesa() {
    if (!g || !eu || entrando.current) return;
    entrando.current = true; setMsg('');
    try { await irParaMesa(g, eu); } catch (e) { setMsg(msgErro(e)); } finally { entrando.current = false; }
  }
  // Jogo escolhido: quem tem cadeira vai direto para a mesa (menos quem saiu dela de propósito).
  const partida = g?.jogo?.match;
  useEffect(() => {
    if (!partida || !g?.jogo || g.jogo.acabou || saiDaMesa(partida)) return;
    // Quem pediu para só olhar vai direto assistir.
    if (eu && minhaCadeira(g, eu) === null && g.membros.find((m) => m.pid === eu.pid)?.olha) assistir(g);
    else void abrirMesa();
  }, [partida, !!eu]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (inexistente) esquecerGrupo(id); }, [inexistente, id]);
  useEffect(() => {
    if (!tokenConta()) return;
    fetch(`${API}/amigos`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => setAmigos(d.amigos)).catch(() => {});
  }, []);
  // Com conta, o link já põe a pessoa no grupo.
  const tentou = useRef(false);
  useEffect(() => {
    if (eu || !g || !contaEntra || tentou.current) return;
    tentou.current = true;
    fetch(`${API}/conta/eu`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject())).then((u) => entrar(u.nome)).catch(() => {}).finally(() => setContaEntra(false));
  }, [g, eu]); // eslint-disable-line react-hooks/exhaustive-deps

  async function convidar(amigo: number) {
    const r = await fetch(`${API}/amigos/convidar?${new URLSearchParams({ id: String(amigo), grupo: id })}`, { method: 'POST', headers: { authorization: `Bearer ${tokenConta()}` } });
    if (r.ok) setConvidados((s) => new Set(s).add(amigo)); else setMsg(await r.text().catch(() => 'Não consegui convidar.'));
  }
  async function entrar(comNome: string, soVer = false) {
    const nm = comNome.trim();
    if (!nm) { setMsg('Digite seu nome.'); return; }
    setBusy(true); setMsg('');
    try {
      const r = await comRetry(() => chamar<Identidade>(`/grupo/${id}/entrar`, { nome: nm, chave: chave.current }));
      salvarId(id, r); guardarNome(nm);
      if (soVer) await chamar(`/grupo/${id}/olhar`, { token: r.token, sim: '1' });
      setEu(r);
      void atualizarGrupo(id);
      if (soVer && g?.jogo && !g.jogo.acabou) assistir(g);
    } catch (e) { setMsg(/cheio/i.test(textoErro(e)) ? 'Grupo cheio (máximo 12 pessoas).' : msgErro(e)); } finally { setBusy(false); }
  }
  const acao = (caminho: string, p: Record<string, string>) =>
    chamar(`/grupo/${id}/${caminho}`, { token: eu!.token, ...p }).then(() => atualizarGrupo(id)).catch((e) => setMsg(msgErro(e)));
  async function sair() {
    if (eu) await chamar(`/grupo/${id}/sair`, { token: eu.token }).catch(() => {});
    esquecerGrupo(id);
    location.href = location.pathname;
  }

  const link = `${location.origin}${location.pathname}?grupo=${id}`;
  const voltar = <button type="button" className="ui-btn" onClick={voltarLobby}>Voltar ao início</button>;
  if (inexistente) {
    return <Estado titulo="Grupo não encontrado" erro texto="Este grupo já acabou. Crie um novo e mande o link de novo.">
      <a className="ui-btn ui-btn--primario" href={`${location.pathname}#grupo`}>Criar grupo novo</a>{voltar}
    </Estado>;
  }
  if (erro && !g) {
    return <Estado titulo="Abrindo o grupo" texto="Sem resposta do servidor; tentando de novo sozinho…">
      <button type="button" className="ui-btn ui-btn--primario" onClick={() => location.reload()}>Tentar de novo</button>{voltar}
    </Estado>;
  }
  if (!g) return <TelaCarregando texto="Carregando grupo…">{voltar}</TelaCarregando>;
  const membro = eu && g.membros.find((m) => m.pid === eu.pid);
  if (!eu || !membro) {
    return (
      <main className="ui-pagina">
        <header className="ui-cab"><h1>Entrar no <em>grupo</em></h1><p className="ui-sub">{g.membros.length ? `Já estão aqui: ${g.membros.map((m) => m.nome).join(', ')}` : 'Ninguém chegou ainda'}</p></header>
        {eu && g.expulsos?.includes(eu.pid) && <p className="ui-msg ui-msg--erro" role="alert">O líder excluiu você do grupo.</p>}
        {contaEntra && !eu ? <section className="ui-card"><Carregando texto="Entrando com a sua conta…" /></section> : (
          <form className="ui-card" onSubmit={(e) => { e.preventDefault(); void entrar(nome); }}>
            <label className="ui-campo"><span>Seu nome</span><input value={nome} maxLength={20} required autoFocus autoComplete="nickname" placeholder="Como os amigos te chamam" onChange={(e) => setNome(e.target.value)} /></label>
            <button type="submit" className="ui-btn ui-btn--primario" disabled={busy}>{busy ? 'Entrando…' : 'Entrar no grupo'}</button>
            <button type="button" className="ui-btn" disabled={busy} onClick={() => void entrar(nome, true)}>Entrar só para assistir</button>
            {msg && <p className="ui-msg ui-msg--erro" role="alert">{msg}</p>}
            {voltar}
          </form>
        )}
      </main>
    );
  }

  const lider = g.lider === eu.pid;
  const n = quemJoga(g).length;
  const frente = Math.max(0, ...g.membros.map((x) => x.vitorias ?? 0));
  const jogoAtual = g.jogo && games.find((x) => x.meta.id === g.jogo!.game)?.meta.nome;
  return (
    <main className="ui-pagina gr-pagina">
      <header className="ui-cab"><h1>Jogar <em>juntos</em></h1><p className="ui-sub">{g.membros.length === 1 ? 'Só você por enquanto. Mande o link do grupo.' : n === g.membros.length ? `${n} pessoas prontas` : `${n} de ${g.membros.length} jogam a próxima`}</p></header>

      {g.jogo && jogoAtual && (
        <section className="ui-card gr-agora" role="status">
          <h2>{g.jogo.acabou ? `${jogoAtual}: partida encerrada` : `Jogando ${jogoAtual}`}</h2>
          {minhaCadeira(g, eu) !== null
            ? <button type="button" className="ui-btn ui-btn--primario" onClick={abrirMesa}>{g.jogo.acabou ? 'Ver a mesa' : 'Voltar à mesa'}</button>
            : (
              <>
                <p className="ui-mudo">{membro.olha ? 'Você está só olhando.' : 'Você entra na próxima partida.'} Enquanto isso, já pode {lider ? 'escolher' : 'pedir'} o próximo jogo.</p>
                <button type="button" className="ui-btn ui-btn--primario" onClick={() => assistir(g)}>{g.jogo.acabou ? 'Ver a mesa' : 'Assistir'}</button>
              </>
            )}
        </section>
      )}

      <section className="ui-card">
        <h2>{g.partidas ? <>Placar da noite <small className="ui-mudo">{g.partidas === 1 ? '1 partida' : `${g.partidas} partidas`}</small></> : 'Quem está aqui'}</h2>
        <ul className="gr-gente" aria-label="Membros do grupo">
          {g.membros.map((m) => {
            const estado = m.aqui === false ? 'fora do site' : m.olha ? 'só olhando' : 'joga a próxima';
            return (
              <li key={m.pid} data-fora={m.aqui === false || m.olha || undefined}>
                <strong>{m.nome}{m.pid === eu.pid && ' (você)'}</strong>
                <small>{m.pid === g.lider ? `Líder, ${estado}` : estado}</small>
                {!!g.partidas && <b data-frente={(frente > 0 && m.vitorias === frente) || undefined}>{m.vitorias === 1 ? '1 vitória' : `${m.vitorias ?? 0} vitórias`}</b>}
                <span className="gr-acoes">
                  {(lider || m.pid === eu.pid) && m.aqui !== false && <button type="button" className="ui-btn" onClick={() => acao('olhar', { pid: String(m.pid), sim: m.olha ? '0' : '1' })}>{m.olha ? 'Volta a jogar' : 'Só olhar'}</button>}
                  {lider && m.pid !== eu.pid && m.aqui !== false && <button type="button" className="ui-btn" onClick={() => acao('lider', { novo: String(m.pid) })}>Tornar líder</button>}
                  {lider && m.pid !== eu.pid && <button type="button" className="ui-btn" onClick={() => { if (window.confirm(`Excluir ${m.nome} do grupo?`)) void acao('excluir', { pid: String(m.pid) }); }}>Excluir</button>}
                </span>
              </li>
            );
          })}
        </ul>
        {!!g.partidas && <ResumoNoite noite={{ partidas: g.partidas, jogados: g.jogados ?? [], membros: g.membros }} />}
        <Convite link={link} titulo="Link do grupo" />
        {msg && <p className="ui-msg ui-msg--erro" role="alert">{msg}</p>}
      </section>

      {amigos.length > 0 && (
        <details className="ui-card gr-amigos">
          <summary>Convidar amigos da conta</summary>
          <ul>
            {[...amigos].sort((a, b) => Number(b.id in presenca.online) - Number(a.id in presenca.online)).map((a) => (
              <li key={a.id}>
                <Avatar eu={a} size={28} /><strong>{a.nome}<small className="gr-situacao" data-online={a.id in presenca.online || undefined}>{situacao(presenca, a.id)}</small></strong>
                <button type="button" className="ui-btn" disabled={convidados.has(a.id)} onClick={() => convidar(a.id)}>{convidados.has(a.id) ? 'Convidado' : 'Convidar'}</button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <ChatGrupo g={g} eu={eu} />
      <button type="button" className="ui-btn" onClick={() => mudarMusica({ aberto: true })}>🎵 Playlist do grupo</button>

      <section className="ui-card">
        <h2>{lider ? 'Escolha o próximo jogo' : 'Peça o próximo jogo'}</h2>
        <EscolherJogo g={g} eu={eu} />
      </section>
      <button type="button" className="ui-btn" onClick={sair}>Sair do grupo</button>
    </main>
  );
}
