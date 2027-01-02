import { Fragment, lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { catalogo as games } from '../games/metas';
import { cabe, faixa } from '../games/types';
import { Aparencia } from './Aparencia';
import { chaveSala, lobby, semSala } from './assento';
import { comRetry, msgErro } from './conexao';
import { Conta, useEu } from './Conta';
import { chamar, esquecerGrupo, fuiExcluido, grupoAtivo, guardarNome, lerId, lerNome, salvarId, textoErro, type GrupoEstado, type Identidade } from './grupoApi';
import { importar } from './importar';
import { CAPAS, SOBRE, TIPOS, type Tipo } from './inicio/dados';
import { casaBusca, semAcento } from './inicio/busca';
import { FiltroRitmo, noRitmo, selo, SEM_FILTRO } from './inicio/ritmo';
import { ehNovo, lerRecentes } from './inicio/recentes';
import { MesaCadeiras } from './inicio/MesaCadeiras';
import { navegar } from './nav';
import { conta, usePresenca } from './presenca';
import { mudarPrefs, usePrefs } from './prefs';
import { ordenarJogos } from './perfil/ordem';
import { salasSalvas, type SalaSalva } from './salaUi';
import './home.css';

const Ficha = lazy(() => importar(() => import('./inicio/Ficha')).then((m) => ({ default: m.Ficha })));

const irSpa = (e: React.MouseEvent<HTMLAnchorElement>, search: string) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  navegar(search);
};

/** Aviso de convite de grupo (chega junto com a presença). */
function ConvitesGrupo() {
  const [fora, setFora] = useState<string[]>([]);
  const c = usePresenca().convites.find((x) => !fora.includes(x.grupo));
  if (!c) return null;
  const url = `?grupo=${c.grupo}`;
  return (
    <div role="status" className="hp-convite">
      <strong>{c.de} convidou você para um grupo</strong>
      <a className="hp-btn hp-btn--azul" href={url} onClick={(e) => irSpa(e, url)}>Entrar</a>
      <button type="button" className="hp-btn" onClick={() => { setFora([...fora, c.grupo]); conta(`/amigos/dispensar?grupo=${c.grupo}`, { post: true }).catch(() => {}); }}>Dispensar</button>
    </div>
  );
}

