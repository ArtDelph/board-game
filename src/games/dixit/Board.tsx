import { useEffect, useRef, useState } from 'react';
import { playSom, precarregarSons } from '../coup/som';
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import { META_PONTOS, type DixitState } from '../../../games/dixit/game';
import { Ampliar } from '../../Ampliar';
import { API } from '../../grupoApi';
import { TOTAL_CARTAS } from '../../../games/dixit/game';
import './dixit.css';

const urls = import.meta.glob('../../../assets/dixit/[0-9]*.jpeg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const arte = (n: number) => urls[`../../../assets/dixit/${String(n).padStart(2, '0')}.jpeg`];
const verso = Object.values(import.meta.glob('../../../assets/dixit/verso.jpeg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)[0];

const mola = { type: 'spring', bounce: 0, duration: 0.4 } as const;
const molaViva = { type: 'spring', bounce: 0, duration: 0.4 } as const;

/** Conta de onde o numero esta ate o novo valor (reage a G, nunca o altera). */
function Contador({ valor }: { valor: number }) {
  const reduzido = useReducedMotion();
  const mv = useMotionValue(valor);
  const txt = useTransform(mv, (v) => Math.round(v));
  useEffect(() => {
    if (reduzido) { mv.set(valor); return; }
    const a = animate(mv, valor, { duration: 0.9, ease: [0.22, 1, 0.36, 1] });
    return () => a.stop();
  }, [valor, reduzido, mv]);
  return <motion.span>{txt}</motion.span>;
}

export function DixitBoard({ G, ctx, moves, playerID, matchData }: BoardProps<DixitState>) {
  const img = (n: number) => (n > TOTAL_CARTAS ? `${API}/foto/${G.fotos?.[n - TOTAL_CARTAS - 1]}` : arte(n));
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const [sel, setSel] = useState<number | null>(null);
  const [sel2, setSel2] = useState<number | null>(null);
  const tres = ctx.numPlayers === 3;
  const [pista, setPista] = useState('');
  const [voto, setVoto] = useState<number | null>(null); // carta marcada, ainda sem confirmar
  useEffect(() => { setSel(null); setSel2(null); setVoto(null); }, [G.etapa, G.rodada]);
  useEffect(() => { precarregarSons(); }, []);
  const eu = playerID;
  const narrador = G.narrador;
  const souNarr = eu === narrador;
  const minhaMao = eu ? G.maos[eu] ?? [] : [];
  const jaJoguei = !!eu && G.jogadas[eu] != null;
  const meuVoto = eu ? G.votos[eu] : undefined;
  const vencedores = (ctx.gameover as { vencedores?: string[] } | undefined)?.vencedores;

  // Sons reagem às mudanças de etapa (nunca alteram G).
  const etapaAnt = useRef(G.etapa);
  useEffect(() => {
    if (etapaAnt.current === G.etapa) return;
    etapaAnt.current = G.etapa;
    if (G.etapa === 'pista') playSom('embaralhar');
    else if (G.etapa === 'escolher') playSom('virar');
    else if (G.etapa === 'votar') G.mesa.forEach((_, i) => playSom('distribuir', { atraso: i * 0.09 }));
    else if (G.etapa === 'resultado') {
      playSom('verdade');
      if (eu && G.ganhos[eu]) playSom('moedasPremio', { atraso: 0.5 });
    }
  }, [G.etapa, G.mesa, G.ganhos, eu]);
  const fimAnt = useRef(false);
  useEffect(() => {
    if (vencedores && !fimAnt.current) playSom('moedasSaco', { atraso: 0.4 });
    fimAnt.current = !!vencedores;
  }, [vencedores]);

  const status =
    G.etapa === 'pista' ? (souNarr ? 'Você é o narrador: escolha uma carta e diga uma pista' : `${nome(narrador)} está escolhendo a carta e a pista…`)
    : G.etapa === 'escolher' ? (souNarr ? 'Aguardando os outros escolherem cartas…' : jaJoguei ? 'Carta enviada. Aguardando os outros…' : (tres ? 'Escolha 2 cartas da sua mão que combinem com a pista' : 'Escolha a carta da sua mão que melhor combina com a pista'))
    : G.etapa === 'votar' ? (souNarr ? 'Aguardando os votos…' : meuVoto != null ? 'Voto enviado. Aguardando os outros…' : voto != null ? `Carta ${voto + 1} marcada: confirme o voto` : 'Toque na carta que você acha que é do narrador')
    : 'Resultado da rodada';

  function acaoMao(c: number) {
    if (G.etapa === 'pista' && souNarr) setSel(c);
    else if (G.etapa === 'escolher' && !souNarr && !jaJoguei) {
      if (!tres) setSel(c);
      else if (c === sel) { setSel(sel2); setSel2(null); }
      else if (c === sel2) setSel2(null);
      else if (sel == null) setSel(c);
      else setSel2(c);
    }
  }
  const podeVotar = G.etapa === 'votar' && !!eu && !souNarr && meuVoto == null;
  const podeAgir = (G.etapa === 'pista' && souNarr) || (G.etapa === 'escolher' && !souNarr && !jaJoguei);

  return (
    <MotionConfig reducedMotion="user">
    <div className="dx-mesa">
      <header className="dx-topo">
        <h2>Dixit</h2>
        <p className="dx-status" role="status" aria-live="polite" data-minha={podeAgir || podeVotar || undefined}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={status} style={{ display: 'inline-block' }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ ...mola, duration: 0.3 }}>{status}</motion.span>
          </AnimatePresence>
        </p>
        <p className="dx-rodada">Rodada {G.rodada + 1} · meta {META_PONTOS} pontos</p>
      </header>

      <ul className="dx-placar" aria-label="Placar">
        {ctx.playOrder.map((p) => (
          <li key={p} data-assento={p} data-narr={p === narrador || undefined} data-eu={p === eu || undefined}>
            {G.etapa === 'escolher' && p !== narrador && p in G.jogadas && <svg className="dx-ok" viewBox="0 0 24 24" role="img" aria-label="já jogou"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            <span>{nome(p)}{p === narrador && <em> narrador</em>}</span>
            <b>
              <Contador valor={G.pontos[p]} />
              <AnimatePresence>
                {G.etapa === 'resultado' && G.ganhos[p] ? (
                  <motion.small key="g" initial={{ opacity: 0, y: 8, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ ...molaViva, delay: 0.6 }}> +{G.ganhos[p]}</motion.small>
                ) : null}
              </AnimatePresence>
            </b>
          </li>
        ))}
      </ul>

      <AnimatePresence mode="wait">
        {G.pista && (
          <motion.p key={G.pista} className="dx-pista" initial={{ opacity: 0, scale: 0.92, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={molaViva}>“{G.pista}”</motion.p>
        )}
      </AnimatePresence>

      {G.etapa === 'escolher' && <div className="dx-pilha" aria-hidden="true">{ctx.playOrder.filter((p) => p in G.jogadas).map((p) => (
        <motion.img key={p} layoutId={p === eu && G.jogadas[p] != null ? `dx-c-${G.jogadas[p]}` : undefined} src={verso} alt="" initial={p === eu ? false : { opacity: 0, y: -20, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={mola} />
      ))}</div>}

      {(G.etapa === 'votar' || G.etapa === 'resultado') && (
        <div className="dx-cartas" aria-label="Cartas da mesa" data-n={G.mesa.length}>
          {G.mesa.map((m, i) => {
            const minha = !!eu && m.dono === eu;
            const certa = G.etapa === 'resultado' && m.dono === narrador;
            const votantes = G.etapa === 'resultado' ? Object.entries(G.votos).filter(([, v]) => v === i).map(([p]) => nome(p)) : [];
            return (
              <div key={i} className="dx-wrap">
              <motion.button
                type="button"
                className="dx-carta dx-carta--mesa"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0, scale: certa ? 1.06 : 1, zIndex: certa ? 2 : 0 }}
                transition={{ ...mola, delay: certa ? 0.1 : i * 0.07 }}
                whileHover={podeVotar && !minha ? { y: -4 } : undefined}
                whileTap={{ scale: 0.97 }}
                data-certa={certa || undefined}
                data-voto={meuVoto === i || (podeVotar && voto === i) || undefined}
                aria-pressed={podeVotar ? voto === i : undefined}
                disabled={!podeVotar || minha}
                onClick={() => setVoto(voto === i ? null : i)}
                aria-label={`Carta ${i + 1}${minha ? ' (sua)' : ''}`}
              >
                <motion.span className="dx-face" initial={{ rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ ...mola, duration: 0.6, delay: 0.15 + i * 0.09 }}>
                  <img src={img(m.carta)} alt="" draggable={false} />
                  <img className="dx-verso" src={verso} alt="" draggable={false} />
                </motion.span>
                {G.etapa === 'votar' && <em>{minha ? 'Sua' : i + 1}</em>}
                {G.etapa === 'resultado' && (
                  <small>
                    {m.dono ? nome(m.dono) : ''}
                    {votantes.map((v, k) => (
                      <motion.span key={v} className="dx-voto" initial={{ opacity: 0, scale: 0.5, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ ...molaViva, delay: 0.35 + k * 0.12 }}>{v}</motion.span>
                    ))}
                  </small>
                )}
              </motion.button>
              <Ampliar titulo={`Carta ${i + 1}`}><img src={img(m.carta)} alt="" /></Ampliar>
              </div>
            );
          })}
        </div>
      )}

      {G.etapa === 'resultado' && !vencedores && !souNarr && <p className="dx-rodada">Aguardando {nome(narrador)} avançar…</p>}
      {G.etapa === 'resultado' && !vencedores && souNarr && <button type="button" className="dx-btn" onClick={() => moves.proxima()}>Próxima rodada</button>}

      {podeVotar && voto != null && (
        <div className="dx-acao"><button type="button" className="dx-btn" onClick={() => { moves.votar(voto); setVoto(null); }}>Votar na carta {voto + 1}</button></div>
      )}

      {podeAgir && sel != null && (souNarr || !tres || sel2 != null) && (
        <div className="dx-acao">
          {souNarr ? (
            <form onSubmit={(e) => { e.preventDefault(); if (pista.trim()) { moves.dizerPista(sel, pista); setSel(null); setPista(''); } }}>
              <input value={pista} maxLength={80} placeholder="Sua pista (palavra, frase, som…)" onChange={(e) => setPista(e.target.value)} autoFocus />
              <button type="submit" className="dx-btn" disabled={!pista.trim()}>Confirmar</button>
            </form>
          ) : (
            <button type="button" className="dx-btn" onClick={() => { moves.escolherCarta(sel, tres ? sel2 : undefined); setSel(null); setSel2(null); }}>{tres ? 'Jogar estas 2 cartas' : 'Jogar esta carta'}</button>
          )}
        </div>
      )}

      {eu && (
        <div className="dx-mao" aria-label="Sua mão" data-calma={!podeAgir || undefined} data-n={minhaMao.length}>
          {minhaMao.map((c, i) => (
            <div key={c} className="dx-wrap">
            <motion.button
              layoutId={`dx-c-${c}`}
              type="button"
              className="dx-carta dx-carta--mao"
              data-sel={sel === c || sel2 === c || undefined}
              disabled={!podeAgir}
              onClick={() => acaoMao(c)}
              aria-label={`Carta ${c}`}
              initial={{ opacity: 0, y: 60, rotate: -6 }}
              animate={{ opacity: 1, y: sel === c || sel2 === c ? -14 : 0, rotate: 0 }}
              transition={{ ...(sel === c ? molaViva : mola), delay: sel === c || sel != null ? 0 : i * 0.06 }}
              whileHover={podeAgir && sel !== c ? { y: -5 } : undefined}
              whileTap={podeAgir ? { scale: 0.97 } : undefined}
            >
              <img src={img(c)} alt="" draggable={false} />
            </motion.button>
            <Ampliar titulo={`Carta ${c}`}><img src={img(c)} alt="" /></Ampliar>
            </div>
          ))}
        </div>
      )}

      {vencedores && (
        <motion.div className="dx-fim" role="alertdialog" aria-modal="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
          <motion.div initial={{ opacity: 0, scale: 0.92, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={molaViva}>
            <h2>{vencedores.length > 1 ? 'Empate!' : `${nome(vencedores[0])} venceu!`}</h2>
            <ul>{ctx.playOrder.map((p) => <li key={p}>{nome(p)}: {G.pontos[p]}</li>)}</ul>
            <a className="dx-btn" href={location.pathname}>Voltar ao início</a>
          </motion.div>
        </motion.div>
      )}
    </div>
    </MotionConfig>
  );
}
