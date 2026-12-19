import { useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track, type LocalTrack, type RemoteTrack } from 'livekit-client';
import { API } from '../grupoApi';

/** Botao de voz/camera (LiveKit). Some se o servidor nao tiver LiveKit configurado. */
export function Voz({ game, match, playerID }: { game: string; match: string; playerID: string }) {
  const [estado, setEstado] = useState<'off' | 'on' | 'indisponivel'>('off');
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const sala = useRef<Room | null>(null);
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => () => { sala.current?.disconnect(); }, []);

  async function ligar() {
    // Edge Function do Supabase (sem cold start); se nao configurada, cai no servidor do jogo.
    const base = import.meta.env.VITE_VOZ_URL || `${API}/voz/token`;
    const r = await fetch(`${base}?${new URLSearchParams({ game, match, playerID })}`);
    if (!r.ok) return setEstado('indisponivel');
    const { url, token } = await r.json();
    const room = new Room();
    const colocar = (t: RemoteTrack | LocalTrack, identity: string) => {
      const el = t.attach();
      if (t.kind === Track.Kind.Video) {
        // identity = `${game}-${match}-${playerID}`; anexa no assento do jogador se a mesa tiver slot.
        const slot = document.querySelector(`[data-cam="${identity.split('-').pop()}"]`);
        if (slot) slot.appendChild(el);
        else { Object.assign(el.style, { width: '120px', borderRadius: '8px' }); area.current?.appendChild(el); }
      } else if (el.parentElement == null) area.current?.appendChild(el);
    };
    room.on(RoomEvent.TrackSubscribed, (t, _p, part) => colocar(t, part.identity));
    room.on(RoomEvent.TrackUnsubscribed, (t) => t.detach().forEach((e) => e.remove()));
    room.on(RoomEvent.LocalTrackPublished, (pub, part) => {
      if (pub.track && pub.kind === Track.Kind.Video) colocar(pub.track, part.identity);
    });
    room.on(RoomEvent.LocalTrackUnpublished, (pub) => pub.track?.detach().forEach((e) => e.remove()));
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
  function desligar() { sala.current?.disconnect(); sala.current = null; setEstado('off'); }

  const b = { background: '#1b2250', color: '#f7f0df', border: 0, borderRadius: 999, padding: '8px 14px', cursor: 'pointer', font: '14px "DM Sans", sans-serif' } as const;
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
