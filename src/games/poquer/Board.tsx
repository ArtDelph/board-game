import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { avaliar, potTotal, type PoquerState } from '../../../games/poquer/game';
import { faceDe } from '../baralho/Carta';
import { CartaMesa, Mini } from '../baralho/CartaMesa';
import { Assento, Eu, Mesa, nomeDe } from '../baralho/Mesa';
import './poquer.css';

const RUAS = ['Pré-flop', 'Flop', 'Turn', 'River'];

function Selo({ G, p }: { G: PoquerState; p: string }) {
  return (
    <>
      {G.dealer === p && <i className="pq-selo pq-selo--d" title="Botão (dealer)">D</i>}
      {G.sb === p && <i className="pq-selo" title="Small blind">SB</i>}
      {G.bb === p && <i className="pq-selo" title="Big blind">BB</i>}
    </>
  );
}

/** Pagar, passar, aumentar. O valor do controle é o total da aposta na rodada. */
function Apostas({ G, eu, pote, moves }: { G: PoquerState; eu: string; pote: number; moves: BoardProps<PoquerState>['moves'] }) {
  const [v, setV] = useState(0);
  const [digitando, setDigitando] = useState<string | null>(null);
  const falta = Math.max(0, G.atual - (G.ap[eu] ?? 0));
  const meu = G.fichas[eu] ?? 0;
  const minTotal = G.atual + G.minRaise;
  const maxTotal = (G.ap[eu] ?? 0) + meu;
  const limitar = (x: number) => Math.min(maxTotal, Math.max(Math.min(minTotal, maxTotal), Math.round(x)));
  const valor = limitar(v || minTotal);
  const podeSubir = maxTotal > G.atual && maxTotal >= minTotal;
  const passo = Math.max(1, G.blind / 2);
  return (
    <div className="pq-acoes">
      {podeSubir && (
        <div className="pq-sobe">
          <input type="range" aria-label="Valor total da sua aposta nesta rodada" min={minTotal} max={maxTotal} step={passo} value={valor} onChange={(e) => setV(limitar(Number(e.target.value)))} />
          <input type="number" inputMode="numeric" aria-label="Digitar o valor da aposta" min={minTotal} max={maxTotal} value={digitando ?? valor}
            onChange={(e) => { setDigitando(e.target.value); setV(limitar(Number(e.target.value))); }} onBlur={() => setDigitando(null)} />
          <button type="button" className="mb-btn mb-btn--papel" onClick={() => setV(limitar(G.atual + pote / 2))} title="Meio pote">½</button>
          <button type="button" className="mb-btn mb-btn--papel" onClick={() => setV(limitar(G.atual + pote))} title="Pote inteiro">Pote</button>
        </div>
      )}
      <div className="pq-botoes">
        <button type="button" className="mb-btn mb-btn--sair" onClick={() => moves.desistir()} title="Desistir da mão: perde o que já apostou">Desistir</button>
        {falta === 0
          ? <button type="button" className="mb-btn" onClick={() => moves.passar()} title="Passar a vez sem apostar">Passar</button>
          : <button type="button" className="mb-btn" onClick={() => moves.pagar()} title="Igualar a maior aposta">Pagar {Math.min(falta, meu)}</button>}
        {podeSubir && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.apostar(valor)} title="Apostar ou aumentar até este valor total">{G.atual === 0 ? 'Apostar' : 'Subir a'} {valor}</button>}
        <button type="button" className="mb-btn mb-btn--ouro" onClick={() => { if (window.confirm(`Apostar tudo (${maxTotal})?`)) moves.allin(); }} title={`Apostar todas as fichas: ${maxTotal}`}>All-in</button>
      </div>
    </div>
  );
}

