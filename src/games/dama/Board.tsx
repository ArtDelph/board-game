import { useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { Grade, Jogador } from '../tab/Grade';
import { fim, legais, type Estado } from '../../../games/dama/regras';

const ehDama = (p: string) => p === p.toUpperCase();
const descrever = (p: string) => `${ehDama(p) ? 'dama' : 'pedra'} ${p.toLowerCase() === 'w' ? 'branca' : 'preta'}`;
const Pedra = ({ p }: { p: string }) => (
  <span className="tab-disco" data-cor={p.toLowerCase()}>
    {ehDama(p) && <svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z" /><rect x="5" y="19" width="14" height="2.4" rx="1" /></svg>}
  </span>
);

export function DamaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<Estado>) {
  const minhaCor = playerID === '0' ? 'w' : playerID === '1' ? 'b' : null;
  const [sel, setSel] = useState<number | null>(null);
  const lances = useMemo(() => legais(G), [G]);
  const resultado = fim(G);
  const minhaVez = !!minhaCor && minhaCor === G.vez && !ctx.gameover;
  const destinos = new Set(sel === null ? [] : lances.filter((l) => l.de === sel).map((l) => l.caminho[l.caminho.length - 1]));
  const obrigatoria = lances.some((l) => l.capt.length > 0);

  function clicar(sq: number) {
    if (!minhaVez) return;
    if (sel !== null && destinos.has(sq)) {
      moves.mover(sel, sq);
      setSel(null);
    } else {
      const p = G.tab[sq];
      setSel(p && p.toLowerCase() === minhaCor && lances.some((l) => l.de === sq) ? sq : null);
    }
  }

  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? (id === '0' ? 'Brancas' : 'Pretas');
  const status = resultado
    ? resultado.tipo === 'vitoria' ? `${nome(resultado.vencedor === 'w' ? '0' : '1')} venceu!` : 'Empate'
    : minhaVez ? (sel !== null ? 'Toque na casa de destino' : obrigatoria ? 'Captura obrigatória: use uma peça marcada' : 'Sua vez: toque numa peça')
    : `Vez de ${nome(G.vez === 'w' ? '0' : '1')}`;
  const faixa = (id: string) => {
    const cor = id === '0' ? 'w' : 'b', rival = cor === 'w' ? 'b' : 'w';
    const capt = Array<string>(12 - G.tab.filter((p) => p?.toLowerCase() === rival).length).fill(rival);
    return <Jogador id={id} nome={nome(id)} cor={cor} vez={G.vez === cor && !resultado} eu={playerID === id} capturadas={capt}>{capt.map((p, i) => <Pedra key={i} p={p} />)}</Jogador>;
  };
  const embaixo = minhaCor === 'b' ? '1' : '0';

  return (
    <div className="tab-mesa">
      <header className="tab-info">
        <h2>Dama</h2>
        <p className="tab-status" role="status" aria-live="polite" data-minha={minhaVez || undefined}>{status}</p>
        {ctx.gameover && <a className="tab-btn" href={location.pathname}>Voltar ao início</a>}
      </header>
      <div className="tab-outro">{faixa(embaixo === '0' ? '1' : '0')}</div>
      <Grade
        tab={G.tab}
        virado={minhaCor === 'b'}
        render={(p) => <Pedra p={p} />}
        descrever={descrever}
        sel={sel}
        destinos={destinos}
        ultimo={G.ultimo}
        moveis={minhaVez && obrigatoria && sel === null ? new Set(lances.map((l) => l.de)) : undefined}
        onClick={clicar}
        rotulo="Tabuleiro de dama"
      />
      <div className="tab-eu">{faixa(embaixo)}</div>
    </div>
  );
}
