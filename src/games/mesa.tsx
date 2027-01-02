import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { importar } from '../importar';
import { catalogo } from '../../games/metas';
import { lerCred, lobby, sentar } from '../assento';
import { comRetry, msgErro } from '../conexao';
import { atualizarGrupo, chamar, grupoAtivo, lerId, quemJoga, salvarId, useGrupo, type Identidade } from '../grupoApi';
import { navegar } from '../nav';
import { Convite } from '../salaUi';
import { playSom } from './coup/som';
import { AvisoVez } from './efeitos/AvisoVez';
import { ComoJogar } from '../ComoJogar';
import { ajuda } from '../../games/ajuda';

export type Jogador = { id: number | string; name?: string; isConnected?: boolean; data?: { cor?: unknown } };
type Msg = { id: string; sender: string; payload: unknown };

/** "Sua vez" em todos os jogos: som e vibração quando a vez chega; com a aba escondida, também o título. "Anda logo!" cutuca só quem está na vez. */
export function SuaVez({ minha, jogo, eu, mensagens, texto = 'Sua vez!' }: { minha: boolean; jogo: string; eu: string; mensagens: Msg[]; texto?: string }) {
  const [toque, setToque] = useState(0);
  const antes = useRef(minha);
  const agora = useRef(minha);
  agora.current = minha;
  const titulo = useRef(document.title);
  const chamar = (forte: boolean) => {
    if (document.visibilityState === 'hidden') document.title = 'Sua vez! · Mesa & Amigos';
    setToque((n) => n + 1);
    playSom('suaVez', { vol: forte ? 1.5 : 1 });
    navigator.vibrate?.(forte ? [80, 60, 80] : 50);
  };
  useEffect(() => {
    if (minha && !antes.current) chamar(false);
    if (!minha) document.title = titulo.current;
    antes.current = minha;
  }, [minha]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const original = titulo.current;
    const f = () => { document.title = document.visibilityState === 'hidden' && agora.current ? 'Sua vez! · Mesa & Amigos' : original; };
    document.addEventListener('visibilitychange', f);
    return () => { document.removeEventListener('visibilitychange', f); document.title = original; };
  }, []);
  const visto = useRef(mensagens.length), ultima = useRef(0);
  useEffect(() => {
    const novas = mensagens.slice(visto.current);
    visto.current = mensagens.length;
    if (!agora.current || Date.now() - ultima.current < 10_000) return;
    if (novas.some((m) => m.sender !== eu && (m.payload as { r?: unknown } | null)?.r === 'Anda logo!')) { ultima.current = Date.now(); chamar(true); }
  }, [mensagens.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <AvisoVez toque={toque} ativo={minha} texto={texto} />;
}

const CAIU_MS = 5000;
/** Marca "Caiu" antes do nome, dentro do próprio assento, de quem está sem conexão há alguns segundos. */
export function QuemCaiu({ jogadores, eu, conectado }: { jogadores: Jogador[]; eu: string | null; conectado: boolean }) {
  // isConnected só vira false depois de a pessoa ter entrado na mesa uma vez.
  const fora = conectado ? jogadores.filter((j) => j.name && j.isConnected === false && String(j.id) !== eu && /^\d+$/.test(String(j.id))).map((j) => String(j.id)).join() : '';
  const [marcados, setMarcados] = useState('');
  useEffect(() => {
    if (!fora) { setMarcados(''); return; }
    // Quem voltou sai na hora; quem acabou de cair espera (troca de app ou tela bloqueada por um instante).
    setMarcados((m) => m.split(',').filter((x) => fora.split(',').includes(x)).join());
    const t = setTimeout(() => setMarcados(fora), CAIU_MS);
    return () => clearTimeout(t);
  }, [fora]);
  return marcados ? <style>{cssCaiu(marcados.split(','))}</style> : null;
}
export function cssCaiu(ids: string[]) {
  return ids.map((id) => {
    const a = `:is([data-jogador="${id}"],[data-estabulo="${id}"],[data-assento="${id}"])`;
    const nomes = [`${a}>:is(strong,h3)`, `${a}>:is(header,.livre-quem,.sb-assento__cab)>strong`, `${a} .coup-assento__nome`, `.dx-placar ${a}>span`, `.ito-jogadores ${a}`];
    return `${a}{border-style:dashed !important}${nomes.map((n) => `${n}::before`).join()}{content:"Caiu";margin-right:5px;padding:0 5px;border-radius:6px;background:#b93420;color:#fff;font:700 11px/1.5 'DM Sans',sans-serif;text-shadow:none}`;
  }).join('');
}

/** Mantém a tela do celular acesa durante a partida (onde o navegador deixa). */
export function TelaAcesa() {
  useEffect(() => {
    let trava: { release(): Promise<void> } | null = null, vivo = true;
    const pedir = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const t = await (navigator as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen');
        if (!t) return;
        if (vivo) trava = t; else void t.release();
      } catch { /* bateria fraca ou sem suporte */ }
    };
    void pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => { vivo = false; document.removeEventListener('visibilitychange', pedir); trava?.release().catch(() => {}); };
  }, []);
  return null;
}

