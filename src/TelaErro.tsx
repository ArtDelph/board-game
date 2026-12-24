import { Component, type ErrorInfo, type ReactNode } from 'react';
import { API } from './grupoApi';
import { voltarLobby } from './salaUi';

const enviados = new Set<string>();
/** Guarda o erro no servidor: só mensagem, pilha, jogo e sala (nunca nome, chat ou credencial). */
function registrar(e: unknown, onde: string) {
  const q = new URLSearchParams(location.search);
  const erro = e instanceof Error ? e : new Error(String(e));
  const chave = `${onde}|${erro.message}`;
  if (enviados.has(chave) || enviados.size >= 5) return;
  enviados.add(chave);
  // text/plain evita o preflight de CORS.
  fetch(`${API}/erro`, {
    method: 'POST', keepalive: true, headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({ msg: erro.message.slice(0, 500), pilha: (erro.stack ?? '').slice(0, 3000), onde: onde.slice(0, 1000), jogo: q.get('game') ?? '', sala: q.get('match') ?? '' }),
  }).catch(() => {});
}

/** Se uma tela quebrar, mostra saída clara em vez de página em branco. */
export class TelaErro extends Component<{ children: ReactNode }, { erro: unknown }> {
  state = { erro: null as unknown };
  static getDerivedStateFromError(erro: unknown) { return { erro: erro ?? new Error('Erro desconhecido') }; }
  componentDidCatch(erro: unknown, info: ErrorInfo) { registrar(erro, info.componentStack ?? ''); }
  render() {
    if (!this.state.erro) return this.props.children;
    const naSala = new URLSearchParams(location.search).has('match');
    return (
      <main className="ui-pagina">
        <header className="ui-cab"><h1>A mesa <em>virou.</em></h1></header>
        <section className="ui-card" role="alert">
          <p>{naSala ? 'Algo quebrou nesta tela. A partida fica guardada no servidor: recarregue para voltar ao seu lugar.' : 'Algo quebrou nesta tela. Recarregar costuma resolver.'}</p>
          <div className="ui-link">
            <button type="button" className="ui-btn ui-btn--primario" onClick={() => location.reload()}>Recarregar</button>
            <button type="button" className="ui-btn" onClick={voltarLobby}>Voltar ao início</button>
          </div>
        </section>
      </main>
    );
  }
}
