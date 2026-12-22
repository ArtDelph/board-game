import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { avaliar, potTotal, type PoquerState } from '../../../games/poquer/game';
import { Carta, type Naipe, type Valor } from '../baralho/Carta';
import './poquer.css';

const cartaDe = (c: string) => { const [n, v] = c.split('_'); return { naipe: n as Naipe, valor: v as Valor }; };
const RUAS = ['Pré-flop', 'Flop', 'Turn', 'River'];

export function PoquerBoard({ G, ctx, moves, playerID, matchData }: BoardProps<PoquerState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? ctx.playOrder[0];
  const n = ctx.playOrder.length;
  const outros = Array.from({ length: n - 1 }, (_, i) => ctx.playOrder[(ctx.playOrder.indexOf(eu) + 1 + i) % n]);
  const minha = ctx.currentPlayer === playerID && G.etapa === 'apostas';
  const fim = G.etapa === 'fim';
  const pote = potTotal(G);
  const falta = Math.max(0, G.atual - (G.ap[eu] ?? 0));
  const meu = G.fichas[eu] ?? 0;
  const minTotal = G.atual + G.minRaise;
  const maxTotal = (G.ap[eu] ?? 0) + meu;
  const podeSubir = maxTotal > G.atual;
  const [v, setV] = useState(0);
  const valor = Math.min(maxTotal, Math.max(Math.min(minTotal, maxTotal), v || minTotal));
  const sel = (x: number) => setV(Math.min(maxTotal, Math.max(Math.min(minTotal, maxTotal), Math.round(x))));

  const nomeMao = (p: string) => (G.revelar.includes(p) && G.maos[p]?.[0] !== 'x' ? avaliar([...G.maos[p], ...G.comunitarias]).nome : '');
  const Selo = ({ p }: { p: string }) => (
    <>
      {G.dealer === p && <i className="pq-selo d" title="Botão (dealer)">D</i>}
      {G.sb === p && <i className="pq-selo" title="Small blind">SB</i>}
      {G.bb === p && <i className="pq-selo" title="Big blind">BB</i>}
    </>
  );
  const Jogador = ({ p, grande }: { p: string; grande?: boolean }) => {
    const vivo = G.naMao.includes(p);
    const maos = G.maos[p] ?? [];
    const ganho = G.resultado?.ganhos[p];
    return (
      <div data-assento={p} className={`pq-jog ${grande ? 'eu' : ''} ${G.fold[p] ? 'fold' : ''} ${!vivo && !fim ? 'fora' : ''}`}>
        <span className={`pq-nome ${!fim && ctx.currentPlayer === p ? 'vez' : ''}`}>{nome(p)} <Selo p={p} /></span>
        <div className="pq-cartas">{vivo ? maos.map((c, i) => (c === 'x' ? <Carta key={i} verso /> : <Carta key={i} {...cartaDe(c)} />)) : null}</div>
        <span className="pq-fichas">{G.fichas[p] === 0 ? (vivo ? 'All-in' : 'Eliminado') : `${G.fichas[p]} fichas`}{vivo && G.ap[p] > 0 && !fim ? ` · aposta ${G.ap[p]}` : ''}</span>
        {G.fold[p] && <small>desistiu</small>}
        {fim && nomeMao(p) && <small className="pq-mao">{nomeMao(p)}</small>}
        {fim && ganho ? <b className="pq-ganho">+{ganho}</b> : null}
      </div>
    );
  };

  const status = fim ? 'Fim da mão' : minha ? 'Sua vez' : `Vez de ${nome(ctx.currentPlayer)}`;
  const vencedores = fim && G.resultado ? Object.entries(G.resultado.ganhos).filter(([, x]) => x > 0) : [];
  const ult = G.acoes.slice(-4);

  return (
    <div className="pq">
      <div className="pq-topo">
        <b>{status}</b>
        <span>{RUAS[G.rua]} · Mão {G.numMao} · Blinds {G.blind / 2}/{G.blind}</span>
      </div>
      <div className="pq-area">
        {outros.map((p) => <Jogador key={p} p={p} />)}
      </div>
      <div className="pq-centro">
        <div className="pq-mesa">
          {Array.from({ length: 5 }, (_, i) => G.comunitarias[i]
            ? <Carta key={i} {...cartaDe(G.comunitarias[i])} />
            : <span key={i} className="pq-vazio" />)}
        </div>
        <b className="pq-pote">Pote: {pote}</b>
      </div>
      <Jogador p={eu} grande />
      <div className="pq-base">
        {ult.length > 0 && <div className="pq-log">{ult.map((a, i) => <span key={i}>{nome(a.p)} {a.t}</span>)}</div>}
        {fim && (
          <div className="pq-res">
            {vencedores.map(([p, x]) => <span key={p}>{nome(p)} ganha {x}{G.resultado?.showdown && nomeMao(p) ? ` (${nomeMao(p)})` : ''}</span>)}
            {playerID === ctx.currentPlayer && !ctx.gameover && <button className="pq-btn" onClick={() => moves.continuar()} title="Distribui a próxima mão">Próxima mão</button>}
          </div>
        )}
        {ctx.gameover && <b>Fim de jogo: {nome(ctx.gameover.winner)} ficou com todas as fichas.</b>}
        {minha && (
          <div className="pq-acoes">
            <button className="pq-btn ruim" onClick={() => moves.desistir()} title="Desistir da mão: perde o que já apostou">✕ Desistir</button>
            {falta === 0
              ? <button className="pq-btn" onClick={() => moves.passar()} title="Passar a vez sem apostar">✓ Passar</button>
              : <button className="pq-btn" onClick={() => moves.pagar()} title="Igualar a maior aposta">✓ Pagar {Math.min(falta, meu)}</button>}
            {podeSubir && maxTotal >= minTotal && (
              <span className="pq-sobe">
                <input type="range" min={minTotal} max={maxTotal} step={Math.max(1, G.blind / 2)} value={valor} onChange={(e) => sel(Number(e.target.value))} title="Valor total da sua aposta nesta rodada" />
                <input type="number" min={minTotal} max={maxTotal} value={valor} onChange={(e) => sel(Number(e.target.value))} />
                <button className="pq-btn" onClick={() => moves.apostar(valor)} title="Apostar ou aumentar até este valor total">＋ {G.atual === 0 ? 'Apostar' : 'Aumentar'}</button>
                <button className="pq-mini" onClick={() => sel(G.atual + pote / 2)} title="Meio pote">½</button>
                <button className="pq-mini" onClick={() => sel(G.atual + pote)} title="Pote inteiro">Pote</button>
              </span>
            )}
            <button className="pq-btn ouro" onClick={() => moves.allin()} title="Apostar todas as fichas">♦ All-in {maxTotal}</button>
          </div>
        )}
      </div>
    </div>
  );
}
