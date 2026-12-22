import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { podeBater, ehCoringa, naipeDe, rank, type CachetaState } from '../../../games/cacheta/game';
import { Carta, type Naipe, type Valor } from '../baralho/Carta';
import './cacheta.css';

const cartaDe = (c: string) => (c.startsWith('joker') ? { valor: c as Valor } : { naipe: naipeDe(c) as Naipe, valor: c.split('_')[1] as Valor });
const ordNaipe = ['club', 'heart', 'spade', 'diamond', 'joker'];

export function CachetaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<CachetaState>) {
  const [sel, setSel] = useState<number | null>(null);
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? '0';
  const minha = ctx.currentPlayer === playerID && !G.vencedor;
  const mao = (G.maos[eu] ?? []).map((c, i) => ({ c, i })).sort((a, b) => ordNaipe.indexOf(naipeDe(a.c)) - ordNaipe.indexOf(naipeDe(b.c)) || rank(a.c) - rank(b.c));
  const escolhida = sel !== null ? G.maos[eu]?.[sel] : undefined;
  const bate = !!escolhida && podeBater(G.maos[eu], escolhida, G.curinga, G.coringaValor);
  const topo = G.descarte[G.descarte.length - 1];
  const status = G.vencedor ? `${nome(G.vencedor)} bateu!` : minha ? (G.fase === 'comprar' ? 'Sua vez: compre uma carta' : 'Descarte uma carta (ou bata)') : `Vez de ${nome(ctx.currentPlayer)}`;
  const rivais = ctx.playOrder.filter((p) => p !== eu);
  const wild = (c: string) => ehCoringa(c, G.curinga, G.coringaValor);
  return (
    <div className="cacheta">
      <div className="cacheta-topo">
        <b>{status}</b>
        {G.curinga === 'joker' && <span className="cacheta-curinga">Curinga: os coringas</span>}
        {G.curinga === 'vira' && G.vira && <span className="cacheta-curinga">Vira: <Carta {...cartaDe(G.vira)} style={{ width: 32 }} /> curinga = {G.coringaValor === '1' ? 'Ás' : G.coringaValor}</span>}
      </div>
      <div className="cacheta-rivais">
        {rivais.map((p) => (
          <div key={p} data-assento={p} className="cacheta-rival">
            <span className={`cacheta-nome ${ctx.currentPlayer === p ? 'vez' : ''}`}>{nome(p)} ({G.maos[p]?.length ?? 0})</span>
            <div className="cacheta-leque">{(G.maos[p] ?? []).map((c, i) => (G.vencedor ? <Carta key={i} {...cartaDe(c)} /> : <Carta key={i} verso />))}</div>
          </div>
        ))}
      </div>
      <div className="cacheta-centro">
        <div className="cacheta-pilha">
          <Carta verso desabilitada={!(minha && G.fase === 'comprar')} onClick={minha && G.fase === 'comprar' ? () => moves.comprarMonte() : undefined} />
          Monte ({G.monte.length})
        </div>
        <div className="cacheta-pilha">
          {topo ? <Carta {...cartaDe(topo)} desabilitada={!(minha && G.fase === 'comprar')} onClick={minha && G.fase === 'comprar' ? () => moves.comprarDescarte() : undefined} /> : <div className="cacheta-vazio" />}
          Descarte
        </div>
      </div>
      <div className="cacheta-mao">
        {mao.map(({ c, i }) => (
          <Carta key={`${c}-${i}`} {...cartaDe(c)} selecionada={sel === i} className={G.vencedor && wild(c) ? 'jog' : ''} onClick={minha && G.fase === 'descartar' ? () => setSel(sel === i ? null : i) : undefined} />
        ))}
      </div>
      <div className="cacheta-base">
        {minha && G.fase === 'descartar' && (
          <>
            <button className="cacheta-btn" disabled={!escolhida} onClick={() => { if (escolhida) { moves.descartar(escolhida); setSel(null); } }}>Descartar</button>
            <button className="cacheta-btn ouro" disabled={!bate} title="As 9 cartas restantes devem formar só jogos" onClick={() => { if (escolhida) { moves.bater(escolhida); setSel(null); } }}>Bater</button>
            <span>{escolhida ? (bate ? 'Pode bater descartando esta.' : 'Selecione a carta a descartar.') : 'Clique numa carta para escolher.'}</span>
          </>
        )}
      </div>
    </div>
  );
}
