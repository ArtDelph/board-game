import { useEffect, useState } from 'react';
import { LISTAS, type Grupo, type Item } from './dados';

/** Sem acento e sem caixa: "dinamite" acha "Dinamite", "bencao" acha "Bênção". */
export const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Cartas cujo nome bate (primeiro) ou cujo texto cita a busca. */
export function buscar(grupos: Grupo[], busca: string): Item[] {
  const q = simples(busca.trim());
  if (!q) return [];
  const itens = grupos.flatMap((grupo) => grupo.itens);
  const noNome = itens.filter((i) => simples(i[0]).includes(q));
  return [...noNome, ...itens.filter((i) => !noNome.includes(i) && simples(i[1]).includes(q))];
}

const MAX = 12;

function Itens({ itens }: { itens: Item[] }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 8 }}>
      {itens.map(([nome, texto, img]) => (
        <li key={`${nome}|${texto}`} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: 8, border: '2px solid #1b2250', borderRadius: 10, background: '#fffaf0', fontSize: 14, lineHeight: 1.35 }}>
          {img && <img src={img} alt="" loading="lazy" width={52} style={{ flex: 'none', borderRadius: 6 }} />}
          <span><strong>{nome}</strong><br />{texto}</span>
        </li>
      ))}
    </ul>
  );
}

/** Busca e lista de todas as cartas com a função de cada uma, dentro do Como jogar. */
export function TodasAsCartas({ jogo }: { jogo: string }) {
  const [grupos, setGrupos] = useState<Grupo[] | null>(null);
  const [erro, setErro] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const precisa = aberto || !!busca.trim();
  useEffect(() => {
    if (!precisa || grupos) return;
    setErro(false);
    LISTAS[jogo]().then(setGrupos, () => setErro(true));
  }, [precisa, jogo, grupos]);
  const achadas = grupos ? buscar(grupos, busca) : [];
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontWeight: 700, marginBottom: 6 }}>
        O que faz a carta?
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Digite o nome da carta" autoComplete="off"
          style={{ display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 4, padding: '10px 12px', border: '2px solid #1b2250', borderRadius: 10, background: '#fffaf0', color: '#1b2250', font: '400 16px "DM Sans", sans-serif' }} />
      </label>
      {erro && <p role="alert">Não deu para carregar a lista. Feche e abra de novo.</p>}
      {precisa && !erro && !grupos && <p role="status">Carregando as cartas…</p>}
      {grupos && !!busca.trim() && (
        <>
          <p role="status" style={{ margin: '0 0 6px', fontSize: 13 }}>{achadas.length ? `${achadas.length} ${achadas.length > 1 ? 'resultados' : 'resultado'}${achadas.length > MAX ? `, mostrando ${MAX}` : ''}` : 'Nenhuma carta com esse nome.'}</p>
          <Itens itens={achadas.slice(0, MAX)} />
        </>
      )}
      <details onToggle={(e) => { if (e.target === e.currentTarget) setAberto(e.currentTarget.open); }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700, padding: '10px 0' }}>Todas as cartas e o que fazem</summary>
        {grupos?.map((grupo) => (
          <details key={grupo.titulo} open={grupos.length === 1} style={{ margin: '8px 0' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 700, padding: '6px 0' }}>{grupo.titulo} ({grupo.itens.length})</summary>
            <Itens itens={grupo.itens} />
          </details>
        ))}
      </details>
    </div>
  );
}