/** Enquanto há cadeira vazia: quem já chegou e o link para chamar os outros. Fecha sozinha quando a mesa completa. */
export function SalaDeEspera({ jogadores, jogo, match, eu }: { jogadores: Jogador[]; jogo: string; match: string; eu: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [dispensada, setDispensada] = useState(false);
  const [regras, setRegras] = useState(false);
  const faltam = jogadores.filter((j) => !j.name).length;
  const aberta = faltam > 0 && !dispensada;
  const nome = catalogo.find((g) => g.meta.id === jogo)?.meta.nome ?? '';
  useEffect(() => { if (aberta && !dlg.current?.open) dlg.current?.showModal(); }, [aberta]);
  const tema = new URLSearchParams(location.search).get('tema');
  const link = `${location.origin}${location.pathname}?${new URLSearchParams({ game: jogo, match, ...(tema ? { tema } : {}) })}`;
  return (
    <>
    {aberta && <dialog ref={dlg} className="espera" aria-labelledby="espera-tit" onClose={(e) => { if (e.target === dlg.current) setDispensada(true); }}>
      <h2 id="espera-tit">{faltam === 1 ? 'Falta 1 pessoa' : `Faltam ${faltam} pessoas`}</h2>
      <p>Mande o link. Esta janela fecha quando todos chegarem.</p>
      <ul className="ui-assentos" aria-live="polite">
        {jogadores.map((j) => <li key={j.id}>{j.name
          ? <span className="ui-assento"><span>{j.name}{String(j.id) === eu && ' (você)'}</span></span>
          : <span className="ui-assento ui-assento--livre">esperando…</span>}</li>)}
      </ul>
      <Convite link={link} titulo="Link da sala" />
      <div className="espera-acoes">
        {jogo in ajuda && <button type="button" className="ui-btn" onClick={() => setRegras(true)}>Como jogar</button>}
        <button type="button" className="ui-btn" onClick={() => dlg.current?.close()}>Ver a mesa</button>
      </div>
    </dialog>}
    {/* fora do dialog: nao herda o estilo da espera e continua aberta se a sala encher */}
    {regras && <ComoJogar jogo={jogo} nome={nome} aoFechar={() => setRegras(false)} />}
    </>
  );
}

const TrocarJogo = lazy(() => importar(() => import('../EscolherJogo')).then((m) => ({ default: m.TrocarJogo })));

const Fechar = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="fim-x" aria-label="Fechar aviso" onClick={onClick}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
);
/** Cria (ou descobre) a sala seguinte com as mesmas opções. O servidor devolve sempre a mesma para todos. */
async function proximaSala(jogo: string, match: string, eu: string) {
  const c = lerCred(jogo, match);
  if (!c) throw new Error('Não achei seu lugar nesta sala. Crie uma sala nova.');
  return (await comRetry(() => lobby.playAgain(jogo, match, { playerID: eu, credentials: c.credentials, unlisted: true }))).nextMatchID;
}