export function PoquerBoard({ G, ctx, moves, playerID, matchData }: BoardProps<PoquerState>) {
  const nome = nomeDe(matchData);
  const eu = playerID ?? ctx.playOrder[0];
  const n = ctx.playOrder.length;
  const outros = Array.from({ length: n - 1 }, (_, i) => ctx.playOrder[(ctx.playOrder.indexOf(eu) + 1 + i) % n]);
  const fim = G.etapa === 'fim';
  const minha = !!playerID && ctx.currentPlayer === playerID && !fim;
  const pote = potTotal(G);
  const vivo = (p: string) => G.naMao.includes(p);
  const aberta = (p: string) => vivo(p) && !!G.maos[p]?.length && G.maos[p][0] !== 'x';
  const nomeMao = (p: string) => (aberta(p) && G.comunitarias.length >= 3 ? avaliar([...G.maos[p], ...G.comunitarias]).nome : '');
  const revelada = (p: string) => (G.revelar.includes(p) ? nomeMao(p) : '');
  const ganho = (p: string) => (fim ? G.resultado?.ganhos[p] ?? 0 : 0);
  const fichas = (p: string) => (G.fichas[p] === 0 ? (vivo(p) ? 'All-in' : 'Eliminado') : `${G.fichas[p]}`);

  const vencedores = fim && G.resultado ? Object.entries(G.resultado.ganhos).filter(([, x]) => x > 0) : [];
  const falta = Math.min(Math.max(0, G.atual - (G.ap[eu] ?? 0)), G.fichas[eu] ?? 0);
  const status = ctx.gameover ? `Fim de jogo: ${nome(ctx.gameover.winner)} ficou com todas as fichas`
    : fim ? (vencedores.length === 1 ? `${nome(vencedores[0][0])} ganha ${vencedores[0][1]}` : 'Pote dividido')
    : minha ? (falta ? `Sua vez: pague ${falta}${G.fichas[eu] > falta ? ', aumente' : ''} ou desista` : 'Sua vez: passe sem pagar ou aposte') : `Vez de ${nome(ctx.currentPlayer)}`;
  const minhaMao = vivo(eu) ? G.maos[eu] ?? [] : [];

  return (
    <Mesa classe="pq" titulo="Pôquer Texas Hold'em" status={status} minha={minha}
      info={<><span>{RUAS[G.rua]}</span><span>Mão {G.numMao}</span><span>Blinds {G.blind / 2}/{G.blind}</span></>}
      nAdv={outros.length}
      adv={outros.map((p) => (
        <Assento key={p} p={p} nome={nome(p)} vez={!fim && ctx.currentPlayer === p} fora={!vivo(p) || G.fold[p]} sub={<><Selo G={G} p={p} /> <b>{fichas(p)}</b></>}>
          {G.fold[p] ? <span>desistiu</span>
            : fim && aberta(p) ? <><span className="pq-abertas">{G.maos[p].map((c) => <Mini key={c} face={faceDe(c)} />)}</span><b>{revelada(p)}</b></>
            : vivo(p) && G.ap[p] > 0 && !fim ? <span className="pq-aposta">aposta {G.ap[p]}</span> : null}
          {ganho(p) > 0 && <b className="pq-ganho">+{ganho(p)}</b>}
        </Assento>
      ))}
      centro={(
        <div className="mb-papel pq-centro">
          <div className="pq-mesa">
            {Array.from({ length: 5 }, (_, i) => (G.comunitarias[i]
              ? <CartaMesa key={`${G.numMao}-${i}`} face={faceDe(G.comunitarias[i])} vira atraso={G.comunitarias.length === 3 ? i * 90 : 0} />
              : <span key={i} className="mb-vaga" />))}
          </div>
          <p className="pq-pote">Pote <b key={pote}>{pote}</b></p>
          {vencedores.length > 1 && <p className="pq-divide">{vencedores.map(([p, x]) => `${nome(p)} ganha ${x}`).join(' · ')}</p>}
        </div>
      )}
      mao={(
        <div className="pq-eu" data-fora={G.fold[eu] || undefined}>
          <div className="pq-minhas">{minhaMao.map((c, i) => <CartaMesa key={`${G.numMao}-${i}`} face={faceDe(c)} de=".pq-pote" atraso={i * 80} />)}</div>
          <div className="pq-dados">
            <Eu p={eu} nome={nome(eu)} vez={minha}><Selo G={G} p={eu} /></Eu>
            <span>Fichas <b>{fichas(eu)}</b>{G.ap[eu] > 0 && !fim ? <> · aposta <b>{G.ap[eu]}</b></> : null}</span>
            <span>{G.fold[eu] ? 'Você desistiu desta mão' : nomeMao(eu) && <>Você tem: <b>{nomeMao(eu)}</b></>}{ganho(eu) > 0 && <b className="pq-ganho"> +{ganho(eu)}</b>}</span>
          </div>
        </div>
      )}
      base={(
        <>
          {minha ? <Apostas key={`${G.numMao}-${G.rua}-${G.atual}`} G={G} eu={eu} pote={pote} moves={moves} />
            : fim && !ctx.gameover && playerID === ctx.currentPlayer ? <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.continuar()} title="Distribui a próxima mão">Próxima mão</button>
            : <span className="mb-lance" aria-live="polite">{G.acoes.slice(-2).map((a) => `${nome(a.p)} ${a.t}`).join(' · ')}</span>}
        </>
      )} />
  );
}
