import { useEffect, useRef, useState } from 'react';
import type { LocalTrack, RemoteTrack, Room } from 'livekit-client';
import { API, lerId, useGrupo } from '../grupoApi';

/** Botao de voz/camera (LiveKit). Some se o servidor nao tiver LiveKit configurado. */
export function Voz({ game, match, playerID, nome, slotDe }: { game: string; match: string; playerID: string; nome?: string; slotDe?: (identity: string) => string }) {
  const [estado, setEstado] = useState<'off' | 'on' | 'indisponivel'>('off');
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const sala = useRef<Room | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const videos = useRef(new Map<string, HTMLElement>());
  const slotRef = useRef(slotDe);
  slotRef.current = slotDe;
  const nomeRef = useRef(nome);
  nomeRef.current = nome;

  // Reposiciona videos: no assento da mesa quando existir; senao na faixa flutuante (a mesa pode montar depois da chamada).
  useEffect(() => {
    const t = setInterval(() => {
      videos.current.forEach((el, identity) => {
        const slot = document.querySelector(`[data-cam="${(slotRef.current ?? ((i: string) => i.split('-').pop()!))(identity)}"]`);
        const alvo = slot ?? area.current;
        if (alvo && el.parentElement !== alvo) {
          Object.assign(el.style, slot ? { width: '', borderRadius: '' } : { width: '120px', borderRadius: '8px' });
          alvo.appendChild(el);
        }
      });
    }, 700);
    return () => clearInterval(t);
  }, []);

  useEffect(() => () => { sala.current?.disconnect(); }, []);

  async function ligar() {
    // Edge Function do Supabase (sem cold start); se nao configurada, cai no servidor do jogo.
    const base = import.meta.env.VITE_VOZ_URL || `${API}/voz/token`;
    const r = await fetch(`${base}?${new URLSearchParams({ game, match, playerID, ...(nomeRef.current ? { nome: nomeRef.current } : {}) })}`);
    if (!r.ok) return setEstado('indisponivel');
    const { url, token } = await r.json();
    const { Room, RoomEvent, Track } = await import('livekit-client'); // so baixa ao entrar na voz
    const room = new Room();
    const colocar = (t: RemoteTrack | LocalTrack, identity: string) => {
      const el = t.attach();
      if (t.kind === Track.Kind.Video) {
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
    await room.connect(url, token);
    await room.localParticipant.setMicrophoneEnabled(true);
    sala.current = room;
    setEstado('on');
  }
  async function alternar(tipo: 'mic' | 'cam') {
    const lp = sala.current?.localParticipant;
    if (!lp) return;
    if (tipo === 'mic') { await lp.setMicrophoneEnabled(!mic); setMic(!mic); }
    else { await lp.setCameraEnabled(!cam); setCam(!cam); }
  }
  function desligar() { videos.current.clear(); sala.current?.disconnect(); sala.current = null; setEstado('off'); }

  const b = { background: '#1b2250', color: '#f7f0df', border: 0, borderRadius: 999, minHeight: 40, whiteSpace: 'nowrap', padding: '8px clamp(8px, 2.6vw, 14px)', cursor: 'pointer', font: '14px "DM Sans", sans-serif' } as const;
  return (
    <div style={{ position: 'fixed', left: 12, bottom: 12, zIndex: 50, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
      <div ref={area} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', maxWidth: 380 }} />
      {estado === 'indisponivel' && <span style={{ ...b, background: '#d8432a' }}>Voz não configurada</span>}
      {estado === 'off' && <button style={b} onClick={() => ligar().catch(() => setEstado('indisponivel'))}>Entrar na voz</button>}
      {estado === 'on' && (
        <div style={{ display: 'flex', gap: 6 }}>
          <button style={b} onClick={() => alternar('mic')}>{mic ? 'Mic on' : 'Mic off'}</button>
          <button style={b} onClick={() => alternar('cam')}>{cam ? 'Cam on' : 'Cam off'}</button>
          <button style={{ ...b, background: '#d8432a' }} onClick={desligar}>Sair</button>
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
  if (!eu) return null;
  const slotDe = (identity: string) => String(membros.current.findIndex((m) => String(m.pid) === identity.split('-').pop()));
  return <Voz key={eu.pid} game="grupo" match={id} playerID={String(eu.pid)} nome={membros.current.find((m) => m.pid === eu.pid)?.nome} slotDe={slotDe} />;
}