/** Fim de partida fora de grupo: revanche com um toque, no mesmo lugar e com as mesmas opções. */
export function Revanche({ jogo, match, eu, jogadores }: { jogo: string; match: string; eu: string; jogadores: Jogador[] }) {
  const [fechado, setFechado] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const [la, setLa] = useState<string[]>([]);
  const [grupo, setGrupo] = useState<{ nomes: string[] }>({ nomes: [] });
  useEffect(() => {
    let vivo = true;
    const ler = async () => {
      if (document.visibilityState === 'hidden') return;
      chamar<typeof grupo>(`/sala/${match}/grupo`, {}, 'GET').then((x) => { if (vivo) setGrupo(x); }).catch(() => {});
      try {
        const prox = ((await lobby.getMatch(jogo, match)) as { nextMatchID?: string }).nextMatchID;
        if (!prox) return;
        const m = await lobby.getMatch(jogo, prox);
        if (vivo) setLa(m.players.flatMap((p) => (p.name ? [p.name] : [])));
      } catch { /* tenta de novo no proximo ciclo */ }
    };
    void ler();
    const t = setInterval(ler, 4000);
    return () => { vivo = false; clearInterval(t); };
  }, [jogo, match]);
  if (fechado) return null;
  async function ir() {
    setBusy(true); setErro('');
    try {
      const prox = await proximaSala(jogo, match, eu);
      // Se alguem pegou o lugar pelo link, a propria sala oferece os que sobraram.
      if (!lerCred(jogo, prox)) await sentar(jogo, prox, eu, jogadores.find((j) => String(j.id) === eu)?.name ?? `Jogador ${Number(eu) + 1}`).catch(() => {});
      const tema = new URLSearchParams(location.search).get('tema');
      navegar(`?${new URLSearchParams({ game: jogo, match: prox, ...(tema ? { tema } : {}) })}`);
    } catch (e) { setErro(msgErro(e)); setBusy(false); }
  }
  /** Vira grupo com quem estava na mesa. O servidor devolve o mesmo grupo para todos e confere a cadeira. */
  async function continuarEmGrupo() {
    setBusy(true); setErro('');
    try {
      const c = lerCred(jogo, match);
      if (!c) throw new Error('Não achei seu lugar nesta sala. Crie um grupo no início.');
      const r = await comRetry(() => chamar<Identidade & { id: string }>(`/sala/${match}/grupo`, { ...c }));
      salvarId(r.id, { pid: r.pid, token: r.token });
      sessionStorage.setItem(`grupo-de:${match}`, '1');
      navegar(`?grupo=${r.id}`);
    } catch (e) { setErro(msgErro(e)); setBusy(false); }
  }
  // Jogo solo não tem com quem formar grupo.
  const comGente = jogadores.filter((j) => j.name).length > 1;
  // Quem já foi ao grupo e voltou não recebe convite de si mesmo.
  const estive = comGente && grupo.nomes.length > 0 && !!sessionStorage.getItem(`grupo-de:${match}`);
  const convite = comGente && grupo.nomes.length > 0 && !estive;
  return (
    <div className="fim fim--revanche" role="status">
      <span>{estive ? 'Seu grupo está aberto' : convite ? `Convite de ${grupo.nomes[0]}` : la.length ? `${la.join(', ')} já ${la.length === 1 ? 'está' : 'estão'} na revanche` : 'Mais uma?'}</span>
      <button type="button" className="ui-btn ui-btn--primario" disabled={busy} onClick={ir}>{busy ? 'Abrindo…' : la.length ? 'Entrar' : 'Revanche'}</button>
      {/* Criar grupo só para quem ainda não tem um; convite e volta continuam aparecendo. */}
      {comGente && (convite || estive || !grupoAtivo()) && <button type="button" className={`ui-btn${convite ? ' ui-btn--primario' : ''}`} disabled={busy} onClick={continuarEmGrupo}>{estive ? 'Voltar ao grupo' : convite ? 'Entrar no grupo' : 'Continuar em grupo'}</button>}
      <Fechar onClick={() => setFechado(true)} />
      {erro && <span className="fim-erro" role="alert">{erro}</span>}
    </div>
  );
}

/** Fim de jogo num grupo: o líder pede revanche ou leva todos de volta para escolher outro jogo (a voz continua ligada). */
export function FimDeJogo({ id, jogo, match, eu: assento, n }: { id: string; jogo: string; match: string; eu: string; n: number }) {
  const { g } = useGrupo(id);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const eu = lerId(id);
  const [trocar, setTrocar] = useState(false);
  if (!g || !eu) return null;
  if (g.expulsos?.includes(eu.pid)) return <div className="fim" role="status"><span>O líder excluiu você do grupo.</span><a className="ui-btn" href={location.pathname}>Ir ao início</a></div>;
  const janela = trocar && <Suspense fallback={null}><TrocarJogo g={g} eu={eu} aoFechar={() => setTrocar(false)} /></Suspense>;
  if (g.lider !== eu.pid) return (
    <div className="fim" role="status"><span>{g.membros.find((m) => m.pid === g.lider)?.nome ?? 'O líder'} escolhe o que vem agora…</span>
      <button type="button" className="ui-btn" onClick={() => setTrocar(true)}>Pedir um jogo</button>{janela}</div>
  );
  const fazer = async (f: () => Promise<unknown>) => { setBusy(true); setErro(''); try { await f(); } catch (e) { setErro(msgErro(e)); setBusy(false); } };
  // Revanche: as mesmas pessoas, nas mesmas cadeiras. Se alguém saiu do site ou quer só olhar (ou voltou), o líder escolhe o jogo de novo.
  const pids = g.jogo?.pids ?? g.membros.map((m) => m.pid);
  const aptos = quemJoga(g).map((m) => m.pid);
  const mesma = pids.length === n && aptos.length === n && pids.every((p) => aptos.includes(p)) && catalogo.some((c) => c.meta.id === jogo);
  return (
    <div className="fim" role="status">
      {mesma && <button type="button" className="ui-btn ui-btn--primario" disabled={busy} onClick={() => fazer(async () => {
        const prox = await proximaSala(jogo, match, assento);
        await chamar(`/grupo/${id}/jogo`, { token: eu.token, game: jogo, match: prox, tema: new URLSearchParams(location.search).get('tema') ?? '', pids: pids.join() });
        await atualizarGrupo(id);
      })}>Revanche</button>}
      <button type="button" className="ui-btn" disabled={busy} onClick={() => setTrocar(true)}>Trocar de jogo</button>{janela}
      {erro && <span className="fim-erro" role="alert">{erro}</span>}
    </div>
  );
}
