import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { podeBater, naipeDe, rank, type PifeState } from '../../../games/pife/game';
import { Carta, type Naipe, type Valor } from '../baralho/Carta';
import './pife.css';

const cartaDe = (c: string) => (c.startsWith('joker') ? { valor: c as Valor } : { naipe: naipeDe(c) as Naipe, valor: c.split('_')[1] as Valor });
const ordNaipe = ['club', 'heart', 'spade', 'diamond', 'joker'];

export function PifeBoard({ G, ctx, moves, playerID, matchData }: BoardProps<PifeState>) {
  const [sel, setSel] = useState<number | null>(null);
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? '0';
  const fimMao = G.fase === 'fimMao';
  const minha = ctx.currentPlayer === playerID && !fimMao;
  const mao = (G.maos[eu] ?? []).map((c, i) => ({ c, i })).sort((a, b) => ordNaipe.indexOf(naipeDe(a.c)) - ordNaipe.indexOf(naipeDe(b.c)) || rank(a.c) - rank(b.c));
  const escolhida = sel !== null ? G.maos[eu]?.[sel] : undefined;
  const bate = !!escolhida && podeBater(G.maos[eu], escolhida, G.curinga);
  const topo = G.descarte[G.descarte.length - 1];
  const fimJogo = !!ctx.gameover;
  const status = fimMao
    ? (fimJogo ? 'Fim da partida' : `${nome(G.batedor ?? '')} bateu!`)
    : minha ? (G.fase === 'comprar' ? 'Sua vez: compre uma carta' : 'Descarte uma carta (ou bata)') : `Vez de ${nome(ctx.currentPlayer)}`;
  const rivais = ctx.playOrder.filter((p) => p !== eu);
  const curTxt = G.curinga === 'nenhum' ? 'Sem curinga' : G.curinga === 'joker' ? 'Curinga: os coringas' : 'Curinga: coringas e 2';
  const venc = (ctx.gameover as { vencedores?: string[] } | undefined)?.vencedores ?? [];
  return (
    <div className="pife">
      <div className="pife-topo">
        <b>{status}</b>
        <span className="pife-curinga">{curTxt} · Mão {G.maoNum} · Alvo {G.alvo} pts (menos é melhor)</span>
      </div>
      <div className="pife-rivais">
        {rivais.map((p) => (
          <div key={p} data-assento={p} className="pife-rival">
            <span className={`pife-nome ${ctx.currentPlayer === p && !fimMao ? 'vez' : ''}`}>{nome(p)} ({G.maos[p]?.length ?? 0})</span>
            <div className="pife-leque">{(G.maos[p] ?? []).map((c, i) => (fimMao ? <Carta key={i} {...cartaDe(c)} /> : <Carta key={i} verso />))}</div>
          </div>
        ))}
      </div>
      <div className="pife-centro">
        <div className="pife-pilha">
          <Carta verso desabilitada={!(minha && G.fase === 'comprar')} onClick={minha && G.fase === 'comprar' ? () => moves.comprarMonte() : undefined} />
          Monte ({G.monte.length})
        </div>
        <div className="pife-pilha">
          {topo ? <Carta {...cartaDe(topo)} desabilitada={!(minha && G.fase === 'comprar')} onClick={minha && G.fase === 'comprar' ? () => moves.comprarDescarte() : undefined} /> : <div className="pife-vazio" />}
          Descarte
        </div>
      </div>
      <div className="pife-mao">
        {mao.map(({ c, i }) => (
          <Carta key={`${c}-${i}`} {...cartaDe(c)} selecionada={sel === i} onClick={minha && G.fase === 'descartar' ? () => setSel(sel === i ? null : i) : undefined} />
        ))}
      </div>
      <div className="pife-base">
        <div className="pife-placar">
          {ctx.playOrder.map((p) => (
            <span key={p}>{nome(p)}: <b>{G.pontos[p]}</b>{fimMao && G.ultima[p] !== undefined ? ` (+${G.ultima[p]})` : ''}{venc.includes(p) ? ' 🏆' : ''}</span>
          ))}
        </div>
        {minha && G.fase === 'descartar' && (
          <>
            <button className="pife-btn" disabled={!escolhida} onClick={() => { if (escolhida) { moves.descartar(escolhida); setSel(null); } }}>Descartar</button>
            <button className="pife-btn ouro" disabled={!bate} title="As 9 cartas restantes devem formar 3 jogos de 3" onClick={() => { if (escolhida) { moves.bater(escolhida); setSel(null); } }}>Bater</button>
            <span>{escolhida ? (bate ? 'Pode bater descartando esta.' : 'Selecione a carta a descartar.') : 'Clique numa carta para escolher.'}</span>
          </>
        )}
        {fimMao && !fimJogo && ctx.currentPlayer === playerID && <button className="pife-btn" onClick={() => moves.continuar()}>Próxima mão</button>}
        {fimMao && !fimJogo && ctx.currentPlayer !== playerID && <span>Aguardando {nome(ctx.currentPlayer)} iniciar a próxima mão.</span>}
      </div>
    </div>
  );
}
