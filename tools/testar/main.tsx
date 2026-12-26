import { Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { catalogo } from '../../games/metas';
import { clientes } from '../../src/games/clientes';
import '../../src/index.css';
import '../../src/aparencia.css';
import '../../src/prefs';

// A barra fica na página de fora e o jogo num quadro abaixo: nada cobre nada.
const busca = new URLSearchParams(location.search);
const jogo = busca.get('jogo');
const n = Number(busca.get('n')) || 2;

/** Dentro do quadro: o jogo, visto pelo lugar indicado no #. Trocar de lugar não reinicia a partida. */
function Quadro() {
  const [eu, setEu] = useState(location.hash.slice(1) || '0');
  useEffect(() => {
    const ouvir = () => setEu(location.hash.slice(1) || '0');
    addEventListener('hashchange', ouvir);
    return () => removeEventListener('hashchange', ouvir);
  }, []);
  const Cliente = clientes[jogo!];
  return <Suspense fallback={<p>Carregando…</p>}><Cliente key={eu} matchID="teste" playerID={eu} /></Suspense>;
}

function Testar() {
  const [eu, setEu] = useState('0');
  const [rodada, setRodada] = useState(0);
  const meta = catalogo.find((c) => c.meta.id === jogo)?.meta;
  const botao = { minHeight: 40, padding: '0 12px', borderRadius: 8, border: '2px solid #1b2250', background: '#f7f0df', color: '#1b2250', font: 'inherit', cursor: 'pointer' };

  if (!meta) {
    return (
      <main style={{ padding: 16, display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', alignContent: 'start' }}>
        <h1 style={{ gridColumn: '1/-1' }}>Testar jogos sozinho</h1>
        {[...catalogo].sort((a, b) => a.meta.nome.localeCompare(b.meta.nome)).map(({ meta: m }) => (
          <a key={m.id} style={{ ...botao, display: 'flex', alignItems: 'center' }} href={`?jogo=${m.id}&n=${Math.max(m.minPlayers, Math.min(3, m.maxPlayers))}`}>{m.nome}</a>
        ))}
      </main>
    );
  }
  window.parent.document.title = `Testar: ${meta.nome}`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: 6, alignItems: 'center', background: '#1b2250', color: '#f7f0df' }}>
        <a style={{ ...botao, display: 'flex', alignItems: 'center' }} href="?">← Jogos</a>
        <label>Pessoas{' '}
          <select style={botao} value={n} onChange={(e) => { location.search = `?jogo=${jogo}&n=${e.target.value}`; }}>
            {Array.from({ length: meta.maxPlayers - meta.minPlayers + 1 }, (_, i) => meta.minPlayers + i).map((q) => <option key={q}>{q}</option>)}
          </select>
        </label>
        <span>Jogar como:</span>
        {Array.from({ length: n }, (_, i) => String(i)).map((id) => (
          <button key={id} type="button" style={{ ...botao, ...(id === eu ? { background: '#f2b632' } : null) }} aria-pressed={id === eu}
            onClick={() => { setEu(id); const f = document.querySelector('iframe'); if (f?.contentWindow) f.contentWindow.location.hash = id; }}>{Number(id) + 1}</button>
        ))}
        <button type="button" style={botao} onClick={() => { setEu('0'); setRodada(rodada + 1); }}>Recomeçar</button>
      </nav>
      <iframe key={rodada} title={meta.nome} src={`?jogo=${jogo}&n=${n}&quadro=1#0`} style={{ flex: 1, border: 0, width: '100%' }} />
    </div>
  );
}

if (busca.get('quadro')) {
  (window as unknown as { __n: number }).__n = n;
  createRoot(document.getElementById('root')!).render(<Quadro />);
} else {
  document.body.style.margin = '0';
  createRoot(document.getElementById('root')!).render(<Testar />);
}
