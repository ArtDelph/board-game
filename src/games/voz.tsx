import { useEffect, useRef, useState } from 'react';
import type { LocalTrack, RemoteTrack, Room } from 'livekit-client';
import { lerCred } from '../assento';
import { API, chamar, lerId, useGrupo, type GrupoEstado } from '../grupoApi';
import { useVozTravada } from './vozTrava';

/** Botao de voz/camera (LiveKit). Some se o servidor nao tiver LiveKit configurado. */
export function Voz({ game, match, playerID, nome, cred, slotDe }: { game: string; match: string; playerID: string; nome?: string; cred?: string; slotDe?: (identity: string) => string }) {
  const [estado, setEstado] = useState<'off' | 'conectando' | 'on' | 'indisponivel'>('off');
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const sala = useRef<Room | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const videos = useRef(new Map<string, HTMLElement>());
  const montado = useRef(true);
  const slotRef = useRef(slotDe);
  slotRef.current = slotDe;
  const nomeRef = useRef(nome);
  nomeRef.current = nome;
  const travada = useVozTravada();
  const travadaRef = useRef(travada);
  travadaRef.current = travada;

  // Jogo travou a voz: desliga o microfone (depois de liberada, cada um religa o seu).
  useEffect(() => {
    if (!travada || estado !== 'on') return;
    sala.current?.localParticipant.setMicrophoneEnabled(false);
    setMic(false);
  }, [travada, estado]);

  const limparMidia = () => {
    videos.current.forEach((el) => el.remove());
    videos.current.clear();
    if (area.current) area.current.replaceChildren();
  };

  // Reposiciona videos apenas enquanto a chamada estiver ativa e a aba visivel.
  useEffect(() => {
    if (estado !== 'on') return;
    const posicionar = () => {
      if (document.visibilityState === 'hidden') return;
      videos.current.forEach((el, identity) => {
        const slot = document.querySelector(`[data-cam="${(slotRef.current ?? ((i: string) => i.split('-').pop()!))(identity)}"]`);
        const alvo = slot ?? area.current;
        if (alvo && el.parentElement !== alvo) {
          Object.assign(el.style, slot ? { width: '', borderRadius: '' } : { width: '120px', borderRadius: '8px' });
          alvo.appendChild(el);
        }
      });
    };
    posicionar();
    const t = setInterval(posicionar, 700);
    return () => clearInterval(t);
  }, [estado]);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      limparMidia();
      sala.current?.disconnect();
      sala.current = null;
    };
  }, []);

  async function ligar() {
    if (estado !== 'off') return;
    setEstado('conectando');
    const credencial = cred ?? lerCred(game, match)?.credentials ?? '';
    const base = import.meta.env.VITE_VOZ_URL || `${API}/voz/token`;
    const r = await fetch(`${base}?${new URLSearchParams({ game, match, playerID, ...(credencial ? { cred: credencial } : {}), ...(nomeRef.current ? { nome: nomeRef.current } : {}) })}`);
    if (!r.ok) { if (montado.current) setEstado('indisponivel'); return; }
    const { url, token } = await r.json();
    const { Room, RoomEvent, Track } = await import('livekit-client'); // so baixa ao entrar na voz
    if (!montado.current) return;
    const room = new Room();
    const colocar = (t: RemoteTrack | LocalTrack, identity: string) => {
      const el = t.attach();
      if (t.kind === Track.Kind.Video) {
        videos.current.get(identity)?.remove();
        videos.current.set(identity, el);
        el.style.maxWidth = '100%';
      } else if (el.parentElement == null) area.current?.appendChild(el);
    };
    room.on(RoomEvent.TrackSubscribed, (t, _p, part) => colocar(t, part.identity));
    room.on(RoomEvent.TrackUnsubscribed, (t, _p, part) => { videos.current.delete(part.identity); t.detach().forEach((e) => e.remove()); });
    room.on(RoomEvent.LocalTrackPublished, (pub, part) => {
      if (pub.track && pub.kind === Track.Kind.Video) colocar(pub.track, part.identity);
    });
    room.on(RoomEvent.LocalTrackUnpublished, (pub, part) => { if (pub.kind === Track.Kind.Video) videos.current.delete(part.identity); pub.track?.detach().forEach((e) => e.remove()); });
    try {
      await room.connect(url, token);
      if (!montado.current) { await room.disconnect(); return; }
      const comMic = !travadaRef.current;
      await room.localParticipant.setMicrophoneEnabled(comMic);
      if (!montado.current) { await room.disconnect(); return; }
      sala.current = room;
      setMic(comMic); setCam(false);
      setEstado('on');
    } catch {
      await room.disconnect().catch(() => {});
      if (montado.current) setEstado('indisponivel');
    }
  }
  async function alternar(tipo: 'mic' | 'cam') {
    const lp = sala.current?.localParticipant;
    if (!lp) return;
    if (tipo === 'mic') { if (travadaRef.current) return; await lp.setMicrophoneEnabled(!mic); setMic(!mic); }
    else { await lp.setCameraEnabled(!cam); setCam(!cam); }
  }
  function desligar() { limparMidia(); sala.current?.disconnect(); sala.current = null; setEstado('off'); }

  const b = { background: '#1b2250', color: '#f7f0df', border: 0, borderRadius: 999, minHeight: 40, whiteSpace: 'nowrap', padding: '8px clamp(7px, 2.2vw, 13px)', cursor: 'pointer', font: '600 13px "DM Sans", sans-serif' } as const;
  return (
    <div style={{ position: 'fixed', left: 'max(10px, env(safe-area-inset-left))', bottom: 'max(10px, env(safe-area-inset-bottom))', zIndex: 50, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
      <div ref={area} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', maxWidth: 'min(360px, 60vw)' }} />
      {estado === 'indisponivel' && <span role="status" style={{ ...b, background: '#d8432a' }}>Voz indisponível</span>}
      {(estado === 'off' || estado === 'conectando') && (
        <button type="button" style={b} disabled={estado === 'conectando'} onClick={() => ligar().catch(() => montado.current && setEstado('indisponivel'))}>
          {estado === 'conectando' ? 'Conectando…' : 'Entrar na voz'}
        </button>
      )}
      {estado === 'on' && (
        <div style={{ display: 'flex', gap: 5 }}>
          <button type="button" style={b} aria-pressed={mic} disabled={travada} title={travada ? 'O jogo travou o microfone' : undefined} aria-label={travada ? 'Microfone travado pelo jogo' : mic ? 'Desligar microfone' : 'Ligar microfone'} onClick={() => alternar('mic')}>{travada ? 'Travado' : mic ? 'Mic' : 'Mudo'}</button>
          <button type="button" style={b} aria-pressed={cam} aria-label={cam ? 'Desligar câmera' : 'Ligar câmera'} onClick={() => alternar('cam')}>{cam ? 'Câm' : 'Sem câm'}</button>
          <button type="button" style={{ ...b, background: '#d8432a' }} aria-label="Sair da chamada de voz" onClick={desligar}>Sair</button>
        </div>
      )}
    </div>
  );
}

/** Voz do grupo: fica no topo do app, entao a chamada continua ao trocar de jogo. */
export function VozGrupo({ id }: { id: string }) {
  const { g } = useGrupo(id);
  const membros = useRef<{ pid: number; nome: string }[]>([]);
  membros.current = g?.membros ?? [];
  const eu = lerId(id);
  // Aba escondida não consulta o grupo: confere à parte (sem token, para não contar como presente) se fui excluído.
  const [fora, setFora] = useState<number | null>(null); // pid excluído (quem volta ganha outro)
  useEffect(() => {
    const t = setInterval(() => {
      const meu = lerId(id);
      if (document.visibilityState !== 'hidden' || !meu) return;
      chamar<GrupoEstado>(`/grupo/${id}`, {}, 'GET').then((x) => { if (x.expulsos?.includes(meu.pid)) setFora(meu.pid); }).catch(() => {});
    }, 15_000);
    return () => clearInterval(t);
  }, [id]);
  // Excluído: desmonta a chamada (a limpeza do Voz desconecta).
  if (!eu || fora === eu.pid || g?.expulsos?.includes(eu.pid)) return null;
  const slotDe = (identity: string) => String(membros.current.findIndex((m) => String(m.pid) === identity.split('-').pop()));
  return <Voz key={eu.pid} game="grupo" match={id} playerID={String(eu.pid)} cred={eu.token} nome={membros.current.find((m) => m.pid === eu.pid)?.nome} slotDe={slotDe} />;
}
