import { useEffect, useState } from 'react';
import { LobbyClient } from 'boardgame.io/client';
import { comRetry, msgErro } from './conexao';
import { games } from '../games';
import { PACOTES, validarPacotes } from '../games/unstable/cartas';
import { MODOS, validarModo, type Modo } from '../games/unstable/modos';
import { PACOTES as PACOTES_UO, validarPacotes as validarPacotesUo, pacotesPadrao as pacotesPadraoUo } from '../games/unstable-oficial/cartas';
import { BARALHOS, EXPANSOES, validarSetup as validarEk, limiteJog } from '../games/exploding-kittens/cartas';
import { Conta, tokenConta } from './Conta';
import { ComoJogar } from './ComoJogar';
import { CoupOpcoes, rotuloCoup, setupCoup, type Duq, type Emb, type Vars } from './CoupOpcoes';
import { API, chamar, salvarId, textoErro, type Identidade } from './grupoApi';
import { Ajuda, salasSalvas, type SalaSalva } from './salaUi';
import capaCoup from '../assets/originais/coup/capa.jpg';
import capaDixit from '../assets/dixit/01.jpeg';
import capaSkull from '../assets/skull/capa.svg';
import capaLoveLetter from '../assets/loveletter/princesa.jpg';
import capaIto from '../assets/ito/capa.jpg';
import capaCacheta from '../assets/baralho/spade_king.png';
import capaPoquer from '../assets/baralho/club_1.png';
import capaCopas from '../assets/baralho/heart_1.png';
import capaMauMau from '../assets/baralho/diamond_jack.png';
import capaBlackjack from '../assets/baralho/spade_1.png';
import capaEscopa from '../assets/baralho/diamond_7.png';
import capaFodinha from '../assets/baralho/club_3.png';
import capaPife from '../assets/baralho/heart_10.png';
import capaTrucoMineiro from '../assets/baralho/club_4.png';
import capaTruco from '../assets/baralho/spade_1.png';
import capaBuraco from '../assets/baralho/heart_queen.png';
import capaSueca from '../assets/baralho/diamond_7.png';
import capaSaboteur from '../assets/saboteur/capa.jpg';
import capaUnstable from '../assets/unstable/capa.png';
import capaEk from '../assets/exploding-kittens/capa.png';
import pecaXadrez from '../assets/xadrez/wN.svg';
import { Aparencia } from './Aparencia';
import { CartasTurma, setupTurma, type Turma } from './CartasTurma';
import { mudarPrefs, usePrefs } from './prefs';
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
// Modo livre: capa em SVG (cartas, ficha e dado).
const capaLivre = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 48"><rect width="80" height="48" fill="#f7f0df"/><rect x="12" y="9" width="20" height="28" rx="3" fill="#1b2250" transform="rotate(-10 22 23)"/><rect x="24" y="11" width="20" height="28" rx="3" fill="#fff" stroke="#1b2250" transform="rotate(8 34 25)"/><circle cx="55" cy="17" r="8" fill="#d8432a" stroke="#1b2250"/><rect x="54" y="27" width="15" height="15" rx="3" fill="#f2b632" stroke="#1b2250"/><circle cx="58" cy="31" r="1.6"/><circle cx="65" cy="38" r="1.6"/></svg>');
type OpcBar = { k: string; nome: string; padrao: string | number | boolean; sel?: [string, string][]; num?: [number, number, number] };
/** Opções de sala dos jogos de baralho (repassadas como setupData; cada jogo valida no setup). */
const OPC_BARALHO: Record<string, OpcBar[]> = {
  truco: [{ k: 'manilha', nome: 'Manilha', padrao: 'virada', sel: [['virada', 'Virada (vira + 1)'], ['fixa', 'Fixa (paulista)']] }, { k: 'onze', nome: 'Mão de onze', padrao: true }],
  buraco: [{ k: 'meta', nome: 'Meta de pontos', padrao: 3000, num: [500, 10000, 500] }],
  sueca: [{ k: 'vitorias', nome: 'Vitórias para ganhar', padrao: 4, num: [1, 10, 1] }],
  cacheta: [{ k: 'curinga', nome: 'Curinga', padrao: 'nenhum', sel: [['nenhum', 'Sem curinga'], ['joker', 'Coringas (2 por baralho)'], ['vira', 'Vira (valor seguinte)']] }],
  poquer: [{ k: 'fichas', nome: 'Fichas iniciais', padrao: 1000, num: [200, 100000, 100] }, { k: 'maosPorNivel', nome: 'Mãos por nível de blind', padrao: 5, num: [1, 20, 1] }],
  copas: [{ k: 'pontos', nome: 'Pontos para acabar', padrao: 100, num: [20, 200, 10] }],
  blackjack: [{ k: 'fichas', nome: 'Fichas iniciais', padrao: 1000, num: [100, 100000, 100] }, { k: 'minAposta', nome: 'Aposta mínima', padrao: 10, num: [1, 1000, 1] }, { k: 'rodadas', nome: 'Rodadas (0 = sem limite)', padrao: 0, num: [0, 100, 1] }],
  escopa: [{ k: 'alvo', nome: 'Pontos para ganhar', padrao: 11, num: [1, 21, 1] }],
  fodinha: [{ k: 'vidas', nome: 'Vidas', padrao: 5, num: [1, 20, 1] }],
  pife: [{ k: 'curinga', nome: 'Curinga', padrao: 'joker', sel: [['nenhum', 'Sem curinga'], ['joker', 'Coringas'], ['joker2', 'Coringas e 2']] }, { k: 'alvo', nome: 'Limite de pontos', padrao: 100, num: [20, 500, 10] }],
  trucomineiro: [{ k: 'dez', nome: 'Mão de dez', padrao: true }],
  livre: [{ k: 'curingas', nome: 'Incluir 2 curingas no baralho', padrao: false }],
  maumau: [{ k: 'maumau', nome: 'Exigir "Mau-Mau!" na penúltima carta', padrao: true }],
};
const CAPAS: Record<string, string> = { coup: capaCoup, dixit: capaDixit, xadrez: pecaXadrez, dama: capaDama, skull: capaSkull, loveletter: capaLoveLetter, saboteur: capaSaboteur, unstable: capaUnstable, 'unstable-solo': capaUnstable, 'unstable-oficial': capaUnstable,'exploding-kittens': capaEk, ito: capaIto, truco: capaTruco, buraco: capaBuraco, sueca: capaSueca, cacheta: capaCacheta, poquer: capaPoquer, copas: capaCopas, maumau: capaMauMau, blackjack: capaBlackjack, escopa: capaEscopa, fodinha: capaFodinha, pife: capaPife, trucomineiro: capaTrucoMineiro, livre: capaLivre };

