import { useState, type ReactNode } from 'react';
import { useServidor } from './conexao';
import { navegar } from './nav';

/** Partida salva no aparelho (credencial em `bg:<jogo>:<match>`). */
export interface SalaSalva { chave: string; game: string; match: string; playerID: string; t: number }

export function salasSalvas(): SalaSalva[] {
  const out: SalaSalva[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i) ?? '';
    const m = /^bg:([^:]+):(.+)$/.exec(chave);
    if (!m || m[1] === 'grupo') continue;
    try {
      const c = JSON.parse(localStorage.getItem(chave) ?? 'null');
      if (c?.playerID != null && c?.credentials) out.push({ chave, game: m[1], match: m[2], playerID: String(c.playerID), t: Number(c.t) || 0 });
    } catch { /* entrada corrompida: ignora */ }
  }
  out.sort((a, b) => b.t - a.t);
  // Limpa credenciais muito antigas (> 24h) ou excedentes (> 10) para não acumular lixo no localStorage.
  const agora = Date.now();
  return out.filter((s, idx) => {
    if (idx < 10 && (!s.t || agora - s.t < 86_400_000)) return true;
    try { localStorage.removeItem(s.chave); } catch { /* sem espaco */ }
    return false;
  });
}

/** Ajuda curta: "?" que mostra a dica ao passar o mouse, focar (Tab) ou tocar. */
export function Ajuda({ dica }: { dica: string }) {
  return <span className="ui-ajuda" tabIndex={0} role="img" aria-label={dica} data-dica={dica}>?</span>;
}

/** Link de convite grande com Copiar e Compartilhar (quando o aparelho suporta). */
export function Convite({ link, titulo = 'Convide a turma' }: { link: string; titulo?: string }) {
  const [ok, setOk] = useState('');
  const [qr, setQr] = useState('');
  async function mostrarQr() {
    if (qr) { setQr(''); return; }
    // O código é gerado no aparelho; a biblioteca só baixa quando pedem.
    try {
      const { renderSVG } = await import('uqr');
      setQr(`data:image/svg+xml,${encodeURIComponent(renderSVG(link, { border: 4 }))}`);
    } catch { setOk('Não deu para gerar o QR. Use o link.'); }
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(link); setOk('Link copiado!'); } catch { setOk('Selecione o link e copie.'); }
    setTimeout(() => setOk(''), 2200);
  }
  const share = typeof navigator.share === 'function';
  return (
    <div className="ui-convite">
      <label className="ui-campo"><span>{titulo}</span>
        <input readOnly value={link} onFocus={(e) => e.target.select()} aria-describedby="convite-ok" />
      </label>
      <div className="ui-link">
        <button type="button" className="ui-btn ui-btn--primario" onClick={copiar}>Copiar link</button>
        {share && <button type="button" className="ui-btn" onClick={() => navigator.share({ title: 'Mesa & Amigos', text: 'Vem jogar comigo!', url: link }).catch(() => {})}>Compartilhar</button>}
        <button type="button" className="ui-btn" aria-expanded={!!qr} onClick={mostrarQr}>{qr ? 'Esconder QR' : 'Mostrar QR'}</button>
      </div>
      {qr && <img className="ui-qr" src={qr} alt="QR code do link: aponte a câmera para entrar" width={240} height={240} />}
      <p id="convite-ok" className="ui-msg" role="status" aria-live="polite">{ok}</p>
    </div>
  );
}

/** Tela de estado (carregando/erro) com ações claras. */
export function Estado({ titulo, texto, erro, children }: { titulo: string; texto?: string; erro?: boolean; children?: ReactNode }) {
  return (
    <main className="ui-pagina">
      <header className="ui-cab"><h1>{titulo}</h1></header>
      <section className="ui-card">
        {texto && <p className={erro ? 'ui-msg ui-msg--erro' : 'ui-mudo'} role={erro ? 'alert' : 'status'}>{texto}</p>}
        <div className="ui-link">{children}</div>
      </section>
    </main>
  );
}

/** Texto de carregamento que avisa quando o servidor está acordando. */
export function Carregando({ texto }: { texto: string }) {
  const s = useServidor();
  return (
    <p className="ui-mudo" role="status" aria-live="polite">
      {s === 'acordando' ? 'Acordando o servidor… pode levar até 1 minuto.' : s === 'falhou' ? 'Servidor sem resposta.' : texto}
    </p>
  );
}

export const voltarLobby = () => navegar('');