/** Atalho de volta para o grupo em que este aparelho está. */
function MeuGrupo({ id, aoSumir }: { id: string; aoSumir: () => void }) {
  const [g, setG] = useState<GrupoEstado | null>(null);
  useEffect(() => {
    let vivo = true;
    comRetry(() => chamar<GrupoEstado>(`/grupo/${id}`, {}, 'GET'), 3)
      .then((x) => { if (!vivo) return; if (fuiExcluido(x, lerId(id))) aoSumir(); else setG(x); })
      .catch((e) => { if (vivo && (e as { status?: number })?.status === 404) { esquecerGrupo(id); aoSumir(); } });
    return () => { vivo = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  async function sair() {
    if (!window.confirm('Sair do grupo?')) return;
    const eu = lerId(id);
    if (eu) await chamar(`/grupo/${id}/sair`, { token: eu.token }).catch(() => {});
    esquecerGrupo(id);
    aoSumir();
  }
  return (
    <section className="hp-continuar" aria-labelledby="meu-grupo-tit">
      <h2 id="meu-grupo-tit">Seu grupo</h2>
      <ul><li>
        <div><strong>{g?.jogo ? `Jogando ${nomeDe(g.jogo.game)}` : 'Escolhendo o jogo'}</strong><span>{g ? g.membros.map((m) => m.nome).join(', ') : 'Procurando o grupo…'}</span></div>
        <button type="button" className="hp-btn hp-btn--vermelho" onClick={() => navegar(`?grupo=${id}`)}>Voltar ao grupo</button>
        <button type="button" className="hp-btn" onClick={sair}>Sair do grupo</button>
      </li></ul>
    </section>
  );
}

const nomeDe = (gid: string) => games.find((g) => g.meta.id === gid)?.meta.nome ?? gid;

/** Salas salvas neste aparelho. As que o servidor já apagou ou que terminaram saem da lista sozinhas. */
function Continuar() {
  const [lista, setLista] = useState<SalaSalva[]>(() => salasSalvas().filter((s) => games.some((g) => g.meta.id === s.game)).slice(0, 4));
  const [quem, setQuem] = useState<Record<string, string>>({});
  useEffect(() => {
    let vivo = true;
    const tirar = (chave: string) => vivo && setLista((l) => l.filter((x) => x.chave !== chave));
    for (const s of lista) {
      comRetry(() => lobby.getMatch(s.game, s.match), 3).then((m) => {
        if (m.gameover) { try { localStorage.removeItem(chaveSala(s.game, s.match)); } catch { /* ok */ } return tirar(s.chave); }
        const nomes = m.players.filter((p) => p.name && String(p.id) !== s.playerID).map((p) => p.name).join(', ');
        if (vivo) setQuem((q) => ({ ...q, [s.chave]: nomes ? `com ${nomes}` : 'ninguém mais entrou' }));
      }).catch((e) => { if (semSala(e)) { try { localStorage.removeItem(chaveSala(s.game, s.match)); } catch { /* ok */ } tirar(s.chave); } });
    }
    return () => { vivo = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!lista.length) return null;
  return (
    <section className="hp-continuar" aria-labelledby="cont-tit">
      <h2 id="cont-tit">Partida em andamento</h2>
      <ul>
        {lista.map((s) => (
          <li key={s.chave}>
            <div><strong>{nomeDe(s.game)}</strong><span>{quem[s.chave] ?? 'Procurando a sala…'}</span></div>
            <button type="button" className="hp-btn hp-btn--vermelho" onClick={() => navegar(`?game=${s.game}&match=${s.match}`)}>Voltar à mesa</button>
            <button type="button" className="hp-limpar" aria-label={`Esquecer sala de ${nomeDe(s.game)}`} onClick={() => { try { localStorage.removeItem(s.chave); } catch { /* ok */ } setLista((l) => l.filter((x) => x.chave !== s.chave)); }}>Esquecer</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Grupo: todo mundo entra uma vez e troca de jogo junto. */
function CriarGrupo() {
  const [nome, setNome] = useState(lerNome);
  const nomeConta = useEu()?.nome ?? '';
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function criar() {
    const nm = (nomeConta || nome).trim();
    if (!nm) { setMsg('Digite seu nome para criar o grupo.'); return; }
    setBusy(true); setMsg('');
    try {
      const r = await comRetry(() => chamar<Identidade & { id: string }>('/grupo/criar', { nome: nm }));
      salvarId(r.id, { pid: r.pid, token: r.token });
      guardarNome(nm);
      navegar(`?grupo=${r.id}`);
    } catch (e) { setMsg(msgErro(e) || textoErro(e)); setBusy(false); }
  }
  return (
    <section id="grupo" className="hp-grupo" aria-labelledby="grupo-tit">
      <div>
        <h2 id="grupo-tit">Jogar com a turma</h2>
        <p>Um link só para a noite toda: vocês trocam de jogo juntos, a voz continua ligada e o placar vai somando.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); criar(); }}>
        {!nomeConta && <label className="hp-campo"><span>Seu nome</span><input value={nome} maxLength={20} required autoComplete="nickname" placeholder="Como os amigos te chamam" onChange={(e) => setNome(e.target.value)} /></label>}
        <button type="submit" className="hp-btn hp-btn--ouro" disabled={busy}>{busy ? 'Criando grupo…' : 'Criar grupo'}</button>
        <p className="hp-msg is-erro" role="status" aria-live="polite">{msg}</p>
      </form>
    </section>
  );
}

const lerN = () => { try { const n = Number(localStorage.getItem('bg:pessoas')); return n >= 1 && n <= 12 ? n : 4; } catch { return 4; } };
const Estrela = ({ cheia }: { cheia: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill={cheia ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" /></svg>
);

export function Lobby() {
  const [n, setNSalvo] = useState(lerN);
  const [tipo, setTipo] = useState<Tipo | ''>('');
  const [busca, setBusca] = useState('');
  const [ritmo, setRitmo] = useState(SEM_FILTRO);
  const [recentes] = useState(lerRecentes);
  const [todos, setTodosSalvo] = useState(() => { try { return localStorage.getItem('bg:todos') === '1'; } catch { return false; } });
  const setTodos = (v: boolean) => { setTodosSalvo(v); try { localStorage.setItem('bg:todos', v ? '1' : ''); } catch { /* so nesta visita */ } };
  const [aberto, setAberto] = useState('');
  const [meuGrupo, setMeuGrupo] = useState(grupoAtivo);
  const [roleta, setRoleta] = useState('');
  const { fav, ordem, lista: modoLista } = usePrefs();
  const giro = useRef(0);
  const parar = () => { clearTimeout(giro.current); setRoleta(''); };
  useEffect(() => () => clearTimeout(giro.current), []);
  // Tocar numa cadeira volta a filtrar por pessoas.
  const setN = (v: number) => { parar(); setTodos(false); setNSalvo(v); try { localStorage.setItem('bg:pessoas', String(v)); } catch { /* so nesta visita */ } };

  const termo = semAcento(busca);
  const ordenar = (l: typeof games) => ordenarJogos(l, fav, ordem);
  const doTipo = games.filter((g) => (!tipo || SOBRE[g.meta.id]?.[0] === tipo) && noRitmo(g.meta.id, ritmo));
  const cabem = doTipo.filter((g) => cabe(g.meta, n));
  const pessoas = n === 1 ? '1 pessoa' : `${n} pessoas`;
  // Buscar pelo nome procura em tudo: quem digita já sabe o que quer.
  const lista = ordenar(termo ? games.filter((g) => casaBusca(g.meta, termo)) : todos ? doTipo : cabem);
  const fora = doTipo.length - cabem.length;
  // Sem busca nem filtro, a lista vem dividida: favoritos primeiro, depois cada tipo.
  // Até 4 jogados há pouco, fora os favoritos.
  const ultimos = recentes.filter((id) => !fav.includes(id) && lista.some((g) => g.meta.id === id)).slice(0, 4);
  const secoes = termo || tipo || modoLista ? [{ id: 'lista', nome: '', itens: lista }] : [
    { id: 'fav', nome: 'Seus favoritos', itens: lista.filter((g) => fav.includes(g.meta.id)) },
    { id: 'rec', nome: 'Jogados recentemente', itens: ultimos.map((id) => lista.find((g) => g.meta.id === id)!) },
    ...TIPOS.map((t) => ({ id: t.id as string, nome: t.nome, itens: lista.filter((g) => !fav.includes(g.meta.id) && !ultimos.includes(g.meta.id) && SOBRE[g.meta.id]?.[0] === t.id) })),
  ].filter((s) => s.itens.length);

  /** Sorteia entre os que cabem: passa alguns nomes na mesa, freando, e abre a ficha do escolhido. */
  function sortear() {
    parar();
    const opcoes = cabem.filter((g) => g.meta.id !== 'livre');
    if (!opcoes.length) return;
    const sorte = () => opcoes[Math.floor(Math.random() * opcoes.length)].meta;
    const final = sorte();
    if (document.documentElement.hasAttribute('data-calma') || matchMedia('(prefers-reduced-motion: reduce)').matches) { setAberto(final.id); return; }
    const passo = (i: number) => {
      setRoleta(i < 9 ? sorte().nome : final.nome);
      giro.current = window.setTimeout(() => { if (i < 9) passo(i + 1); else { setRoleta(''); setAberto(final.id); } }, i < 9 ? 55 + i * i * 3 : 650);
    };
    passo(0);
  }

  const escolhido = games.find((g) => g.meta.id === aberto);
  return (
    <div className="hp">
      <header className="hp-nav">
        <a className="hp-logo" href="#topo"><span className="hp-dot" aria-hidden />Mesa &amp; Amigos</a>
        <nav aria-label="Seções">
          <a href={meuGrupo ? `?grupo=${meuGrupo}` : '#grupo'} onClick={meuGrupo ? (e) => irSpa(e, `?grupo=${meuGrupo}`) : undefined}>Grupo</a>
          <a href="#jogos">Jogos</a>
        </nav>
        <Conta />
      </header>

      <ConvitesGrupo />

      <main id="topo">
        {meuGrupo && <MeuGrupo id={meuGrupo} aoSumir={() => setMeuGrupo(null)} />}
        <Continuar />
        <section className="hp-hero">
          <div className="hp-hero__txt">
            <h1>Quantos vão <em>jogar</em> hoje?</h1>
            <p>Toque numa cadeira e veja o que dá para jogar. Escolha o jogo, crie a sala e mande o link.</p>
            <div className="hp-cta">
              <button type="button" className="hp-btn hp-btn--vermelho" onClick={sortear} disabled={!!roleta || !cabem.some((g) => g.meta.id !== 'livre')}>{roleta ? 'Sorteando…' : 'Sortear um jogo'}</button>
              <a className="hp-btn" href="#jogos" onClick={() => { setTodos(true); setBusca(''); setTipo(''); setRitmo(SEM_FILTRO); }}>Ver todos os jogos</a>
              <Aparencia />
            </div>
          </div>
          <MesaCadeiras n={n} setN={setN} sorteando={!!roleta} centro={roleta || String(n)} detalhe={roleta ? 'e o jogo é…' : cabem.length === 1 ? '1 jogo cabe' : `${cabem.length} jogos cabem`} />
        </section>

        {!meuGrupo && <CriarGrupo />}

        <section id="jogos" className="hp-sec" aria-labelledby="jogos-tit">
          <h2 id="jogos-tit">{termo ? 'Resultado da busca' : todos ? 'Todos os jogos' : <>Para <em>{pessoas}</em></>}</h2>
          {!termo && (
            <div className="hp-chips hp-quem" role="group" aria-label="Quais jogos mostrar">
              <button type="button" aria-pressed={!todos} onClick={() => setTodos(false)}>Para {pessoas} ({cabem.length})</button>
              <button type="button" aria-pressed={todos} onClick={() => setTodos(true)}>Qualquer número ({doTipo.length})</button>
            </div>
          )}
          <div className="hp-filtros">
            <div className="hp-chips" role="group" aria-label="Tipo de jogo">
              <button type="button" aria-pressed={!tipo} onClick={() => setTipo('')}>Tudo</button>
              {TIPOS.map((t) => <button key={t.id} type="button" data-tipo={t.id} aria-pressed={tipo === t.id} onClick={() => setTipo(tipo === t.id ? '' : t.id)}>{t.nome}</button>)}
            </div>
            <input type="search" value={busca} aria-label="Buscar jogo" placeholder="Nome, apelido ou tipo…" onChange={(e) => setBusca(e.target.value)} />
          </div>
          {!termo && <FiltroRitmo f={ritmo} mudar={(v) => { parar(); setRitmo(v); }} className="hp-ritmo" />}
          {lista.length === 0 && <p className="hp-msg" role="status">{termo ? `Nenhum jogo para “${busca.trim()}”. ` : `Nada com esses filtros para ${pessoas}. `}<button type="button" className="hp-limpar" onClick={() => { setBusca(''); setTipo(''); setRitmo(SEM_FILTRO); }}>Limpar filtros</button></p>}
          {secoes.map(({ nome: titulo, id: sec, itens }) => <Fragment key={sec}>
          {titulo && <h3 className="hp-secao" data-tipo={sec}>{titulo} <small>{itens.length}</small></h3>}
          <ul className="hp-jogos">
            {itens.map((g, i) => {
              const m = g.meta, f = fav.includes(m.id), ok = cabe(m, n);
              return (
                <li key={m.id} className="hp-jogo" data-tipo={SOBRE[m.id]?.[0]} data-fora={(!ok && !todos) || undefined} style={{ '--i': Math.min(i, 12) } as CSSProperties}>
                  <button type="button" className="hp-jogo__abrir" aria-haspopup="dialog" onClick={() => { parar(); setAberto(m.id); }}>
                    <span className="hp-jogo__img">{CAPAS[m.id] && <img src={CAPAS[m.id]} alt="" width={320} height={200} loading="lazy" decoding="async" />}</span>
                    <span className="hp-jogo__txt"><strong>{m.nome}</strong>{ehNovo(m.id, recentes) && <em className="hp-novo">Novo</em>}<span>{SOBRE[m.id]?.[1]}</span><b>{faixa(m)}</b>{selo(m.id) && <span>{selo(m.id)}</span>}</span>
                  </button>
                  <button type="button" className="hp-fav" aria-pressed={f} aria-label={`Favoritar ${m.nome}`} title={f ? 'Tirar dos favoritos' : 'Favoritar'}
                    onClick={() => mudarPrefs({ fav: f ? fav.filter((x) => x !== m.id) : [...fav, m.id] })}><Estrela cheia={f} /></button>
                </li>
              );
            })}
          </ul>
          </Fragment>)}
          {!termo && !todos && fora > 0 && <button type="button" className="hp-btn hp-mais" onClick={() => setTodos(true)}>{`Ver também ${fora === 1 ? 'o jogo' : `os ${fora} jogos`} para outro número`}</button>}
        </section>

      </main>

      <footer className="hp-rodape">
        <span className="hp-logo"><span className="hp-dot" aria-hidden />Mesa &amp; Amigos</span>
        <span>Sala parada some em 30 min. Pausada, espera até 3 h.</span>
      </footer>

      {escolhido && (
        <Suspense fallback={null}>
          <Ficha key={escolhido.meta.id} meta={escolhido.meta} pessoas={n} aoFechar={() => setAberto('')} />
        </Suspense>
      )}
    </div>
  );
}
