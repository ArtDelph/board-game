import { Voz } from './voz';
import { FimDeJogo } from '../GrupoBarra';
import { useEffect, useRef, useState, type ComponentType } from 'react';

type ChatMsg = { id: string; sender: string; payload: unknown };
type ChatProps = {
  chatMessages?: ChatMsg[];
  sendChatMessage?: (m: unknown) => void;
  playerID?: string | null;
};

function Chat({ chatMessages = [], sendChatMessage, playerID }: ChatProps) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [novas, setNovas] = useState(0);
  const visto = useRef(0);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (aberto) { visto.current = chatMessages.length; setNovas(0); fim.current?.scrollIntoView(); }
    else setNovas(chatMessages.length - visto.current);
  }, [chatMessages.length, aberto]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t || !sendChatMessage) return;
    sendChatMessage(t.slice(0, 300));
    setTexto('');
  };

  const estilo = {
    box: { position: 'fixed', right: 12, bottom: 12, zIndex: 50, font: '14px "DM Sans", sans-serif' },
    btn: { background: '#1b2250', color: '#f7f0df', border: 0, borderRadius: 999, padding: '10px 16px', cursor: 'pointer' },
    painel: { width: 260, background: '#f7f0df', border: '2px solid #1b2250', borderRadius: 12, display: 'flex', flexDirection: 'column', marginBottom: 8, color: '#1b2250' },
    lista: { height: 200, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 },
    form: { display: 'flex', borderTop: '1px solid #1b2250' },
    input: { flex: 1, border: 0, padding: 8, background: 'transparent', color: 'inherit', outline: 'none' },
  } as const;

  return (
    <div style={estilo.box}>
      {aberto && (
        <div style={estilo.painel}>
          <div style={estilo.lista} aria-live="polite">
            {chatMessages.map((m) => (
              <div key={m.id}><b style={{ color: m.sender === playerID ? '#d8432a' : undefined }}>J{Number(m.sender) + 1}:</b> {String(m.payload)}</div>
            ))}
            <div ref={fim} />
          </div>
          <form style={estilo.form} onSubmit={enviar}>
            <input style={estilo.input} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Mensagem…" maxLength={300} />
          </form>
        </div>
      )}
      <button style={estilo.btn} onClick={() => setAberto(!aberto)}>
        Chat{novas > 0 ? ` (${novas})` : ''}
      </button>
    </div>
  );
}

/** Envolve um Board do boardgame.io adicionando chat flutuante. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function comChat<P extends object>(Board: ComponentType<P>): ComponentType<any> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function BoardComChat(props: any) {
    return (
      <>
        <Board {...props} />
        {props.isConnected === false && (
          <div role="status" style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 60, background: '#d8432a', color: '#f7f0df', textAlign: 'center', padding: 6, font: '14px "DM Sans", sans-serif' }}>
            Conexão perdida. Reconectando…
          </div>
        )}
        {props.ctx?.gameover && new URLSearchParams(location.search).get('grupo') && <FimDeJogo id={new URLSearchParams(location.search).get('grupo')!} />}
        {props.playerID != null && props.matchID && !new URLSearchParams(location.search).get('grupo') && <Voz game={props.gameName ?? new URLSearchParams(location.search).get('game') ?? ''} match={props.matchID} playerID={props.playerID} />}
        {props.playerID != null && <Chat chatMessages={props.chatMessages} sendChatMessage={props.sendChatMessage} playerID={props.playerID} />}
      </>
    );
  };
}
