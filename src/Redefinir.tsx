import { useState } from 'react';
import { API } from './grupoApi';

/** Pagina aberta pelo link do e-mail: /?reset=TOKEN */
export function Redefinir({ token }: { token: string }) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    const r = await fetch(`${API}/conta/redefinir?${new URLSearchParams({ token })}`, { method: 'POST', headers: { 'x-senha': senha } });
    if (r.ok) setFeito(true); else setErro(await r.text());
  }
  return (
    <main className="ui-pagina">
      <header className="ui-cab"><h1>Nova <em>senha</em></h1></header>
      {feito ? (
        <section className="ui-card">
          <p>Senha alterada! Entre com a nova senha.</p>
          <a className="ui-btn ui-btn--primario" href="/">Ir para o Lobby</a>
        </section>
      ) : (
        <form className="ui-card" onSubmit={enviar}>
          <label className="ui-campo">Nova senha
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} minLength={4} required autoFocus autoComplete="new-password" />
          </label>
          <button type="submit" className="ui-btn ui-btn--primario">Salvar senha</button>
          <a href="/">← Lobby</a>
          {erro && <p className="ui-msg ui-msg--erro" role="alert">{erro}</p>}
        </form>
      )}
    </main>
  );
}