const SERVER = API;
const lobby = new LobbyClient({ server: SERVER });

const TEMAS = [
  { id: 'funbox', nome: 'Funbox', sub: 'Fotos da edição brasileira' },
  { id: 'classico', nome: 'Clássico', sub: 'Ilustração vetorial' },
];
const EM_BREVE = [
  { nome: 'Em breve', sub: 'Novo jogo', cor: 'hp-c2' },
  { nome: 'Em breve', sub: 'Novo jogo', cor: 'hp-c3' },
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

const FILTROS = [
  { id: 'todos', nome: 'Qualquer nº', ok: () => true },
  { id: 'solo', nome: 'Solo', ok: (a: number) => a <= 1 },
  { id: '2', nome: '2 jogadores', ok: (a: number, b: number) => a <= 2 && b >= 2 },
  { id: '3-4', nome: '3–4 jogadores', ok: (a: number, b: number) => a <= 4 && b >= 3 },
  { id: '5+', nome: '5 ou mais', ok: (_: number, b: number) => b >= 5 },
];
const ORDENS = [
  { id: 'nome', nome: 'Nome (A–Z)' },
  { id: 'mais', nome: 'Mais jogadores' },
  { id: 'menos', nome: 'Menos jogadores' },
];
const nomeDe = (gid: string) => games.find((g) => g.meta.id === gid)?.meta.nome ?? gid;

/** "Continuar partida": salas salvas neste aparelho. */
function Continuar() {
  const [lista, setLista] = useState<SalaSalva[]>(() => salasSalvas().filter((s) => games.some((g) => g.meta.id === s.game)).slice(0, 6));
  if (!lista.length) return null;
  return (
    <section className="hp-sec hp-continuar" aria-labelledby="cont-tit">
      <div className="hp-sec__cab"><span className="hp-pre">Neste aparelho</span><h2 id="cont-tit">Continuar <em>partida.</em></h2><p className="hp-msg">Salas sem atividade expiram em 30 min. Use "Pausar sala" na mesa para guardar por até 3 h.</p></div>
      <ul>
        {lista.map((s) => (
          <li key={s.chave}>
            <div><strong>{nomeDe(s.game)}</strong><span>Sala {s.match.slice(0, 8)} · assento {Number(s.playerID) + 1}{s.t ? ` · ${new Date(s.t).toLocaleDateString('pt-BR')}` : ''}</span></div>
            <a className="hp-btn hp-btn--azul" href={`?game=${s.game}&match=${s.match}`}>Continuar</a>
            <button type="button" className="hp-btn" aria-label={`Esquecer sala de ${nomeDe(s.game)}`} onClick={() => { localStorage.removeItem(s.chave); setLista((l) => l.filter((x) => x.chave !== s.chave)); }}>Esquecer</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Lobby() {
  const [id, setId] = useState(games[0].meta.id);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [ordem, setOrdem] = useState('nome');
  const { fav } = usePrefs();
  const [turma, setTurma] = useState<Turma>({ temas: false, fotos: false });
  const entry = games.find((g) => g.meta.id === id)!;
  const { meta } = entry;
  const [n, setN] = useState(meta.recommended[0]);
  const [tema, setTema] = useState('funbox');
  const [emb, setEmb] = useState<Emb>('');
  const [duq, setDuq] = useState<Duq>('');
  const [vars, setVars] = useState<Vars>({});
  const [s2, setS2] = useState(false);
  const [exps, setExps] = useState<string[]>([]);
  const [exps2, setExps2] = useState<string[]>(() => pacotesPadraoUo());
  const [edicaoUo, setEdicaoUo] = useState<'2' | '1'>('2'); // edicao do Base: 2a (padrao) ou 1a
  const [alvoUo, setAlvoUo] = useState<'depois' | 'antes'>('depois'); // livreto: Opcao 2 (padrao) ou 1 (declarar alvo antes do Neigh)
  const [unModo, setUnModo] = useState<Modo>('classico');
  const [ekBar, setEkBar] = useState('original');
  const [ekExp, setEkExp] = useState<string[]>([]);
  const [opc, setOpc] = useState<Record<string, string | number | boolean>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Saboteur: ate 10 jogadores no jogo base; a expansao Saboteur 2 vai ate 12.
  const ekInfo = BARALHOS.find((b) => b.id === ekBar)!;
  const ekLim = limiteJog(ekInfo.id, ekExp);
  const maxJog = meta.id === 'saboteur' && !s2 ? 10 : meta.id === 'exploding-kittens' ? ekLim[1] : meta.maxPlayers;
  const minJog = meta.id === 'exploding-kittens' ? ekLim[0] : meta.minPlayers;
  const ajustar = (d: number) => setN((v) => Math.min(maxJog, Math.max(minJog, v + d)));
  // Mantem o numero de jogadores dentro do limite quando jogo/baralho/expansao mudam.
  useEffect(() => { setN((v) => Math.min(maxJog, Math.max(minJog, v))); }, [minJog, maxJog]);

  const fx = FILTROS.find((f) => f.id === filtro)!;
  const lista = games
    .filter((g) => fx.ok(g.meta.minPlayers, g.meta.maxPlayers) && g.meta.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(busca.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')))
    .sort((a, b) => Number(fav.includes(b.meta.id)) - Number(fav.includes(a.meta.id)) || (ordem === 'mais' ? b.meta.maxPlayers - a.meta.maxPlayers : ordem === 'menos' ? a.meta.minPlayers - b.meta.minPlayers : a.meta.nome.localeCompare(b.meta.nome, 'pt-BR')));

  async function criar() {
    if (busy) return;
    if (n < minJog || n > maxJog) { setMsg(`${meta.nome} aceita de ${minJog} a ${maxJog} jogadores com estas opções.`); return; }
    setBusy(true);
    setMsg('');
    try {
      const { matchID } = await comRetry(() => lobby.createMatch(meta.id, { numPlayers: n, unlisted: true, setupData: meta.id === 'coup' ? setupCoup(emb, duq, tema, vars) : meta.id === 'saboteur' && s2 ? { expansao: 's2' } : meta.id === 'unstable' && (exps.length || unModo !== 'classico') ? { ...(exps.length ? { pacotes: validarPacotes(exps) } : {}), ...(unModo !== 'classico' ? { modo: validarModo(unModo) } : {}) } : meta.id === 'unstable-oficial' ? { pacotes: validarPacotesUo(exps2), ...(alvoUo === 'antes' ? { alvo: 'antes' } : {}), ...(edicaoUo === '1' ? { edicao: '1' } : {}) } : meta.id === 'exploding-kittens' ? validarEk({ baralho: ekBar, expansoes: ekExp }, n) : OPC_BARALHO[meta.id] ? Object.fromEntries(OPC_BARALHO[meta.id].map((o) => [o.k, opc[meta.id + o.k] ?? o.padrao])) : setupTurma(meta.id, turma) }));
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
  const [msgGrupo, setMsgGrupo] = useState('');
  const [busyGrupo, setBusyGrupo] = useState(false);
  async function criarGrupo() {
    const nm = (nomeConta || nomeGrupo).trim();
    if (!nm) { setMsgGrupo('Digite seu nome para criar o grupo.'); return; }
    setBusyGrupo(true); setMsgGrupo('');
    try {
      const r = await comRetry(() => chamar<Identidade & { id: string }>('/grupo/criar', { nome: nm }));
      salvarId(r.id, { pid: r.pid, token: r.token });
      location.href = `${location.pathname}?grupo=${r.id}`;
    } catch (e) { setMsgGrupo(msgErro(e) || textoErro(e)); setBusyGrupo(false); }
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
              <Aparencia />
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

        <Continuar />

        <section id="jogos" className="hp-sec">
          <div className="hp-sec__cab">
            <span className="hp-pre">Passo 1 · Catálogo</span>
            <h2>Escolha o <em>jogo.</em></h2>
          </div>
          <div className="hp-filtros" role="search">
            <label><span>Buscar</span><input type="search" value={busca} placeholder="Nome do jogo" onChange={(e) => setBusca(e.target.value)} /></label>
            <label><span>Jogadores</span><select value={filtro} onChange={(e) => setFiltro(e.target.value)}>{FILTROS.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></label>
            <label><span>Ordenar</span><select value={ordem} onChange={(e) => setOrdem(e.target.value)}>{ORDENS.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></label>
          </div>
          {lista.length === 0 && <p className="hp-msg" role="status">Nenhum jogo com esse filtro. <button type="button" className="hp-limpar" onClick={() => { setBusca(''); setFiltro('todos'); }}>Limpar filtros</button></p>}
          <div className="hp-jogos">
            {lista.map((g) => (
              <div key={g.meta.id} className="hp-jogo-box">
              <button type="button" className="hp-fav" aria-pressed={fav.includes(g.meta.id)} aria-label={`Favoritar ${g.meta.nome}`} title={fav.includes(g.meta.id) ? 'Tirar dos favoritos' : 'Favoritar'}
                onClick={() => mudarPrefs({ fav: fav.includes(g.meta.id) ? fav.filter((x) => x !== g.meta.id) : [...fav, g.meta.id] })}>{fav.includes(g.meta.id) ? '★' : '☆'}</button>
              <button
                type="button"
                className={`hp-jogo hp-c1${g.meta.id === id ? ' is-sel' : ''}`}
                aria-pressed={g.meta.id === id}
                onClick={() => {
                  setId(g.meta.id); setN(g.meta.recommended[0]); setMsg('');
                  if (g.meta.id === 'exploding-kittens') setN(Math.min(BARALHOS.find((b) => b.id === ekBar)!.jog[1], g.meta.recommended[0]));
                  document.getElementById('mesa')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
                }}
              >
                {CAPAS[g.meta.id] && <img className={`hp-jogo__img${g.meta.id === 'xadrez' ? ' is-peca' : ''}`} src={CAPAS[g.meta.id]} alt="" loading="lazy" />}
                <strong>{g.meta.nome}</strong>
                <span>{g.meta.maxPlayers === 1 ? '1 jogador (solo)' : `${g.meta.minPlayers}–${g.meta.maxPlayers} jogadores`}</span>
              </button>
              </div>
            ))}
            {!busca && filtro === 'todos' && EM_BREVE.map((e, i) => (
              <div key={i} className={`hp-jogo ${e.cor} is-off`} aria-disabled>
                <strong>{e.nome}</strong><span>{e.sub}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="mesa" className="hp-mesa">
          <div className="hp-mesa__in">
            <div className="hp-mesa__txt">
              <span className="hp-pre">Passos 2 e 3</span>
              <h2>Ajuste a <em>sua mesa.</em></h2>
              <ol>
                <li><b>1</b><div><strong>Escolha o jogo</strong><span>No catálogo acima; filtre por nº de jogadores.</span></div></li>
                <li><b>2</b><div><strong>Ajuste jogadores e opções</strong><span>O resumo mostra tudo antes de criar.</span></div></li>
                <li><b>3</b><div><strong>Crie a sala e envie o link</strong><span>Copie ou compartilhe; cada amigo senta num assento livre.</span></div></li>
              </ol>
            </div>

            <form className="hp-painel" onSubmit={(e) => { e.preventDefault(); criar(); }} aria-label={`Configuração de ${meta.nome}`}>
              <h3>{meta.nome} <a className="hp-trocar" href="#jogos">trocar jogo</a></h3>

              <fieldset>
                <legend>Jogadores <small>{minJog === maxJog ? `exatamente ${minJog}` : `${minJog} a ${maxJog} · ideal ${meta.recommended[0]}–${meta.recommended[1]}`}</small> <Ajuda dica="Quantos assentos a sala terá. A partida começa quando todos entrarem pelo link." /></legend>
                <div className="hp-passo" role="group" aria-label="Número de jogadores">
                  <button type="button" aria-label="Menos jogadores" disabled={n <= minJog} onClick={() => ajustar(-1)}>−</button>
                  <output aria-live="polite">{n}</output>
                  <button type="button" aria-label="Mais jogadores" disabled={n >= maxJog} onClick={() => ajustar(1)}>+</button>
                </div>
              </fieldset>

              {meta.id === 'coup' && <fieldset>
                <legend>Tema das cartas <Ajuda dica="Só muda o visual das cartas; as regras são as mesmas." /></legend>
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
                <legend>Expansão <Ajuda dica="Sem a expansão o limite é 10 jogadores." /></legend>
                <div className="hp-opcoes">
                  <label className={s2 ? 'is-sel' : ''}>
                    <input type="checkbox" checked={s2} onChange={(e) => { setS2(e.target.checked); if (!e.target.checked) setN((v) => Math.min(v, 10)); }} />
                    <strong>Saboteur 2</strong><span>Equipes azul e verde, Chefe, Especulador, Geólogo, portas, escadas, cristais, Preso! e Roubo (3 a 12 jogadores)</span>
                  </label>
                </div>
              </fieldset>}

              {meta.id === 'unstable' && <fieldset>
                <legend>Modo <Ajuda dica="Muda a condição de vitória e o ritmo da partida." /></legend>
                <div className="hp-opcoes">
                  {MODOS.map((m) => (
                    <label key={m.id} className={unModo === m.id ? 'is-sel' : ''}>
                      <input type="radio" name="un-modo" checked={unModo === m.id} onChange={() => setUnModo(m.id)} />
                      <strong>{m.nome}</strong><span>{m.sub}</span>
                    </label>
                  ))}
                </div>
                <legend>Pacotes (opcional) <Ajuda dica="Cartas extras embaralhadas junto com o jogo base." /></legend>
                <div className="hp-opcoes">
                  {PACOTES.map((p) => (
                    <label key={p.id} className={exps.includes(p.id) ? 'is-sel' : ''}>
                      <input type="checkbox" checked={exps.includes(p.id)} onChange={(e) => setExps((v) => (e.target.checked ? [...v, p.id] : v.filter((x) => x !== p.id)))} />
                      <strong>{p.nome}</strong><span>{p.sub}</span>
                    </label>
                  ))}
                </div>
              </fieldset>}

              {meta.id === 'unstable-oficial' && <fieldset>
                <legend>Expansões <Ajuda dica="Pacotes oficiais embaralhados com o jogo base. O Base sempre entra." /></legend>
                <div className="hp-opcoes">
                  {PACOTES_UO.map((p) => {
                    const fixo = p.id === 'base';
                    const marcado = fixo || exps2.includes(p.id);
                    return (
                      <label key={p.id} className={marcado ? 'is-sel' : ''} aria-disabled={fixo || !p.pronto || undefined}>
                        <input type="checkbox" checked={marcado} disabled={fixo || !p.pronto}
                          onChange={(e) => setExps2((v) => (e.target.checked ? [...v, p.id] : v.filter((x) => x !== p.id)))} />
                        <strong>{p.nome}{!p.pronto && ' (em breve)'}</strong><span>{p.sub}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>}

              {meta.id === 'unstable-oficial' && <fieldset>
                <legend>Alvo e Neigh <Ajuda dica="Regra oficial (livreto): as duas opções valem, mas a mesa deve usar sempre a mesma." /></legend>
                <div className="hp-opcoes">
                  {([['depois', 'Opção 2 (avançada)', 'O Neigh vem antes de escolher o alvo.'], ['antes', 'Opção 1 (fácil)', 'Declara o jogador alvo antes do Neigh.']] as const).map(([id, nome, sub]) => (
                    <label key={id} className={alvoUo === id ? 'is-sel' : ''}>
                      <input type="radio" name="alvo-uo" checked={alvoUo === id} onChange={() => setAlvoUo(id)} />
                      <strong>{nome}</strong><span>{sub}</span>
                    </label>
                  ))}
                </div>
              </fieldset>}

              {meta.id === 'unstable-oficial' && <fieldset>
                <legend>Edição do Base <Ajuda dica="Muda só 9 cartas do baralho Base; as expansões são as mesmas." /></legend>
                <div className="hp-opcoes">
                  {([['2', '2ª edição (padrão)', 'Mother Goose, Oracle, Necromancer, Claw Machine...'], ['1', '1ª edição', 'Extra Tail, Rainbow Mane, Puppicorn, Lasso...']] as const).map(([id, nome, sub]) => (
                    <label key={id} className={edicaoUo === id ? 'is-sel' : ''}>
                      <input type="radio" name="edicao-uo" checked={edicaoUo === id} onChange={() => setEdicaoUo(id)} />
                      <strong>{nome}</strong><span>{sub}</span>
                    </label>
                  ))}
                </div>
              </fieldset>}

              {OPC_BARALHO[meta.id] && <fieldset>
                <legend>Opções da sala</legend>
                <div className="hp-opcoes">
                  {OPC_BARALHO[meta.id].map((o) => {
                    const ch = meta.id + o.k; const v = opc[ch] ?? o.padrao;
                    return (
                      <label key={o.k} className={o.padrao === true ? (v ? 'is-sel' : '') : ''}>
                        <strong>{o.nome}</strong>
                        {o.sel ? <select value={String(v)} onChange={(e) => setOpc((x) => ({ ...x, [ch]: e.target.value }))}>{o.sel.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select>
                          : o.num ? <input type="number" min={o.num[0]} max={o.num[1]} step={o.num[2]} value={Number(v)} onChange={(e) => setOpc((x) => ({ ...x, [ch]: Number(e.target.value) }))} />
                          : <input type="checkbox" checked={Boolean(v)} onChange={(e) => setOpc((x) => ({ ...x, [ch]: e.target.checked }))} />}
                      </label>
                    );
                  })}
                </div>
              </fieldset>}

              {meta.id === 'exploding-kittens' && <fieldset>
                <legend>Baralho <Ajuda dica="Cada baralho tem um limite próprio de jogadores." /></legend>
                <div className="hp-opcoes">
                  {BARALHOS.map((b) => (
                    <label key={b.id} className={ekBar === b.id ? 'is-sel' : ''}>
                      <input type="radio" name="ek-baralho" checked={ekBar === b.id} onChange={() => { setEkBar(b.id); setN((v) => Math.min(b.jog[1], Math.max(b.jog[0], v))); }} />
                      <strong>{b.nome}</strong><span>{b.sub}</span>
                    </label>
                  ))}
                </div>
                <legend>Expansões (opcional) <Ajuda dica="Somam cartas ao baralho escolhido." /></legend>
                <div className="hp-opcoes">
                  {EXPANSOES.map((p) => (
                    <label key={p.id} className={ekExp.includes(p.id) ? 'is-sel' : ''}>
                      <input type="checkbox" checked={ekExp.includes(p.id)} onChange={(e) => setEkExp((v) => (e.target.checked ? [...v, p.id] : v.filter((x) => x !== p.id)))} />
                      <strong>{p.nome}</strong><span>{p.sub}</span>
                    </label>
                  ))}
                </div>
              </fieldset>}

              <CartasTurma jogo={meta.id} turma={turma} setTurma={setTurma} />

              {meta.id === 'coup' && <CoupOpcoes emb={emb} setEmb={setEmb} duq={duq} setDuq={setDuq} tema={tema} vars={vars} setVars={setVars} />}

              <p className="hp-resumo"><strong>Resumo:</strong> {meta.nome} · {n} jogadores{meta.id === 'saboteur' && s2 && ' · Saboteur 2'}{meta.id === 'unstable' && unModo !== 'classico' && ` · modo ${MODOS.find((m) => m.id === unModo)!.nome}`}{meta.id === 'unstable' && exps.length > 0 && ` · ${PACOTES.filter((p) => exps.includes(p.id)).map((p) => p.nome).join(', ')}`}{meta.id === 'unstable-oficial' && ` · pacotes: ${PACOTES_UO.filter((p) => exps2.includes(p.id)).map((p) => p.nome).join(', ')}`}{meta.id === 'exploding-kittens' &&` · ${ekInfo.nome}${ekExp.length ? ` + ${EXPANSOES.filter((p) => ekExp.includes(p.id)).map((p) => p.nome).join(', ')}` : ''}`}{meta.id === 'coup' && ` · tema ${TEMAS.find((t) => t.id === tema)!.nome}${rotuloCoup(emb, duq, tema, vars) ? ` · ${rotuloCoup(emb, duq, tema, vars)}` : ''}`}</p>
              <ComoJogar jogo={meta.id} nome={meta.nome} className="hp-btn hp-btn--cheio" />
              <button type="submit" className="hp-btn hp-btn--vermelho hp-btn--cheio" disabled={busy}>{busy ? 'Criando sala…' : 'Criar sala e pegar o link'}</button>
              <p className={`hp-msg${msg ? ' is-erro' : ''}`} role="status" aria-live="polite">{msg || 'Salas sem atividade expiram em 30 min (pausadas: até 3 h).'}</p>
            </form>
            <form className="hp-painel" onSubmit={(e) => { e.preventDefault(); criarGrupo(); }} aria-label="Jogar em grupo">
              <h3>Jogar em grupo</h3>
              <p className="hp-resumo">Junte todo mundo, escolha um líder e troquem de jogo juntos.</p>
              {!nomeConta && <label className="ui-campo"><span>Seu nome</span><input value={nomeGrupo} maxLength={20} required placeholder="Como os amigos te chamam" onChange={(e) => setNomeGrupo(e.target.value)} /></label>}
              <button type="submit" className="hp-btn hp-btn--azul hp-btn--cheio" disabled={busyGrupo}>{busyGrupo ? 'Criando grupo…' : 'Criar grupo (serei o líder)'}</button>
              <p className={`hp-msg${msgGrupo ? ' is-erro' : ''}`} role="status" aria-live="polite">{msgGrupo}</p>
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
