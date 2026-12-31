import { vezNoRoot } from '../../games/root/vez';
import { ComoJogar, regrasNovas } from '../ComoJogar';
import { catalogo } from '../../games/metas';
import { FimDeJogo, QuemCaiu, Revanche, SalaDeEspera, SuaVez, TelaAcesa, type Jogador } from './mesa';
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { corValida } from '../prefs';
import { cssAssentos } from '../perfil/assentoCss';
import { Comemoracao } from '../perfil/Comemoracao';
import { vezNaFesta } from '../../games/festa';
import { amordacado, soGesto } from '../../games/bang/gag';
import { travarVoz } from './vozTrava';

/** Sky Team: os dois ficam ativos no motor, mas a vez é G.vez (ou a confirmação pendente). */
const vezNaCabine = (jogo: string, G: any, eu: string): boolean | null => // eslint-disable-line @typescript-eslint/no-explicit-any
  jogo !== 'skyteam' ? null : G.fase === 'conversa' ? !G.prontos.includes(eu) : G.rolando.length ? G.rolando.includes(eu) : G.vez === eu;
import { vezNoTruco } from '../../games/truco/sinais';
import { Opcional } from '../Opcional';
import { playSom, setSom, useSom } from './coup/som';
import { mudarMusica, useMusica } from '../musica/loja';

const Voz = lazy(() => import('./voz').then((m) => ({ default: m.Voz })));

type ChatMsg = { id: string; sender: string; payload: unknown };
const REACOES = ['👏', '😂', '🤨', '😱', '🔥', '😭', 'Blefe!', 'Boa!', 'Anda logo!'];
/** Frases prontas que só aparecem em alguns jogos. */
const TRUCO = ['Ladrão!', 'Cai dentro!', 'Só isso?', 'Tremeu!', 'Chora!'];
const FRASES: Record<string, string[]> = { truco: TRUCO, trucomineiro: TRUCO };
const VALIDAS = new Set([...REACOES, ...Object.values(FRASES).flat()]);
/** Reacao viaja pelo chat como { r }; nao entra na lista de mensagens. */
const reacaoDe = (m: ChatMsg) => {
  const r = (m.payload as { r?: unknown } | null)?.r;
  return typeof r === 'string' && VALIDAS.has(r) ? r : null;
};
const corDe = (js: Jogador[] | undefined, id: string) => {
  const c = js?.find((j) => String(j.id) === id)?.data?.cor;
  return corValida(c) ? c : undefined;
};

/** Pinta borda, moldura e selo dos assentos com o que cada um escolheu. */
function CoresDosAssentos({ jogadores }: { jogadores?: Jogador[] }) {
  const css = cssAssentos(jogadores ?? []);
  return css ? <style>{css}</style> : null;
}

