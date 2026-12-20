import { useEffect, useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { comRetry, msgErro } from './conexao';
import { games } from '../games';
import { PACOTES, validarPacotes } from '../games/unstable/cartas';
import { MODOS, validarModo, type Modo } from '../games/unstable/modos';
import { BARALHOS, EXPANSOES, validarSetup as validarEk } from '../games/exploding-kittens/cartas';
import { Conta, tokenConta } from './Conta';
import { ComoJogar } from './ComoJogar';
import { CoupOpcoes, rotuloCoup, setupCoup, type Duq, type Emb, type Vars } from './CoupOpcoes';
import { API, chamar, salvarId, type Identidade } from './grupoApi';
import capaCoup from '../assets/originais/coup/capa.jpg';
import capaDixit from '../assets/dixit/01.jpeg';
import capaSkull from '../assets/skull/capa.svg';
import capaSaboteur from '../assets/saboteur/capa.jpg';
import capaUnstable from '../assets/unstable/capa.png';
import capaEk from '../assets/exploding-kittens/capa.png';
import pecaXadrez from '../assets/xadrez/wN.svg';
import './home.css';

// Dama: tabuleiro desenhado em SVG (sem foto disponivel).
const capaDama = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 48"><rect width="80" height="48" fill="#f7f0df"/>' +
  [...Array(48)].map((_, i) => {
    const c = i % 8, r = Math.floor(i / 8);
    if ((r + c) % 2 === 0) return '';
    const x = c * 10, y = r * 8;
    const peca = r < 2 ? '#1b2250' : r > 3 ? '#d8432a' : '';
    return `<rect x="${x}" y="${y}" width="10" height="8" fill="#8a5a3c"/>` + (peca ? `<ellipse cx="${x + 5}" cy="${y + 4}" rx="3.6" ry="3" fill="${peca}" stroke="#f7f0df" stroke-width=".6"/>` : '');
  }).join('') + '</svg>');
const CAPAS: Record<string, string> = { coup: capaCoup, dixit: capaDixit, xadrez: pecaXadrez, dama: capaDama, skull: capaSkull, saboteur: capaSaboteur, unstable: capaUnstable, 'unstable-solo': capaUnstable, 'exploding-kittens': capaEk };

const SERVER = API;
const lobby = new LobbyClient({ server: SERVER });

const TEMAS = [
  { id: 'funbox', nome: 'Funbox', sub: 'Fotos da edição brasileira' },
  { id: 'classico', nome: 'Clássico', sub: 'Ilustração vetorial' },
];
const EM_BREVE = [
  { nome: 'Em breve', sub: 'Novo jogo', cor: 'hp-c2' },
  { nome: 'Em breve', sub: 'Novo jogo', cor: 'hp-c3' },
  { nome: 'Modo livre', sub: 'Mesa sandbox', cor: 'hp-c4' },
];

/** Aviso de convite de grupo (consulta a cada 15s quando logado). */
function ConvitesGrupo() {
  const [cs, setCs] = useState<{ grupo: string; de: string }[]>([]);
  const auth = () => ({ authorization: `Bearer ${tokenConta()}` });
  useEffect(() => {
    if (!tokenConta()) return;
    const ler = () => fetch(`${API}/amigos`, { headers: auth() }).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => setCs(d.convites)).catch(() => {});
    ler();
    const t = setInterval(ler, 15000);
    return () => clearInterval(t);
  }, []);
  const c = cs[0];
  if (!c) return null;
  return (
    <div role="status" style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', padding: '10px 16px', background: '#f2b632', color: '#1b2250' }}>
      <strong>{c.de} convidou você para um grupo</strong>
      <a className="hp-btn hp-btn--azul" href={`?grupo=${c.grupo}`}>Entrar</a>
      <button type="button" className="hp-btn" onClick={() => { fetch(`${API}/amigos/dispensar?grupo=${c.grupo}`, { method: 'POST', headers: auth() }); setCs((l) => l.slice(1)); }}>Dispensar</button>
    </div>
  );
}

