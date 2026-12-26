import { Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { catalogo } from '../../games/metas';
import { clientes } from '../../src/games/clientes';
import { Ficha } from '../../src/inicio/Ficha';
import '../../src/index.css';
import '../../src/home.css';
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
  const [opcoes, setOpcoes] = useState('');
  const meta = catalogo.find((c) => c.meta.id === jogo)?.meta;
  const botao = { minHeight: 40, padding: '0 12px', borderRadius: 8, border: '2px solid #1b2250', background: '#f7f0df', color: '#1b2250', font: 'inherit', cursor: 'pointer' };

  // A mesma ficha do site: pessoas, modo, expansões e variantes. Ao confirmar, abre a partida aqui.
  const testar = (id: string) => (q: number, setup: unknown, tema: string) => {
    const p = new URLSearchParams({ jogo: id, n: String(q), tema });
    if (setup !== undefined) p.set('setup', JSON.stringify(setup));
    location.search = String(p);
  };
  const aberta = catalogo.find((c) => c.meta.id === opcoes)?.meta;
  const ficha = aberta && <Ficha key={aberta.id} meta={aberta} pessoas={jogo === aberta.id ? n : Math.max(aberta.minPlayers, Math.min(3, aberta.maxPlayers))} aoFechar={() => setOpcoes('')} aoTestar={testar(aberta.id)} />;
  if (!meta) {
    return (
      <main style={{ padding: 16, display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', alignContent: 'start' }}>
        <h1 style={{ gridColumn: '1/-1' }}>Testar jogos sozinho</h1>
        {[...catalogo].sort((a, b) => a.meta.nome.localeCompare(b.meta.nome)).map(({ meta: m }) => (
          <button key={m.id} type="button" style={{ ...botao, textAlign: 'left' }} onClick={() => setOpcoes(m.id)}>{m.nome}</button>
        ))}
        {ficha}
      </main>
    );
  }
  window.parent.document.title = `Testar: ${meta.nome}`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: 6, alignItems: 'center', background: '#1b2250', color: '#f7f0df' }}>
        <a style={{ ...botao, display: 'flex', alignItems: 'center' }} href="?">← Jogos</a>
        <button type="button" style={botao} onClick={() => setOpcoes(meta.id)}>Opções</button>
        <span>Jogar como:</span>
        {Array.from({ length: n }, (_, i) => String(i)).map((id) => (
          <button key={id} type="button" style={{ ...botao, ...(id === eu ? { background: '#f2b632' } : null) }} aria-pressed={id === eu}
            onClick={() => { setEu(id); const f = document.querySelector('iframe'); if (f?.contentWindow) f.contentWindow.location.hash = id; }}>{Number(id) + 1}</button>
        ))}
        <button type="button" style={botao} onClick={() => { setEu('0'); setRodada(rodada + 1); }}>Recomeçar</button>
      </nav>
      {ficha}
      <iframe key={rodada} title={meta.nome} src={`${location.search}&quadro=1#0`} style={{ flex: 1, border: 0, width: '100%' }} />
    </div>
  );
}

if (busca.get('quadro')) {
  const opc = busca.get('setup');
  Object.assign(window, { __n: n, __setup: opc ? JSON.parse(opc) : undefined });
  createRoot(document.getElementById('root')!).render(<Quadro />);
} else {
  document.body.style.margin = '0';
  createRoot(document.getElementById('root')!).render(<Testar />);
}
