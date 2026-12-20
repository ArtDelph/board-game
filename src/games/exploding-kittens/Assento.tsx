import type { EkState } from '../../../games/exploding-kittens/game';
import { Carta } from './Carta';

/** Selos de estado de um jogador (vez, morto, Blind, I'll Take That, escolhendo). */
export function Selos({ G, p, nome }: { G: EkState; p: string; nome: (p: string) => string }) {
  const s: [string, string][] = [];
  if (!G.vivos[p]) s.push(['morto', 'Morto']);
  else if (G.vez === p) s.push(['vez', G.pend > 1 ? `Vez · ${G.pend} turnos` : 'Vez']);
  if (G.cego[p]) s.push(['cego', 'Blind']);
  for (const t of G.tomando) if (t.de === p) s.push(['toma', `${nome(t.para)} rouba a próxima`]);
  if (G.fila[0]?.jogador === p) s.push(['esc', 'Escolhendo']);
  if (G.janela?.jogador === p) s.push(['jog', 'Jogou carta']);
  return <div className="ek-selos">{s.map(([k, t]) => <span key={k + t} className="ek-selo" data-selo={k}>{t}</span>)}</div>;
}

/** Adversario: nome, nº de cartas, selos, cartas marcadas (visiveis) e cartas na mesa (Barking). */
export function Assento({ G, p, nome }: { G: EkState; p: string; nome: (p: string) => string }) {
  const mao = G.maos[p] ?? [];
  const marcadas = mao.filter((c) => c !== '?');
  const mesa = G.mesa[p] ?? [];
  return (
    <article className="ek-assento" data-jogador={p} data-vez={(G.vez === p && G.vivos[p]) || undefined} data-morto={!G.vivos[p] || undefined}>
      <header className="ek-assento__cab">
        <strong>{nome(p)}</strong>
        <span className="ek-qtd" title="Cartas na mão" data-n={mao.length}>{mao.length}</span>
      </header>
      <Selos G={G} p={p} nome={nome} />
      {(marcadas.length > 0 || mesa.length > 0) && (
        <div className="ek-assento__cartas">
          {marcadas.map((c) => <Carta key={c} id={c} mini marca />)}
          {mesa.map((c) => <Carta key={c} id={c} mini extra={<small className="ek-carta__rot">Na mesa</small>} />)}
        </div>
      )}
    </article>
  );
}