export function Lobby() {
  const [id, setId] = useState(games[0].meta.id);
  const entry = games.find((g) => g.meta.id === id)!;
  const { meta } = entry;
  const [n, setN] = useState(meta.recommended[0]);
  const [tema, setTema] = useState('funbox');
  const [emb, setEmb] = useState<Emb>('');
  const [duq, setDuq] = useState<Duq>('');
  const [vars, setVars] = useState<Vars>({});
  const [s2, setS2] = useState(false);
  const [exps, setExps] = useState<string[]>([]);
  const [unModo, setUnModo] = useState<Modo>('classico');
  const [ekBar, setEkBar] = useState('original');
  const [ekExp, setEkExp] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Saboteur: ate 10 jogadores no jogo base; a expansao Saboteur 2 vai ate 12.
  const ekInfo = BARALHOS.find((b) => b.id === ekBar)!;
  const maxJog = meta.id === 'saboteur' && !s2 ? 10 : meta.id === 'exploding-kittens' ? ekInfo.jog[1] : meta.maxPlayers;
  const minJog = meta.id === 'exploding-kittens' ? ekInfo.jog[0] : meta.minPlayers;
  const ajustar = (d: number) => setN((v) => Math.min(maxJog, Math.max(minJog, v + d)));

  async function criar() {
    setBusy(true);
    setMsg('');
    try {
      const { matchID } = await comRetry(() => lobby.createMatch(meta.id, { numPlayers: n, setupData: meta.id === 'coup' ? setupCoup(emb, duq, tema, vars) : meta.id === 'saboteur' && s2 ? { expansao: 's2' } : meta.id === 'unstable' && (exps.length || unModo !== 'classico') ? { ...(exps.length ? { pacotes: validarPacotes(exps) } : {}), ...(unModo !== 'classico' ? { modo: validarModo(unModo) } : {}) } : meta.id === 'exploding-kittens' ? validarEk({ baralho: ekBar, expansoes: ekExp }, n) : undefined }));
      // Entra direto na sala; o link pode ser copiado pelo botao no canto da tela.
      location.href = `${location.pathname}?game=${meta.id}&match=${matchID}&tema=${tema}`;
    } catch (e) {
      setMsg(msgErro(e));
    } finally {
      setBusy(false);
    }
  }

  const [nomeGrupo, setNomeGrupo] = useState('');
  const [nomeConta, setNomeConta] = useState('');
  // Com conta: o nome vem dela, sem campo para digitar.
  useEffect(() => {
    if (!tokenConta()) return;
    fetch(`${API}/conta/eu`, { headers: { authorization: `Bearer ${tokenConta()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject())).then((u) => setNomeConta(u.nome)).catch(() => {});
  }, []);
  async function criarGrupo() {
    try {
      const r = await chamar<Identidade & { id: string }>('/grupo/criar', { nome: nomeConta || nomeGrupo });
      salvarId(r.id, { pid: r.pid, token: r.token });
      location.href = `${location.pathname}?grupo=${r.id}`;
    } catch (e) { setMsg(String(e)); }
  }

  return (
    <div className="hp">
      <header className="hp-nav">
        <a className="hp-logo" href="#topo"><span className="hp-dot" aria-hidden />Mesa &amp; Amigos</a>
        <nav aria-label="Seções">
          <a href="#jogos">Jogos</a>
          <a href="#mesa">Configurar mesa</a>
        </nav>
        <Conta />
        <a className="hp-btn hp-btn--azul" href="#mesa">Criar sala</a>
      </header>

      <ConvitesGrupo />

      <main id="topo">
        <section className="hp-hero">
          <div className="hp-hero__txt">
            <span className="hp-tag">Jogos de tabuleiro entre amigos</span>
            <h1>Chame a turma. <em>Monte a mesa.</em> Jogue.</h1>
            <p>Regras automáticas, vídeo, voz e chat na mesma sala. Ajuste a partida antes de entrar e mande o link.</p>
            <div className="hp-cta">
              <a className="hp-btn hp-btn--vermelho" href="#mesa">Configurar e criar sala</a>
              <a className="hp-btn" href="#jogos">Ver jogos</a>
            </div>
          </div>
          <div className="hp-hero__arte" aria-hidden>
            <div className="hp-carta hp-carta--a"><b>Duque</b><i>♛</i></div>
            <div className="hp-carta hp-carta--b"><b>Assassino</b><i>†</i></div>
            <div className="hp-carta hp-carta--c"><b>Condessa</b><i>✦</i></div>
            <div className="hp-nota">Blefe<br />com classe!</div>
          </div>
        </section>
        <ul className="hp-faixa">
          <li>Regras automáticas</li><li>Salas por link</li><li>Vídeo e voz</li><li>Reconexão</li><li>2–6 jogadores</li>
        </ul>

        <section id="jogos" className="hp-sec">
          <div className="hp-sec__cab">
            <span className="hp-pre">Catálogo</span>
            <h2>Escolha o <em>jogo.</em></h2>
          </div>
          <div className="hp-jogos">
            {games.map((g) => (
              <button
                key={g.meta.id}
                type="button"
                className={`hp-jogo hp-c1${g.meta.id === id ? ' is-sel' : ''}`}
                aria-pressed={g.meta.id === id}
                onClick={() => {
                  setId(g.meta.id); setN(g.meta.recommended[0]); setMsg('');
                  document.getElementById('mesa')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
                }}
              >
                {CAPAS[g.meta.id] && <img className={`hp-jogo__img${g.meta.id === 'xadrez' ? ' is-peca' : ''}`} src={CAPAS[g.meta.id]} alt="" loading="lazy" />}
                <strong>{g.meta.nome}</strong>
                <span>{g.meta.maxPlayers === 1 ? '1 jogador (solo)' : `${g.meta.minPlayers}–${g.meta.maxPlayers} jogadores`}</span>
              </button>
            ))}
            {EM_BREVE.map((e, i) => (
              <div key={i} className={`hp-jogo ${e.cor} is-off`} aria-disabled>
                <strong>{e.nome}</strong><span>{e.sub}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="mesa" className="hp-mesa">
          <div className="hp-mesa__in">
            <div className="hp-mesa__txt">
              <span className="hp-pre">Antes de entrar</span>
              <h2>Ajuste a <em>sua mesa.</em></h2>
              <ol>
                <li><b>1</b><div><strong>Escolha o jogo e o número de jogadores</strong><span>Dentro do intervalo permitido pelo jogo.</span></div></li>
                <li><b>2</b><div><strong>Defina o visual das cartas</strong><span>Troque de tema sem mudar as regras.</span></div></li>
                <li><b>3</b><div><strong>Crie a sala e envie o link</strong><span>Cada amigo escolhe seu assento ao entrar.</span></div></li>
              </ol>
            </div>

            <form className="hp-painel" onSubmit={(e) => { e.preventDefault(); criar(); }} aria-label={`Configuração de ${meta.nome}`}>
              <h3>{meta.nome}</h3>

              <fieldset>
                <legend>Jogadores <small>ideal {meta.recommended[0]}–{meta.recommended[1]}</small></legend>
                <div className="hp-passo" role="group" aria-label="Número de jogadores">
                  <button type="button" aria-label="Menos jogadores" disabled={n <= meta.minPlayers} onClick={() => ajustar(-1)}>−</button>
                  <output aria-live="polite">{n}</output>
                  <button type="button" aria-label="Mais jogadores" disabled={n >= maxJog} onClick={() => ajustar(1)}>+</button>
                </div>
              </fieldset>

              {meta.id === 'coup' && <fieldset>
                <legend>Tema das cartas</legend>
                <div className="hp-opcoes">
                  {TEMAS.map((t) => (
                    <label key={t.id} className={tema === t.id ? 'is-sel' : ''}>
                      <input type="radio" name="tema" value={t.id} checked={tema === t.id} onChange={() => setTema(t.id)} />
                      <strong>{t.nome}</strong><span>{t.sub}</span>
                    </label>
                  ))}
                </div>
              </fieldset>}

              {meta.id === 'saboteur' && <fieldset>
                <legend>Expansão</legend>
                <div className="hp-opcoes">
                  <label className={s2 ? 'is-sel' : ''}>
                    <input type="checkbox" checked={s2} onChange={(e) => { setS2(e.target.checked); if (!e.target.checked) setN((v) => Math.min(v, 10)); }} />
                    <strong>Saboteur 2</strong><span>Equipes azul e verde, Chefe, Especulador, Geólogo, portas, escadas, cristais, Preso! e Roubo (2 a 12 jogadores)</span>
                  </label>
                </div>
              </fieldset>}

              {meta.id === 'unstable' && <fieldset>
                <legend>Modo</legend>
                <div className="hp-opcoes">
                  {MODOS.map((m) => (
                    <label key={m.id} className={unModo === m.id ? 'is-sel' : ''}>
                      <input type="radio" name="un-modo" checked={unModo === m.id} onChange={() => setUnModo(m.id)} />
                      <strong>{m.nome}</strong><span>{m.sub}</span>
                    </label>
                  ))}
                </div>
                <legend>Pacotes (opcional)</legend>
                <div className="hp-opcoes">
                  {PACOTES.map((p) => (
                    <label key={p.id} className={exps.includes(p.id) ? 'is-sel' : ''}>
                      <input type="checkbox" checked={exps.includes(p.id)} onChange={(e) => setExps((v) => (e.target.checked ? [...v, p.id] : v.filter((x) => x !== p.id)))} />
                      <strong>{p.nome}</strong><span>{p.sub}</span>
                    </label>
                  ))}
                </div>
              </fieldset>}

              {meta.id === 'exploding-kittens' && <fieldset>
                <legend>Baralho</legend>
                <div className="hp-opcoes">
                  {BARALHOS.map((b) => (
                    <label key={b.id} className={ekBar === b.id ? 'is-sel' : ''}>
                      <input type="radio" name="ek-baralho" checked={ekBar === b.id} onChange={() => { setEkBar(b.id); setN((v) => Math.min(b.jog[1], Math.max(b.jog[0], v))); }} />
                      <strong>{b.nome}</strong><span>{b.sub}</span>
                    </label>
                  ))}
                </div>
                <legend>Expansões (opcional)</legend>
                <div className="hp-opcoes">
                  {EXPANSOES.map((p) => (
                    <label key={p.id} className={ekExp.includes(p.id) ? 'is-sel' : ''}>
                      <input type="checkbox" checked={ekExp.includes(p.id)} onChange={(e) => setEkExp((v) => (e.target.checked ? [...v, p.id] : v.filter((x) => x !== p.id)))} />
                      <strong>{p.nome}</strong><span>{p.sub}</span>
                    </label>
                  ))}
                </div>
              </fieldset>}

              {meta.id === 'coup' && <CoupOpcoes emb={emb} setEmb={setEmb} duq={duq} setDuq={setDuq} tema={tema} vars={vars} setVars={setVars} />}

              <p className="hp-resumo">{meta.nome} · {n} jogadores{meta.id === 'saboteur' && s2 && ' · Saboteur 2'}{meta.id === 'unstable' && unModo !== 'classico' && ` · modo ${MODOS.find((m) => m.id === unModo)!.nome}`}{meta.id === 'unstable' && exps.length > 0 && ` · ${PACOTES.filter((p) => exps.includes(p.id)).map((p) => p.nome).join(', ')}`}{meta.id === 'exploding-kittens' && ` · ${ekInfo.nome}${ekExp.length ? ` + ${EXPANSOES.filter((p) => ekExp.includes(p.id)).map((p) => p.nome).join(', ')}` : ''}`}{meta.id === 'coup' && ` · tema ${TEMAS.find((t) => t.id === tema)!.nome}${rotuloCoup(emb, duq, tema, vars) ? ` · ${rotuloCoup(emb, duq, tema, vars)}` : ''}`}</p>
              <ComoJogar jogo={meta.id} nome={meta.nome} className="hp-btn hp-btn--cheio" />
              <button type="submit" className="hp-btn hp-btn--vermelho hp-btn--cheio" disabled={busy}>{busy ? 'Criando…' : 'Criar sala'}</button>
              <p className="hp-msg" role="status" aria-live="polite">{msg}</p>
            </form>
            <form className="hp-painel" onSubmit={(e) => { e.preventDefault(); criarGrupo(); }} aria-label="Jogar em grupo">
              <h3>Jogar em grupo</h3>
              <p className="hp-resumo">Junte todo mundo, escolha um líder e troquem de jogo juntos.</p>
              {!nomeConta && <label className="ui-campo"><span>Seu nome</span><input value={nomeGrupo} maxLength={20} placeholder="Como os amigos te chamam" onChange={(e) => setNomeGrupo(e.target.value)} /></label>}
              <button type="submit" className="hp-btn hp-btn--azul hp-btn--cheio">Criar grupo (serei o líder)</button>
            </form>
          </div>
        </section>
      </main>

      <footer className="hp-rodape">
        <span className="hp-logo"><span className="hp-dot" aria-hidden />Mesa &amp; Amigos</span>
        <span>Site privado para jogar com a turma.</span>
      </footer>
    </div>
  );
}
