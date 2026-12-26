import { useState } from 'react';
import { API } from './grupoApi';
import { navegar } from './nav';

/** Pagina aberta pelo link do e-mail: /?reset=TOKEN */
export function Redefinir({ token }: { token: string }) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState(false);
  const [busy, setBusy] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setBusy(true);
    try {
      const r = await fetch(`${API}/conta/redefinir`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, senha }),
      });
      if (r.ok) setFeito(true); else setErro((await r.text()) || 'Não foi possível salvar a senha.');
    } catch {
      setErro('Sem conexão com o servidor. Tente de novo em instantes.');
    } finally { setBusy(false); }
  }
  const irInicio = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navegar('');
  };
  return (
    <main className="ui-pagina">
      <header className="ui-cab"><h1>Nova <em>senha</em></h1></header>
      {feito ? (
        <section className="ui-card">
          <p>Senha alterada! Entre com a nova senha.</p>
          <a className="ui-btn ui-btn--primario" href={location.pathname} onClick={irInicio}>Ir para o Lobby</a>
        </section>
      ) : (
        <form className="ui-card" onSubmit={enviar}>
          <label className="ui-campo">Nova senha
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} minLength={4} required autoComplete="new-password" />
          </label>
          <button type="submit" className="ui-btn ui-btn--primario" disabled={busy}>{busy ? 'Salvando…' : 'Salvar senha'}</button>
          <a href={location.pathname} onClick={irInicio}>← Lobby</a>
          {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
        </form>
      )}
    </main>
  );
}
