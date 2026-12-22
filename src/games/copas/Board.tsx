import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { jogaveis, forca, naipeDe, DIRECOES, direcao, type CopasState } from '../../../games/copas/game';
import { Carta, type Naipe, type Valor } from '../baralho/Carta';
import './copas.css';

const cartaDe = (c: string) => { const [n, v] = c.split('_'); return { naipe: n as Naipe, valor: v as Valor }; };
const ordNaipe = ['club', 'heart', 'spade', 'diamond'];

export function CopasBoard({ G, ctx, moves, playerID, matchData }: BoardProps<CopasState>) {
  const [sel, setSel] = useState<string[]>([]);
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? '0';
  const rel = (p: string) => (Number(p) - Number(eu) + 4) % 4;
  const porRel = (r: number) => String((Number(eu) + r) % 4);
  const minha = ctx.currentPlayer === playerID;
  const mao = [...(G.maos[eu] ?? [])].sort((a, b) => ordNaipe.indexOf(naipeDe(a)) - ordNaipe.indexOf(naipeDe(b)) || forca(b) - forca(a));
  const ok = minha && G.etapa === 'jogando' ? jogaveis(G, eu) : [];
  const dir = DIRECOES[direcao(G.rodada)];
  const alterna = (c: string) => setSel((s) => (s.includes(c) ? s.filter((x) => x !== c) : s.length < 3 ? [...s, c] : s));
  const passando = G.etapa === 'passe' && minha;
  const Lado = ({ r, cls }: { r: number; cls?: string }) => {
    const p = porRel(r);
    return (
      <div data-assento={p} className={`copas-lado ${cls ?? ''}`}>
        <span className={`copas-nome ${ctx.currentPlayer === p ? 'vez' : ''}`}>{nome(p)} · {G.etapa === 'fim' ? G.ganho[p] : G.mao[p]} pts</span>
        <div className="copas-leque">{(G.maos[p] ?? []).map((_, i) => <Carta key={i} verso />)}</div>
      </div>
    );
  };
  const status = G.etapa === 'fim'
    ? (G.lua ? `${nome(G.lua)} atirou na lua! Os outros somam 26.` : 'Fim da mão')
    : G.etapa === 'passe'
      ? (minha ? `Escolha 3 cartas para passar (${dir})` : `${nome(ctx.currentPlayer)} escolhe as cartas (${dir})`)
      : minha ? 'Sua vez' : `Vez de ${nome(ctx.currentPlayer)}`;
  const novas = G.etapa === 'jogando' && G.vazas === 0 ? (G.recebidas[eu] ?? []) : [];
  return (
    <div className="copas">
      <div className="copas-topo">
        <b>{status}</b>
        <span className="copas-info">Passe: {dir} · Copas {G.quebrada ? 'quebradas' : 'ainda não quebradas'}</span>
      </div>
      <div className="copas-area">
        <div className="copas-topo-lado"><Lado r={2} /></div>
        <Lado r={1} cls="v" />
        <div className="copas-centro">
          {G.vaza.map((j) => (
            <div key={j.p} className={`c-${rel(j.p)} ${G.fechada && G.vencedorVaza === j.p ? 'win' : ''}`}><Carta {...cartaDe(j.c)} titulo={nome(j.p)} /></div>
          ))}
        </div>
        <Lado r={3} cls="v" />
      </div>
      <div className="copas-mao">
        {mao.map((c) => (
          G.etapa === 'passe'
            ? <Carta key={c} {...cartaDe(c)} selecionada={sel.includes(c)} desabilitada={!passando} onClick={passando ? () => alterna(c) : undefined} />
            : <Carta key={c} {...cartaDe(c)} className={ok.includes(c) ? 'jog' : novas.includes(c) ? 'nova' : ''} desabilitada={!!playerID && minha && G.etapa === 'jogando' && !ok.includes(c)} onClick={minha && ok.includes(c) ? () => moves.jogar(c) : undefined} />
        ))}
      </div>
      <div className="copas-base">
        <div className="copas-placar">
          {ctx.playOrder.map((p) => <span key={p}>{nome(p)}: <b>{G.total[p]}</b>{G.etapa === 'fim' ? ` (+${G.ganho[p]})` : ''}</span>)}
        </div>
        <span>Limite {G.alvo} · Vaza {Math.min(G.vazas + (G.fechada ? 0 : 1), 13)}/13</span>
        {passando && <button className="copas-btn" disabled={sel.length !== 3} onClick={() => { moves.passar(sel); setSel([]); }}>Passar 3 cartas ({sel.length}/3)</button>}
        {G.etapa === 'fim' && minha && <button className="copas-btn" onClick={() => moves.continuar()}>Próxima mão</button>}
      </div>
    </div>
  );
}
