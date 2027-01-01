import { useEffect, useState } from 'react';
import { LISTAS, type Grupo } from './dados';

/** Lista de todas as cartas com a função de cada uma, dentro do Como jogar. */
export function TodasAsCartas({ jogo }: { jogo: string }) {
  const [grupos, setGrupos] = useState<Grupo[] | null>(null);
  const [erro, setErro] = useState(false);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (!aberto || grupos) return;
    setErro(false);
    LISTAS[jogo]().then(setGrupos, () => setErro(true));
  }, [aberto, jogo, grupos]);
  return (
    <details style={{ marginBottom: 16 }} onToggle={(e) => { if (e.target === e.currentTarget) setAberto(e.currentTarget.open); }}>
      <summary style={{ cursor: 'pointer', fontWeight: 700, padding: '10px 0' }}>Todas as cartas e o que fazem</summary>
      {erro && <p role="alert">Não deu para carregar a lista. Feche e abra de novo.</p>}
      {aberto && !erro && !grupos && <p role="status">Carregando as cartas…</p>}
      {grupos?.map((grupo) => (
        <details key={grupo.titulo} open={grupos.length === 1} style={{ margin: '8px 0' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, padding: '6px 0' }}>{grupo.titulo} ({grupo.itens.length})</summary>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 8 }}>
            {grupo.itens.map(([nome, texto]) => (
              <li key={`${nome}|${texto}`} style={{ padding: 8, border: '2px solid #1b2250', borderRadius: 10, background: '#fffaf0', fontSize: 14, lineHeight: 1.35 }}><strong>{nome}</strong><br />{texto}</li>
            ))}
          </ul>
        </details>
      ))}
    </details>
  );
}
