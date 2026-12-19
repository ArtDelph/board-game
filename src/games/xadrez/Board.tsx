import { useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { Grade } from '../tab/Grade';
import { Peca } from './Pecas';
import { emXeque, fim, legais, type Estado } from '../../../games/xadrez/regras';

const GLIFO: Record<string, string> = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }; // so no seletor de promocao
const MOTIVO: Record<string, string> = { afogamento: 'Afogamento', cinquenta: 'Regra dos 50 lances', material: 'Material insuficiente' };

export function XadrezBoard({ G, ctx, moves, playerID }: BoardProps<Estado>) {
  const minhaCor = playerID === '0' ? 'w' : playerID === '1' ? 'b' : null;
  const [sel, setSel] = useState<number | null>(null);
  const [promo, setPromo] = useState<{ de: number; para: number } | null>(null);
  const lances = useMemo(() => legais(G), [G]);
  const resultado = fim(G);
  const minhaVez = !!minhaCor && minhaCor === G.vez && !ctx.gameover;
  const destinos = new Set(sel === null ? [] : lances.filter((l) => l.de === sel).map((l) => l.para));

  function clicar(sq: number) {
    if (!minhaVez || promo) return;
    if (sel !== null && destinos.has(sq)) {
      if (lances.some((l) => l.de === sel && l.para === sq && l.promo)) setPromo({ de: sel, para: sq });
      else moves.mover(sel, sq);
      setSel(null);
    } else {
      const p = G.tab[sq];
      setSel(p && p[0] === minhaCor && lances.some((l) => l.de === sq) ? sq : null);
    }
  }

  const status = resultado
    ? resultado.tipo === 'mate' ? `Xeque-mate! ${resultado.vencedor === 'w' ? 'Brancas' : 'Pretas'} vencem` : `Empate — ${MOTIVO[resultado.tipo]}`
    : !minhaCor ? `Vez das ${G.vez === 'w' ? 'brancas' : 'pretas'}`
    : minhaVez ? (emXeque(G) ? 'Sua vez — xeque!' : 'Sua vez') : 'Vez do adversário';

  return (
    <div className="tab-mesa tab-mesa--xadrez">
      <h2>Xadrez{minhaCor && <small> · {minhaCor === 'w' ? 'brancas' : 'pretas'}</small>}</h2>
      <p className="tab-status" role="status" aria-live="polite" data-minha={minhaVez || undefined}>{status}</p>
      <Grade
        tab={G.tab}
        virado={minhaCor === 'b'}
        render={(p) => <Peca p={p} />}
        sel={sel}
        destinos={destinos}
        ultimo={G.ultimo}
        onClick={clicar}
        rotulo="Tabuleiro de xadrez"
      />
      {promo && (
        <div className="tab-promo" role="group" aria-label="Promover peão">
          <span>Promover para:</span>
          {(['Q', 'R', 'B', 'N'] as const).map((t) => (
            <button key={t} type="button" className="tab-btn tab-btn--grande" aria-label={t} onClick={() => { moves.mover(promo.de, promo.para, t); setPromo(null); }}>
              {GLIFO[t]}
            </button>
          ))}
        </div>
      )}
      {ctx.gameover && <a className="tab-btn" href={location.pathname}>Voltar ao lobby</a>}
    </div>
  );
}