/** Baloes que aparecem sobre o assento de quem reagiu (sem assento na tela: canto do chat). */
function Baloes({ chatMessages, jogadores }: { chatMessages: ChatMsg[]; jogadores?: Jogador[] }) {
  const [baloes, setBaloes] = useState<{ id: string; txt: string; rotulo: string; x: number; y: number; cor?: string }[]>([]);
  const visto = useRef(chatMessages.length);
  useEffect(() => {
    const novas = chatMessages.slice(visto.current);
    visto.current = chatMessages.length;
    for (const m of novas) {
      const r = reacaoDe(m);
      if (!r || !/^\d+$/.test(m.sender)) continue;
      const el = document.querySelector(`[data-jogador="${m.sender}"],[data-estabulo="${m.sender}"],[data-assento="${m.sender}"]`);
      const box = el?.getBoundingClientRect();
      const nome = jogadores?.find((j) => String(j.id) === m.sender)?.name ?? `J${Number(m.sender) + 1}`;
      const b = {
        id: m.id + m.sender, cor: corDe(jogadores, m.sender), txt: box ? r : `${nome}: ${r}`, rotulo: `${nome}: ${r}`,
        x: box ? Math.min(innerWidth - 70, Math.max(70, box.left + box.width / 2)) : innerWidth - 100,
        y: box ? Math.max(30, box.top + 8) : innerHeight - 90,
      };
      setBaloes((l) => [...l.filter((x) => x.id !== b.id), b]);
      setTimeout(() => setBaloes((l) => l.filter((x) => x.id !== b.id)), 2600);
    }
  }, [chatMessages.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div aria-live="polite">{baloes.map((b) => <span key={b.id} className="rx-balao" aria-label={b.rotulo} style={{ left: b.x, top: b.y, borderColor: b.cor }}>{b.txt}</span>)}</div>;
}

type ChatProps = {
  jogo?: string;
  jogadores?: Jogador[];
  chatMessages?: ChatMsg[];
  sendChatMessage?: (m: unknown) => void;
  playerID?: string | null;
};

/** `mordaca`: chamada a cada fala (mensagem que nao seja so emojis) enquanto ela vale. */
function Chat({ chatMessages = [], sendChatMessage, playerID, jogadores, jogo = '', calado = false, mordaca }: ChatProps & { calado?: boolean; mordaca?: () => void }) {
  const mensagens = chatMessages.filter((m) => typeof m.payload === 'string');
  const [aberto, setAberto] = useState(false);
  const [menu, setMenu] = useState(false);
  const ultima = useRef(0);
  const reagir = (r: string) => {
    setMenu(false);
    if (calado) return;
    if (Date.now() - ultima.current < 1500) return; // sem metralhadora de emoji
    ultima.current = Date.now();
    sendChatMessage?.({ r });
  };
  const [texto, setTexto] = useState('');
  const [novas, setNovas] = useState(0);
  const visto = useRef(0);
  const fim = useRef<HTMLDivElement>(null);
  const cxRef = useRef<HTMLDivElement>(null);
  const som = useSom();
  const musica = useMusica();
  // Chat e playlist usam o mesmo canto: abrir um fecha o outro.
  useEffect(() => { if (musica.aberto) { setAberto(false); setMenu(false); } }, [musica.aberto]);
  useEffect(() => { if (aberto || menu) mudarMusica({ aberto: false }); }, [aberto, menu]);

  useEffect(() => {
    if (!aberto && !menu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); setMenu(false); } };
    const onDown = (e: PointerEvent) => { if (cxRef.current && !cxRef.current.contains(e.target as Node)) { setAberto(false); setMenu(false); } };
    addEventListener('keydown', onKey);
    addEventListener('pointerdown', onDown);
    return () => { removeEventListener('keydown', onKey); removeEventListener('pointerdown', onDown); };
  }, [aberto, menu]);

  useEffect(() => {
    if (aberto) { visto.current = mensagens.length; setNovas(0); fim.current?.scrollIntoView(); }
    else setNovas(mensagens.length - visto.current);
  }, [mensagens.length, aberto]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t || !sendChatMessage || calado) return;
    if (mordaca && !soGesto(t)) mordaca();
    sendChatMessage(t.slice(0, 300));
    setTexto('');
  };

  const estilo = {
    // A caixa invisível não segura toques: só o que está dentro dela (chat-cx em index.css).
    box: { position: 'fixed', right: 'max(10px, env(safe-area-inset-right))', bottom: 'max(10px, env(safe-area-inset-bottom))', zIndex: 50, font: '14px "DM Sans", sans-serif' },
    btn: { background: '#1b2250', color: '#f7f0df', border: 0, borderRadius: 999, minWidth: 40, minHeight: 40, padding: '8px clamp(8px, 2.4vw, 15px)', whiteSpace: 'nowrap', cursor: 'pointer', font: '600 13px "DM Sans", sans-serif' },
    painel: { width: 'min(264px, calc(100vw - 24px))', background: '#f7f0df', border: '2px solid #1b2250', borderRadius: 12, display: 'flex', flexDirection: 'column', marginBottom: 8, color: '#1b2250' },
    som: { display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px', borderBottom: '1px solid #1b2250' },
    marca: { display: 'flex', alignItems: 'center', gap: 6, minHeight: 44, whiteSpace: 'nowrap', cursor: 'pointer' },
    volume: { flex: 1, minWidth: 0, accentColor: '#d8432a' },
    aba: { minHeight: 40, border: 0, borderBottom: '1px solid #1b2250', background: 'transparent', color: 'inherit', font: '600 13px "DM Sans", sans-serif', cursor: 'pointer' },
    lista: { height: 156, overflowY: 'auto', overscrollBehavior: 'contain', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 },
    form: { display: 'flex', borderTop: '1px solid #1b2250', alignItems: 'stretch' },
    input: { flex: 1, minWidth: 0, minHeight: 44, border: 0, padding: 8, fontSize: 16, background: 'transparent', color: 'inherit' },
    enviar: { border: 0, borderLeft: '1px solid #1b2250', background: '#1b2250', color: '#f7f0df', padding: '0 12px', fontWeight: 700, cursor: 'pointer', borderBottomRightRadius: 10 },
  } as const;

  return (
    <div ref={cxRef} className="chat-cx" style={estilo.box}>
      {aberto && (
        <div style={estilo.painel}>
          <div style={estilo.som}>
            <label style={estilo.marca}><input type="checkbox" checked={!som.mudo} onChange={(e) => setSom({ mudo: !e.target.checked })} /> Sons</label>
            <input type="range" style={estilo.volume} aria-label="Volume" min={0} max={1} step={0.05} value={som.volume} disabled={som.mudo} onChange={(e) => setSom({ volume: Number(e.target.value) })} onPointerUp={() => playSom('virar')} onKeyUp={() => playSom('virar')} />
          </div>
          <button type="button" style={estilo.aba} onClick={() => mudarMusica({ aberto: true })}>🎵 Playlist da sala</button>
          <div style={estilo.lista} aria-live="polite">
            {mensagens.map((m) => (
              <div key={m.id} style={{ overflowWrap: 'anywhere' }}><b style={{ color: corDe(jogadores, m.sender) ?? (m.sender === playerID ? '#d8432a' : undefined) }}>{jogadores?.find((j) => String(j.id) === m.sender)?.name ?? `J${Number(m.sender) + 1}`}:</b> {String(m.payload)}</div>
            ))}
            <div ref={fim} />
          </div>
          {mordaca && <p role="alert" style={{ margin: 0, padding: '6px 8px', background: '#d8432a', color: '#f7f0df', fontWeight: 700 }}>Mordaça: cada mensagem com texto custa 1 vida. Só emojis é de graça.</p>}
          <form style={estilo.form} onSubmit={enviar}>
            <input style={estilo.input} value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Mensagem" placeholder={calado ? 'Silêncio na cabine' : 'Mensagem…'} disabled={calado} maxLength={300} enterKeyHint="send" autoComplete="off" />
            <button type="submit" style={estilo.enviar} disabled={!texto.trim()} aria-label={mordaca && texto.trim() && !soGesto(texto.trim()) ? 'Enviar e perder 1 vida' : 'Enviar mensagem'}>{mordaca && texto.trim() && !soGesto(texto.trim()) ? 'Enviar (−1 ♥)' : 'Enviar'}</button>
          </form>
        </div>
      )}
      {menu && (
        <div className="rx-menu" role="group" aria-label="Reações">
          {[...(FRASES[jogo] ?? []), ...REACOES].filter((r) => !mordaca || soGesto(r)).map((r) => <button key={r} type="button" onClick={() => reagir(r)}>{r}</button>)}
        </div>
      )}
      <div style={{ display: 'flex', gap: 5, justifyContent: 'flex-end' }}>
        <button type="button" style={estilo.btn} aria-label="Reagir" aria-expanded={menu} onClick={() => { setMenu(!menu); setAberto(false); }}>😀</button>
        <button type="button" style={estilo.btn} aria-expanded={aberto} onClick={() => { setAberto(!aberto); setMenu(false); }}>
          Chat{musica.tocando ? ' 🎵' : ''}{novas > 0 ? ` (${novas})` : ''}
        </button>
      </div>
    </div>
  );
}

