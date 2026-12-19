import { useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { Grade } from '../tab/Grade';
import { fim, legais, type Estado } from '../../../games/dama/regras';

export function DamaBoard({ G, ctx, moves, playerID }: BoardProps<Estado>) {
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

  const status = resultado
    ? resultado.tipo === 'vitoria' ? `${resultado.vencedor === 'w' ? 'Brancas' : 'Pretas'} vencem!` : 'Empate'
    : !minhaCor ? `Vez das ${G.vez === 'w' ? 'brancas' : 'pretas'}`
    : minhaVez ? (obrigatoria ? 'Sua vez — captura obrigatória' : 'Sua vez') : 'Vez do adversário';

  return (
    <div className="tab-mesa">
      <h2>Dama{minhaCor && <small> · {minhaCor === 'w' ? 'brancas' : 'pretas'}</small>}</h2>
      <p className="tab-status" role="status" aria-live="polite" data-minha={minhaVez || undefined}>{status}</p>
      <Grade
        tab={G.tab}
        virado={minhaCor === 'b'}
        render={(p) => <span className="tab-disco" data-cor={p.toLowerCase()}>{p === p.toUpperCase() ? '♛' : ''}</span>}
        sel={sel}
        destinos={destinos}
        ultimo={G.ultimo}
        onClick={clicar}
        rotulo="Tabuleiro de dama"
      />
      {ctx.gameover && <a className="tab-btn" href={location.pathname}>Voltar ao lobby</a>}
    </div>
  );
}
