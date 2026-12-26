import { useEffect, useRef, useState } from 'react';
import { msgErro } from './conexao';
import { atualizarGrupo, chamar, type GrupoEstado, type Identidade } from './grupoApi';

const REACOES = ['👍', '😂', '🔥', '😱', '👏', 'Bora!'];

/** Conversa do grupo, dentro da página (nada flutua sobre a lista nem sobre a voz). */
export function ChatGrupo({ g, eu }: { g: GrupoEstado; eu: Identidade }) {
  const falas = g.conversa ?? [];
  const ultima = falas.at(-1)?.id ?? 0;
  const [aberto, setAberto] = useState(false);
  // Guardado na aba: voltar de uma partida não marca tudo como novo outra vez.
  const chave = `bg:visto:${g.id}`;
  const [visto, setVisto] = useState(() => Number(sessionStorage.getItem(chave)) || 0);
  const [texto, setTexto] = useState('');
  const [msg, setMsg] = useState('');
  const lista = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    setVisto(ultima);
    sessionStorage.setItem(chave, String(ultima));
    // Rola só a lista, sem puxar a página.
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight;
  }, [aberto, ultima, chave]);
  const novas = aberto ? 0 : falas.filter((f) => f.id > visto && f.pid !== eu.pid).length;
  async function falar(t: string) {
    if (!t.trim()) return;
    setMsg('');
    try { await chamar(`/grupo/${g.id}/falar`, { token: eu.token, texto: t }); setTexto((x) => (x === t ? '' : x)); void atualizarGrupo(g.id); }
    catch (e) { setMsg(msgErro(e)); }
  }
  return (
    <details className="ui-card gr-chat" onToggle={(e) => setAberto(e.currentTarget.open)}>
      <summary><span aria-hidden>{aberto ? '▾' : '▸'}</span>Conversa do grupo{novas > 0 && <b>{novas === 1 ? '1 nova' : `${novas} novas`}</b>}</summary>
      <div ref={lista} className="gr-falas" aria-live="polite">
        {falas.length ? falas.map((f) => <p key={f.id}><strong>{f.pid === eu.pid ? 'Você' : f.nome}:</strong> {f.texto}</p>) : <p className="ui-mudo">Ninguém falou ainda.</p>}
      </div>
      <div className="gr-reacoes" role="group" aria-label="Reações">
        {REACOES.map((r) => <button key={r} type="button" className="ui-btn" onClick={() => falar(r)}>{r}</button>)}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void falar(texto); }}>
        <input value={texto} maxLength={200} aria-label="Mensagem" placeholder="Mensagem…" onChange={(e) => setTexto(e.target.value)} />
        <button type="submit" className="ui-btn">Enviar</button>
      </form>
      {msg && <p className="ui-msg ui-msg--erro" role="alert">{msg}</p>}
    </details>
  );
}
