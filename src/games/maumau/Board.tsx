import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { jogavel, naipeDe, valorDe, type MauMauState } from '../../../games/maumau/game';
import { Carta, NOME_NAIPE, SIMBOLO, NAIPES, VALORES, type Naipe, type Valor } from '../baralho/Carta';
import './maumau.css';

const cartaDe = (c: string) => ({ naipe: naipeDe(c) as Naipe, valor: valorDe(c) as Valor });
const ordV = (c: string) => VALORES.indexOf(valorDe(c) as Valor);

export function MauMauBoard({ G, ctx, moves, playerID, matchData }: BoardProps<MauMauState>) {
  const [mm, setMm] = useState(false);
  const [escolhendo, setEscolhendo] = useState<string | null>(null);
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? '0';
  const minha = ctx.currentPlayer === playerID && !ctx.gameover;
  const mao = [...(G.maos[eu] ?? [])].sort((a, b) => NAIPES.indexOf(naipeDe(a) as Naipe) - NAIPES.indexOf(naipeDe(b) as Naipe) || ordV(a) - ordV(b));
  const topo = G.descarte[G.descarte.length - 1];
  const outros = ctx.playOrder.filter((p) => p !== eu);
  const status = ctx.gameover ? `${nome(ctx.gameover.winner)} venceu!` : minha ? (G.comprou ? 'Jogue a carta comprada ou passe' : 'Sua vez') : `Vez de ${nome(ctx.currentPlayer)}`;
  const aviso = G.aviso ? `${nome(G.aviso.split('|')[0])} ${G.aviso.split('|')[1]}` : '';
  const jogar = (c: string, naipe?: string) => { moves.jogar(c, naipe, mm); setMm(false); setEscolhendo(null); };
  const clicar = (c: string) => (valorDe(c) === 'jack' ? setEscolhendo(c) : jogar(c));

  return (
    <div className="maumau">
      <div className="maumau-topo">
        <b>{status}</b>
        <span className="maumau-info">Naipe: {SIMBOLO[G.naipe as Naipe]} {NOME_NAIPE[G.naipe as Naipe]} · Sentido {G.dir === 1 ? '→' : '←'}</span>
      </div>
      <div className="maumau-oponentes">
        {outros.map((p) => (
          <div key={p} data-assento={p} className="maumau-op">
            <span className={`maumau-nome ${ctx.currentPlayer === p ? 'vez' : ''}`}>{nome(p)} ({G.maos[p]?.length ?? 0})</span>
            <div className="maumau-leque">{(G.maos[p] ?? []).map((_, i) => <Carta key={i} verso />)}</div>
          </div>
        ))}
      </div>
      <div className="maumau-centro">
        <div className="maumau-pilha">
          <Carta verso titulo="Comprar" onClick={minha && !G.comprou ? () => moves.comprar() : undefined} />
          <span>Monte ({G.monte.length})</span>
        </div>
        <div className="maumau-pilha">
          <Carta {...cartaDe(topo)} />
          {G.pend > 0 ? <span className="maumau-pend">+{G.pend}</span> : <span>Descarte</span>}
        </div>
      </div>
      <div className="maumau-mao">
        {mao.map((c) => {
          const ok = minha && jogavel(G, c);
          return <Carta key={c} {...cartaDe(c)} selecionada={escolhendo === c} className={ok ? 'jog' : ''} desabilitada={!!playerID && minha && !ok} onClick={ok ? () => clicar(c) : undefined} />;
        })}
      </div>
      <div className="maumau-base">
        {escolhendo && (<>
          <span>Escolha o naipe:</span>
          {NAIPES.map((n) => <button key={n} className="maumau-btn naipe" title={NOME_NAIPE[n]} onClick={() => jogar(escolhendo, n)}>{SIMBOLO[n]}</button>)}
          <button className="maumau-btn mm" onClick={() => setEscolhendo(null)}>Cancelar</button>
        </>)}
        {minha && G.maumau && mao.length === 2 && <button className={`maumau-btn mm ${mm ? 'on' : ''}`} onClick={() => setMm(!mm)}>Mau-Mau!{mm ? ' ✓' : ''}</button>}
        {minha && G.pend > 0 && <button className="maumau-btn" onClick={() => moves.comprar()}>Comprar {G.pend}</button>}
        {minha && G.comprou && <button className="maumau-btn" onClick={() => moves.passar()}>Passar</button>}
        {aviso && <span className="maumau-aviso">{aviso}</span>}
      </div>
    </div>
  );
}
