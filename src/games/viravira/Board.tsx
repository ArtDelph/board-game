import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import { areas, chave, donoDe, objetivo, podeBaixar, podeSomar, type ViraState } from '../../../games/viravira/game';
import { Face, Verso } from '../duasfaces/Carta';
import { useSomDuasFaces } from '../duasfaces/useSomDuasFaces';
import { Chega, Giro, Pulo, Voa, mola, useMontou } from '../duasfaces/Anim';

export function ViraViraBoard({ G, ctx, moves, playerID, matchData }: BoardProps<ViraState>) {
  const eu = playerID ?? undefined;
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const frase = (t: string) => t.replace(/\{(\d+)\}/g, (_, id) => nome(id));
  const dois = ctx.numPlayers === 2;
  useSomDuasFaces(G, eu, !!ctx.gameover);
  const montou = useMontou();
  // Quem fez a ultima jogada = quem tinha a vez no estado anterior (so para saber de onde a carta sai).
  const [hist, setHist] = useState({ seq: G.seq, vez: G.vez, autor: G.vez });
  if (hist.seq !== G.seq) setHist({ seq: G.seq, vez: G.vez, autor: hist.vez });
  const mao = eu ? G.mao[eu] ?? [] : [];
  const minhaVez = !!eu && G.vez === eu && G.etapa === 'jogar' && !ctx.gameover;
  const minhaArea = eu ? chave(eu, G.area) : '';

  const [sel, setSel] = useState<number[]>([]);
  useEffect(() => setSel([]), [G.seq]);
  const alternar = (i: number) => setSel(sel.includes(i) ? sel.filter((x) => x !== i) : mao[sel[0]]?.[0] === mao[i][0] ? [...sel, i] : [i]);
  const valor = sel.length ? mao[sel[0]]?.[0] : undefined;
  // Indices originais sao mantidos; so a exibicao e ordenada.
  const ordem = mao.map((_, i) => i).sort((a, b) => mao[a][0] - mao[b][0] || mao[a][1] - mao[b][1]);

  // Identidade estavel de cada carta (ha repetidas): vale mesmo depois de virar.
  const vistas: Record<string, number> = {};
  const ids = mao.map(([a, b, m]) => {
    const par = `${G.rodada}-${Math.min(a, b)}-${Math.max(a, b)}-${m}`;
    vistas[par] = (vistas[par] ?? 0) + 1;
    return `${par}-${vistas[par]}`;
  });

  const status = ctx.gameover ? `${nome(G.vencedor!)} venceu!`
    : G.etapa === 'fim' ? `Fim da rodada ${G.rodada}`
    : minhaVez ? `Sua vez${dois ? ` (área ${G.area + 1})` : ''}: ${sel.length ? 'baixe ou some a um conjunto' : 'toque numa carta, pegue um conjunto ou vire a mão'}`
    : `Vez de ${nome(G.vez)}${dois ? ` (área ${G.area + 1})` : ''}…`;

  const area = (k: string) => {
    const c = G.mesa[k] ?? [];
    const alheio = donoDe(k) !== eu;
    return (
      <div key={k} className="df-area" data-ativa={(G.etapa === 'jogar' && k === chave(G.vez, G.area)) || undefined}>
        {dois && <small>Área {k.includes(':') ? 2 : 1}</small>}
        <div className="df-fila">
          <AnimatePresence mode="popLayout" initial={false}>
            {c.map((x, i) => (
              <motion.span key={`${G.rodada}-${x[0]}-${x[1]}-${i}`} layout="position" className="df-mini" exit={{ opacity: 0, y: donoDe(k) === eu ? 20 : -20, scale: 0.85, transition: { duration: 0.18 } }} transition={mola}>
                <Voa i={i} parado={!montou.current} className="df-voa" de={hist.autor === eu ? '.df-mao' : `.df-adv [data-assento="${hist.autor}"]`}><Face a={x[0]} b={x[1]} estrela={x[2] === 1} /></Voa>
              </motion.span>
            ))}
          </AnimatePresence>
          {!c.length && <small className="df-dica">vazia</small>}
        </div>
        {minhaVez && alheio && c.length > 0 && (
          <div className="df-acoes">
            <button type="button" className="df-btn" title="Ponha 1 carta igual neste conjunto" disabled={sel.length !== 1 || !podeSomar(G.mesa, k, valor!)} onClick={() => moves.somar(sel[0], k)}>Somar</button>
            <button type="button" className="df-btn df-btn--sec" title="Leve o conjunto para a mão (as cartas viram)" onClick={() => moves.pegar(k)}>Pegar</button>
          </div>
        )}
      </div>
    );
  };

  const assento = (p: string) => (
    <article key={p} data-assento={p} className="df-assento" data-vez={(G.etapa === 'jogar' && G.vez === p) || undefined}>
      <header><strong>{p === eu ? 'Você' : nome(p)}</strong><Pulo v={G.fichas[p]} title={`${G.fichas[p]} de ${objetivo(ctx.numPlayers)}`}>● {G.fichas[p]}/{objetivo(ctx.numPlayers)}</Pulo></header>
      <small>{G.saiu === p ? 'Saiu da rodada' : `${G.mao[p].length} cartas`}</small>
      {p !== eu && <div className="df-leque">{G.mao[p].map((_, i) => <span key={i} className="df-baralho" style={{ width: 9 }}><Verso /></span>)}</div>}
      <div className="df-areas">{areas(ctx).filter((k) => donoDe(k) === p).map(area)}</div>
    </article>
  );

  const base = eu ? ctx.playOrder.indexOf(eu) : 0;
  const outros = [...ctx.playOrder.slice(base), ...ctx.playOrder.slice(0, base)].filter((p) => p !== eu);

  return (
    <MotionConfig reducedMotion="user">
      <div className="df-mesa">
        <header className="df-topo">
          <h2>Uno Flip</h2>
          <p className="df-status" role="status" aria-live="polite" data-minha={minhaVez || undefined}>{status}</p>
        </header>
        <section className="df-adv" aria-label="Adversários">{outros.map(assento)}</section>
        <section className="df-centro" aria-label="Histórico">
          <div className="df-cartao">
            <small>Rodada {G.rodada}</small>
            <ul className="df-log">{G.log.slice(-4).map((l) => <li key={l.n}>{frase(l.t)}</li>)}</ul>
            {G.etapa === 'fim' && (
              <ul className="df-placar">{Object.entries(G.ganhos).map(([p, n]) => <li key={p}><span>{nome(p)}</span><b>+{n}</b></li>)}</ul>
            )}
            {G.etapa === 'fim' && !ctx.gameover && (eu === G.vez
              ? <button type="button" className="df-btn" onClick={() => moves.continuar()}>Próxima rodada</button>
              : <p className="df-dica">Aguardando {nome(G.vez)} começar a próxima rodada…</p>)}
          </div>
        </section>
        {eu && (
          <section className="df-eu" aria-label="Você">
            {assento(eu)}
            <div className="df-mao">
              {ordem.map((i, pos) => (
                <Chega key={ids[i]} i={pos} className="df-slot"><button type="button" className="df-sel df-carta" aria-pressed={sel.includes(i)} disabled={!minhaVez} onClick={() => alternar(i)} aria-label={`${mao[i][0]} (outro lado ${mao[i][1]})`}><Giro v={mao[i][0]}><Face a={mao[i][0]} b={mao[i][1]} estrela={mao[i][2] === 1} /></Giro></button></Chega>
              ))}
            </div>
            {minhaVez && (
              <div className="df-acoes">
                <button type="button" className="df-btn" title="Baixe cartas do mesmo número na sua área" disabled={!sel.length || !podeBaixar(G.mesa, minhaArea, valor!, sel.length)} onClick={() => moves.baixar(sel)}>Baixar{sel.length ? ` ${sel.length}× ${valor}` : ''}</button>
                <button type="button" className="df-btn df-btn--sec" title="Troca o número de todas as suas cartas; gasta a vez" onClick={() => moves.virarMao()}>Virar a mão</button>
              </div>
            )}
          </section>
        )}
        {ctx.gameover && (
          <div className="df-final" role="alertdialog" aria-label="Fim de jogo">
            <div className="df-cartao">
              <h2>{nome(G.vencedor!)} venceu!</h2>
              <ul className="df-placar">{ctx.playOrder.map((p) => <li key={p}><span>{nome(p)}</span><b>● {G.fichas[p]}</b></li>)}</ul>
              <a className="df-btn" href={location.pathname}>Voltar ao início</a>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
