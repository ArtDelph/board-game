import { useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { Grade, Jogador } from '../tab/Grade';
import { Peca } from './Pecas';
import { emXeque, fim, legais, type Estado } from '../../../games/xadrez/regras';

const TIPO: Record<string, string> = { K: 'rei', Q: 'dama', R: 'torre', B: 'bispo', N: 'cavalo', P: 'peão' };
const descrever = (p: string) => `${TIPO[p[1]]} ${'QR'.includes(p[1]) ? (p[0] === 'w' ? 'branca' : 'preta') : p[0] === 'w' ? 'branco' : 'preto'}`;
/** Pecas da cor que ja foram capturadas (peca a mais = peao promovido, que nao conta como capturado). */
const fora = (tab: (string | null)[], cor: string) => {
  const n = (t: string) => tab.filter((p) => p === cor + t).length;
  const oficiais = ([['Q', 1], ['R', 2], ['B', 2], ['N', 2]] as const).map(([t, q]) => [t, q - n(t)] as const);
  const promovidos = oficiais.reduce((s, [, f]) => s + Math.max(-f, 0), 0);
  return [...oficiais, ['P', 8 - n('P') - promovidos] as const].flatMap(([t, f]) => Array<string>(Math.max(f, 0)).fill(cor + t));
};
const MOTIVO: Record<string, string> = { afogamento: 'Afogamento', cinquenta: 'Regra dos 50 lances', material: 'Material insuficiente' };

export function XadrezBoard({ G, ctx, moves, playerID, matchData }: BoardProps<Estado>) {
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

  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? (id === '0' ? 'Brancas' : 'Pretas');
  const xeque = emXeque(G);
  const status = resultado
    ? resultado.tipo === 'mate' ? `Xeque-mate! ${nome(resultado.vencedor === 'w' ? '0' : '1')} venceu` : `Empate: ${MOTIVO[resultado.tipo].toLowerCase()}`
    : promo ? 'Escolha a peça da promoção'
    : minhaVez ? (xeque ? 'Xeque! Proteja o seu rei' : sel !== null ? 'Toque na casa de destino' : 'Sua vez: toque numa peça marcada')
    : `Vez de ${nome(G.vez === 'w' ? '0' : '1')}${xeque ? ' (em xeque)' : ''}`;
  const faixa = (id: string) => {
    const cor = id === '0' ? 'w' : 'b';
    const capt = fora(G.tab, cor === 'w' ? 'b' : 'w');
    return <Jogador id={id} nome={nome(id)} cor={cor} vez={G.vez === cor && !resultado} eu={playerID === id} capturadas={capt}>{capt.map((p, i) => <Peca key={i} p={p} />)}</Jogador>;
  };
  const embaixo = minhaCor === 'b' ? '1' : '0';

  return (
    <div className="tab-mesa tab-mesa--xadrez">
      <header className="tab-info">
        <h2>Xadrez</h2>
        <p className="tab-status" role="status" aria-live="polite" data-minha={minhaVez || undefined} data-xeque={(xeque && (minhaVez || !!resultado)) || undefined}>{status}</p>
        {ctx.gameover && <a className="tab-btn" href={location.pathname}>Voltar ao início</a>}
      </header>
      <div className="tab-outro">{faixa(embaixo === '0' ? '1' : '0')}</div>
      <Grade
        tab={G.tab}
        virado={minhaCor === 'b'}
        render={(p) => <Peca p={p} />}
        descrever={descrever}
        sel={promo?.de ?? sel}
        destinos={destinos}
        ultimo={G.ultimo}
        moveis={minhaVez && sel === null && !promo ? new Set(lances.map((l) => l.de)) : undefined}
        alerta={xeque ? G.tab.indexOf(`${G.vez}K`) : null}
        onClick={clicar}
        rotulo="Tabuleiro de xadrez"
      />
      <div className="tab-eu">
        {promo ? (
          <div className="tab-promo" role="group" aria-label="Promover peão">
            {(['Q', 'R', 'B', 'N'] as const).map((t) => (
              <button key={t} type="button" aria-label={`Promover a ${TIPO[t]}`} title={TIPO[t]} onClick={() => { moves.mover(promo.de, promo.para, t); setPromo(null); }}>
                <Peca p={`${minhaCor}${t}`} />
              </button>
            ))}
            <button type="button" onClick={() => setPromo(null)}>Voltar</button>
          </div>
        ) : faixa(embaixo)}
      </div>
    </div>
  );
}
