import type { BoardProps } from 'boardgame.io/react';
import { EXPLICA_CRIPTA } from '../../listas/cripta';
import { motion } from 'motion/react';
import { RODADAS, jogaveis, venenosDe, type CriptaState } from '../../../games/cripta/game';
import { VENENOS, type Naipe } from '../../../games/cripta/content';
import { Carta, CartaBau, IconeNaipe, IconeVeneno, NOME_NAIPE, NOME_VENENO } from '../../../assets/cripta';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import './cripta.css';

const SITUACAO = { dentro: 'Na cripta', saiu: 'Saiu a salvo', choque: 'Em choque' } as const;

function Assento({ G, p, nome, eu, vez }: { G: CriptaState; p: string; nome: string; eu?: boolean; vez: boolean }) {
  const veneno = venenosDe(G, p);
  return <div className="cr-assento" data-assento={p} data-vez={vez || undefined} data-status={G.status[p]}>
    <strong>{nome}{eu ? ' (você)' : ''}</strong>
    <span>{SITUACAO[G.status[p]]} · {G.maos[p].length} cartas</span>
    <span>No saco: {G.solto[p]} · Guardado: {G.cofre[p] < 0 ? '?' : G.cofre[p]}</span>
    <span className="cr-venenos">
      {VENENOS.filter((v) => veneno[v] > 0).map((v) => <span key={v} title={NOME_VENENO[v]}><IconeVeneno veneno={v} />{veneno[v]}</span>)}
      {G.pocoes[p] > 0 && <span title="Antídotos guardados">🧪{G.pocoes[p]}</span>}
    </span>
  </div>;
}

export function CriptaBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<CriptaState>) {
  const nome = nomeDe(matchData);
  const cheia = !matchData?.some((m) => !m.name);
  const minha = eu === ctx.currentPlayer && !ctx.gameover && cheia;
  const posso = minha && eu != null && G.etapa === 'jogando' ? jogaveis(G, eu) : [];
  const venci = minha && G.etapa === 'bau' && eu === G.vencedorVaza;
  const fora = eu != null && G.status[eu] !== 'dentro';
  useSomAoMudar(`${G.rodada}-${G.vaza.length}-${G.abertas}-${G.etapa}`, ctx.gameover ? 'skVitoria' : 'virar');
  const status = ctx.gameover ? `${ctx.gameover.vencedores.map(nome).join(' e ')} venceu!`
    : G.etapa === 'fimRodada' ? `Fim da rodada ${G.rodada}`
    : G.etapa === 'bau' ? (venci ? 'Você levou a vaza: abra o baú' : `${nome(ctx.currentPlayer)} está no baú`)
    : minha ? (fora ? 'Jogue uma carta virada' : 'Sua vez') : `Vez de ${nome(ctx.currentPlayer)}`;
  const trunfo = G.trunfo.split('_')[0] as Naipe;
  const outros = ctx.playOrder.filter((p) => p !== eu);
  return <Mesa titulo="Shock: Knights & Poisons" status={status} extra={`Rodada ${G.rodada} de ${RODADAS} · Trunfo: ${NOME_NAIPE[trunfo]}`}>
    <div className="cr-mesa">
      <section className="cr-rivais" aria-label="Outros jogadores">{outros.map((p) => <Assento key={p} G={G} p={p} nome={nome(p)} vez={p === ctx.currentPlayer} />)}</section>
      <section className="cr-centro">
        <div className="cr-pilha"><h3>Trunfo <IconeNaipe naipe={trunfo} /></h3><Carta carta={G.trunfo} /></div>
        <div className="cr-pilha cr-vaza"><h3>{G.fechada && G.vencedorVaza ? `${nome(G.vencedorVaza)} levou` : 'Vaza'}</h3>
          <div className="cr-fila">{G.vaza.length === 0 && <p>Nenhuma carta ainda.</p>}{G.vaza.map((j) => <motion.figure key={j.p} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><Carta carta={j.oculta ? null : j.c} /><figcaption>{nome(j.p)}{j.gemas > 0 && ` · 💎${j.gemas}`}</figcaption></motion.figure>)}</div>
        </div>
        <div className="cr-pilha"><h3>Baú ({G.bau.length})</h3><CartaBau carta={G.aberta} /></div>
      </section>
      {eu != null && G.maos[eu] && <section className="cr-eu"><Assento G={G} p={eu} nome={nome(eu)} eu vez={minha} />
        <div className="cr-mao" aria-label="Sua mão">{G.maos[eu].slice().sort((a, b) => a.split('_')[0].localeCompare(b.split('_')[0]) || Number(a.split('_')[1]) - Number(b.split('_')[1])).map((c) => <button type="button" key={c} className="cr-botao-carta" disabled={!posso.includes(c)} onClick={() => moves.jogar(c)}><Carta carta={c} /></button>)}</div>
        <details>
          <summary>Cartas com efeito</summary>
          {EXPLICA_CRIPTA.map(([n, t]) => <p key={n}><strong>{n}:</strong> {t}</p>)}
        </details>
      </section>}
      <section className="cr-acoes">
        {minha && G.etapa === 'jogando' && !fora && <button type="button" onClick={() => moves.sair()} title="Guarda as gemas do saco; depois você joga cartas viradas até a rodada acabar">🚪 Sair da cripta</button>}
        {venci && <button type="button" onClick={() => moves.abrir()}>🧰 Abrir baú ({G.abertas}/3)</button>}
        {venci && G.abertas > 0 && <button type="button" onClick={() => moves.parar()}>✋ Parar</button>}
        {minha && G.etapa === 'fimRodada' && <button type="button" onClick={() => moves.continuar()}>▶ Próxima rodada</button>}
      </section>
    </div>
  </Mesa>;
}
