import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import type { VitrineState } from '../../../games/vitrine/game';
import { podeContratarEMostrar, vence, virarMao, type Carta } from '../../../games/vitrine/regras';
import { Face, Verso } from '../duasfaces/Carta';
import { useSomDuasFaces } from '../duasfaces/useSomDuasFaces';
import { Chega, Giro, Pulo, Voa, mola, useMontou } from '../duasfaces/Anim';

export function VitrineBoard({ G, ctx, moves, playerID, matchData }: BoardProps<VitrineState>) {
  const eu = playerID ?? undefined;
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const frase = (t: string) => t.replace(/\{(\d+)\}/g, (_, id) => nome(id));
  const dois = ctx.numPlayers === 2;
  useSomDuasFaces(G, eu, !!ctx.gameover);
  const montou = useMontou();
  const mao = eu ? G.mao[eu] ?? [] : [];
  const minhaVez = !!eu && G.vez === eu && (G.etapa === 'jogar' || G.etapa === 'mostrar') && !ctx.gameover;
  const escolhendo = G.etapa === 'virar' && !!eu && !G.pronto[eu];

  const [sel, setSel] = useState<[number, number] | null>(null);
  const [pega, setPega] = useState<{ lado: 'esq' | 'dir'; virar: boolean; dobro: boolean } | null>(null);
  useEffect(() => { setSel(null); setPega(null); }, [G.seq]);

  const escolher = (i: number) => {
    if (!sel) return setSel([i, i]);
    const [a, b] = sel;
    if (i === a - 1) setSel([i, b]);
    else if (i === b + 1) setSel([a, i]);
    else if (i === a && a < b) setSel([a + 1, b]);
    else if (i === b && a < b) setSel([a, b - 1]);
    else setSel(a === i && b === i ? null : [i, i]);
  };
  const selecionadas = sel ? mao.slice(sel[0], sel[1] + 1) : [];
  const podeContratar = minhaVez && G.etapa === 'jogar' && G.mesa.length > 0 && G.dono !== eu && (!dois || G.passes[eu!] > 0);
  const podeDobro = podeContratar && !dois && G.dupla[eu!] && podeContratarEMostrar(mao, G.mesa);
  const contratar = (pos: number) => { moves.contratar(pega!.lado, pega!.virar, pos, pega!.dobro); setPega(null); };

  const status = ctx.gameover ? `${G.vencedores!.map(nome).join(' e ')} venceu!`
    : G.etapa === 'virar' ? (escolhendo ? 'Escolha o lado da sua mão' : 'Aguardando os outros escolherem…')
    : G.etapa === 'fim' ? `Fim da rodada ${G.rodada}`
    : pega ? 'Escolha onde encaixar a carta'
    : minhaVez ? (G.etapa === 'mostrar' ? 'Agora mostre cartas que superem a vitrine' : !sel ? 'Sua vez: toque nas cartas para mostrar, ou contrate' : vence(selecionadas, G.mesa) ? 'Essas cartas superam a vitrine: pode mostrar' : 'Essas cartas não superam a vitrine')
    : `Vez de ${nome(G.vez)}…`;

  const assento = (p: string) => (
    <article key={p} data-assento={p} className="df-assento" data-vez={(G.etapa !== 'virar' && G.etapa !== 'fim' && G.vez === p) || undefined}>
      <header><strong>{p === eu ? 'Você' : nome(p)}</strong><Pulo v={G.pontos[p]} title="Pontos acumulados">★ {G.pontos[p]}</Pulo></header>
      <small>
        {G.mao[p].length} na mão · {G.capturas[p] + G.fichas[p]} na rodada
        {dois ? ` · ${G.passes[p]} contratações` : G.dupla[p] ? ' · contrata+mostra livre' : ''}
      </small>
      {p !== eu && <div className="df-leque">{G.mao[p].map((_, i) => <span key={i} className="df-baralho" style={{ width: 9 }}><Verso /></span>)}</div>}
    </article>
  );

  const base = eu ? ctx.playOrder.indexOf(eu) : 0;
  const outros = [...ctx.playOrder.slice(base), ...ctx.playOrder.slice(0, base)].filter((p) => p !== eu);
  // A carta sai da mao (ou do assento) de quem mostrou; contratada, sobe e some.
  const fila = (cartas: Carta[]) => cartas.map((c, i) => (
    <motion.span key={`${G.rodada}-${c[0]}-${c[1]}`} layout="position" className="df-carta" exit={{ opacity: 0, y: -24, scale: 0.85, transition: { duration: 0.18 } }} transition={mola}>
      <Voa i={i} parado={!montou.current} className="df-voa" de={G.dono === eu ? '.df-mao' : `.df-adv [data-assento="${G.dono}"]`}><Face a={c[0]} b={c[1]} /></Voa>
    </motion.span>
  ));

  return (
    <MotionConfig reducedMotion="user">
      <div className="df-mesa">
        <header className="df-topo">
          <h2>Scout</h2>
          <p className="df-status" role="status" aria-live="polite" data-minha={minhaVez || escolhendo || undefined}>{status}</p>
        </header>
        <section className="df-adv" aria-label="Adversários">{outros.map(assento)}</section>
        <section className="df-centro" aria-label="Mesa">
          <div className="df-cartao">
            <small>Rodada {G.rodada} de {ctx.numPlayers}{G.dono ? ` · vitrine de ${G.dono === eu ? 'você' : nome(G.dono)}` : ''}</small>
            <div className="df-fila df-vitrine">
              <AnimatePresence mode="popLayout" initial={false}>{fila(G.mesa)}</AnimatePresence>
              {!G.mesa.length && <p className="df-dica">Vitrine vazia</p>}
            </div>
            <ul className="df-log" aria-label="Histórico">{G.log.slice(-3).map((l) => <li key={l.n}>{frase(l.t)}</li>)}</ul>
            {G.etapa === 'fim' && G.ultimaRodada && (
              <ul className="df-placar">{ctx.playOrder.map((p) => <li key={p}><span>{nome(p)}</span><b>{G.ultimaRodada![p] > 0 ? '+' : ''}{G.ultimaRodada![p]}</b></li>)}</ul>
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
              {mao.map((c, i) => (
                <Chega key={`${G.rodada}-${Math.min(...c)}-${Math.max(...c)}`} i={i} className="df-slot">
                  {pega && <button type="button" className="df-vaga" aria-label={`Encaixar na posição ${i + 1}`} onClick={() => contratar(i)}>+</button>}
                  <button type="button" className="df-sel df-carta" aria-pressed={!!sel && i >= sel[0] && i <= sel[1]} disabled={!minhaVez || !!pega} onClick={() => escolher(i)} aria-label={`${c[0]} (outro lado ${c[1]})`}><Giro v={c[0]}><Face a={c[0]} b={c[1]} /></Giro></button>
                </Chega>
              ))}
              {pega && <button type="button" className="df-vaga" aria-label="Encaixar no fim" onClick={() => contratar(mao.length)}>+</button>}
            </div>
            {escolhendo && (
              <>
                <p className="df-dica">Virada, a mão fica assim:</p>
                <div className="df-fila">{virarMao(mao).map((c, i) => <span key={i} className="df-mini"><Face a={c[0]} b={c[1]} /></span>)}</div>
                <div className="df-acoes">
                  <button type="button" className="df-btn" onClick={() => moves.virar(false)}>Manter assim</button>
                  <button type="button" className="df-btn df-btn--sec" onClick={() => moves.virar(true)}>Virar a mão</button>
                </div>
              </>
            )}
            {minhaVez && !pega && (
              <div className="df-acoes">
                <button type="button" className="df-btn" title="Baixe cartas vizinhas (grupo ou sequência) que superem a vitrine" disabled={!sel || !vence(selecionadas, G.mesa)} onClick={() => moves.mostrar(sel![0], sel![1])}>Mostrar</button>
                {(['esq', 'dir'] as const).map((lado) => (
                  <button key={lado} type="button" className="df-btn df-btn--sec" title="Pegue uma ponta da vitrine e encaixe na sua mão" disabled={!podeContratar} onClick={() => { setSel(null); setPega({ lado, virar: false, dobro: false }); }}>{lado === 'esq' ? '◀ Contratar esquerda' : 'Contratar direita ▶'}</button>
                ))}
              </div>
            )}
            {pega && (
              <div className="df-acoes">
                <span className="df-carta">{(() => { const c = G.mesa[pega.lado === 'esq' ? 0 : G.mesa.length - 1]; return <Face a={c[pega.virar ? 1 : 0]} b={c[pega.virar ? 0 : 1]} />; })()}</span>
                <button type="button" className="df-btn df-btn--sec" onClick={() => setPega({ ...pega, virar: !pega.virar })}>Virar carta</button>
                {!dois && <button type="button" className="df-btn df-btn--sec" aria-pressed={pega.dobro} title="Uma vez por rodada: contrata e já mostra" disabled={!podeDobro} onClick={() => setPega({ ...pega, dobro: !pega.dobro })}>{pega.dobro ? '☑' : '☐'} e mostrar em seguida</button>}
                <button type="button" className="df-btn df-btn--sec" onClick={() => setPega(null)}>Cancelar</button>
              </div>
            )}
          </section>
        )}
        {ctx.gameover && (
          <div className="df-final" role="alertdialog" aria-label="Fim de jogo">
            <div className="df-cartao">
              <h2>{G.vencedores!.map(nome).join(' e ')} venceu!</h2>
              <ul className="df-placar">{ctx.playOrder.map((p) => <li key={p}><span>{nome(p)}</span><b>★ {G.pontos[p]}</b></li>)}</ul>
              <a className="df-btn" href={location.pathname}>Voltar ao início</a>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
