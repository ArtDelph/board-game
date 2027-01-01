import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { BARALHO, NOMES, REGRAS, TIPOS, pontuar } from '../../../games/quitutes/cartas';
import { RODADAS, sentido, vizinhos, type QuitutesState } from '../../../games/quitutes/game';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { Carta } from './Carta';
import '../festa/novos.css';
import './quitutes.css';

export function QuitutesBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<QuitutesState>) {
  const nome = nomeDe(matchData);
  const ordem = ctx.playOrder;
  const fim = !!ctx.gameover;
  const faltam = !!matchData?.some((m) => !m.name);
  const [visto, setVisto] = useState(0);
  const mao = eu != null ? [...G.maos[eu]].sort((a, b) => a - b) : [];
  const minha = eu != null ? G.escolhas[eu] : undefined;
  const naMesa = G.mesas[ordem[0]].length;
  useSomAoMudar(`${G.rodada}-${naMesa}-${fim}`, fim ? 'skVitoria' : 'virar');

  const r = G.resumo;
  const lendo = !!r && r.rodada !== visto && !fim;
  const prontos = Object.keys(G.escolhas).length;
  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : faltam ? 'Esperando todos entrarem'
      : eu == null || minha !== undefined ? `Esperando escolhas (${prontos}/${ordem.length})` : 'Escolha uma carta';
  const prox = eu != null ? ordem[(ordem.indexOf(eu) + sentido(G.rodada) + ordem.length) % ordem.length] : null;

  /** Uma linha por pessoa: nome, pontos e as cartas. */
  const linhas = (mesas: Record<string, number[]>, ganho?: Record<string, number>) => (
    <ul className="qu-mesas" aria-label={ganho ? 'Mesas da rodada' : 'Mesas'}>
      {ordem.map((p) => (
        <li key={p}>
          <strong>{p === eu ? 'Sua mesa' : nome(p)} <b>{ganho ? `+${ganho[p]}` : `${pontuar(mesas[p], vizinhos(mesas, ordem, p)).total} na rodada`}</b></strong>
          <div className="qu-fila qu-mini">
            {mesas[p].map((id) => <motion.div key={id} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}><Carta id={id} /></motion.div>)}
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <Mesa titulo="Sushi Go!" status={status} extra={`Rodada ${G.rodada} de ${RODADAS}`}>
      <Assentos ids={ordem} nome={nome} eu={eu} pontos={G.pontos} marca={(p) => (!fim && G.escolhas[p] !== undefined ? 'pronto' : null)} />
      {fim && <><Placar pontos={G.pontos} nome={nome} />{r && linhas(r.mesas, r.ganho)}</>}
      {r && lendo && (
        <section className="fs-cartao qu-resumo" aria-label="Resultado da rodada">
          <h3>Rodada {r.rodada}</h3>
          {linhas(r.mesas, r.ganho)}
          <button type="button" className="ft-btn" onClick={() => setVisto(r.rodada)}>Ir para a rodada {G.rodada}</button>
        </section>
      )}
      {!fim && !lendo && (
        <>
          {linhas(G.mesas)}
          {eu != null && (
            <section className="qu-mao" aria-label="Minha mão">
              <div className="qu-fila">
                {mao.map((id) => <Carta key={id} id={id} marcada={minha === id} onClick={() => !faltam && moves.escolher(id)} />)}
              </div>
              <p className="fs-mudo" role="status">
                {minha !== undefined ? `${NOMES[BARALHO[minha]]} guardada. Dá para trocar até todos escolherem.` : `Depois, sua mão vai para ${nome(prox!)}.`}
              </p>
              <details className="fs-cartao">
                <summary>O que cada quitute vale</summary>
                {TIPOS.map((t) => <p key={t}><strong>{NOMES[t]}:</strong> {REGRAS[t]}</p>)}
              </details>
            </section>
          )}
          <details className="qu-regras">
            <summary>Quanto vale cada quitute</summary>
            <ul>{TIPOS.map((t) => <li key={t}><strong>{NOMES[t]}:</strong> {REGRAS[t]}</li>)}</ul>
          </details>
        </>
      )}
    </Mesa>
  );
}