/** Envolve um Board do boardgame.io adicionando chat flutuante. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function comChat<P extends object>(Board: ComponentType<P>): ComponentType<any> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function BoardComChat(props: any) {
    const q = new URLSearchParams(location.search);
    const grupo = q.get('grupo');
    const jogo: string = props.gameName ?? q.get('game') ?? '';
    const eu: string | null = props.playerID ?? null;
    const jogadores: Jogador[] = props.matchData ?? [];
    const acabou = props.ctx?.gameover !== undefined;
    // Primeira vez neste jogo: as regras abrem antes da janela de espera, uma vez por aparelho.
    const [regras, setRegras] = useState(() => eu !== null && !acabou && regrasNovas(jogo));
    const amordacada = jogo === 'bang' && eu !== null && !acabou && amordacado(props.G, eu);
    useEffect(() => { travarVoz(amordacada); return () => travarVoz(false); }, [amordacada]);
    return (
      <>
        <Board {...props} />
        {props.isConnected === false && (
          <div role="status" aria-live="polite" style={{ position: 'fixed', top: 'calc(max(6px, env(safe-area-inset-top)) + clamp(40px, 5.5vmin, 44px) + 6px)', left: '50%', transform: 'translateX(-50%)', zIndex: 60, maxWidth: '92vw', borderRadius: 999, background: '#d8432a', color: '#f7f0df', textAlign: 'center', padding: '5px 14px', font: '600 13px "DM Sans", sans-serif', boxShadow: '0 2px 0 #1b2250' }}>
            Reconectando… sua partida está salva
          </div>
        )}
        {eu !== null && <SuaVez minha={!acabou && (jogo in FRASES ? vezNoTruco(props.G, eu) : (jogo === 'root' ? vezNoRoot(props.G, eu) : null) ?? vezNaCabine(jogo, props.G, eu) ?? vezNaFesta(jogo, props.G, eu) ?? !!props.isActive)} jogo={jogo} eu={eu} mensagens={props.chatMessages ?? []} />}
        {!acabou && <TelaAcesa />}
        {regras && <ComoJogar jogo={jogo} nome={catalogo.find((g) => g.meta.id === jogo)?.meta.nome ?? ''} aoFechar={() => setRegras(false)} />}
        {eu !== null && props.matchID && !grupo && !acabou && !regras && <SalaDeEspera jogadores={jogadores} jogo={jogo} match={props.matchID} eu={eu} />}
        {acabou && eu !== null && props.matchID && (grupo
          ? <FimDeJogo id={grupo} jogo={jogo} match={props.matchID} eu={eu} n={jogadores.length} />
          : <Revanche key={props.matchID} jogo={jogo} match={props.matchID} eu={eu} jogadores={jogadores} />)}
        {eu !== null && props.matchID && !grupo && <Opcional><Suspense fallback={null}><Voz game={jogo} match={props.matchID} playerID={props.playerID} /></Suspense></Opcional>}
        <CoresDosAssentos jogadores={props.matchData} />
        {eu !== null && <Comemoracao fim={props.ctx?.gameover} eu={eu} />}
        <QuemCaiu jogadores={jogadores} eu={eu} conectado={props.isConnected !== false} />
        <Baloes chatMessages={props.chatMessages ?? []} jogadores={props.matchData} />
        {props.playerID != null && <Chat jogo={jogo} jogadores={props.matchData} calado={jogo === 'skyteam' && props.G?.fase === 'dados' && !acabou} chatMessages={props.chatMessages} sendChatMessage={props.sendChatMessage} playerID={props.playerID} mordaca={amordacada ? () => props.moves.falar() : undefined} />}
      </>
    );
  };
}
