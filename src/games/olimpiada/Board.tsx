import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion, MotionConfig } from 'motion/react';
import { PISTAS, REVIRAVOLTAS, TROFEUS, porId } from '../../../games/olimpiada/dados';
import { aguardando, quantosEscolher, vencedoresDe, CORRIDAS, type OlimpiadaState } from '../../../games/olimpiada/game';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Retrato } from './arte';
import { Face, Pista } from './Pista';
import './olimpiada.css';

function Carta({ id, marcada, aoTocar }: { id: string; marcada?: boolean; aoTocar?: () => void }) {
  const c = porId[id];
  const corpo = (
    <>
      <Retrato id={id} />
      <strong>{c.nome}</strong>
      <em>{c.poder}</em>
      <span>{c.texto}</span>
    </>
  );
  return aoTocar
    ? <button type="button" className="ol-carta" aria-pressed={marcada} onClick={aoTocar}>{corpo}</button>
    : <div className="ol-carta">{corpo}</div>;
}

export function OlimpiadaBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<OlimpiadaState>) {
  const nome = nomeDe(matchData);
  const sou = eu != null && G.ordem.includes(eu) ? eu : null;
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [ver, setVer] = useState<string | null>(null);
  useEffect(() => setMarcadas([]), [G.n, G.fase]);
  useSomAoMudar(`${G.fase}:${G.dado?.seq ?? 0}`, G.fase === 'fim' ? 'skVitoria' : 'virar');

  const completa = !matchData?.some((m) => !m.name);
  const quem = aguardando(G);
  const minha = sou !== null && quem.includes(sou) && completa;
  const R = G.R;
  const k = quantosEscolher(G.ordem.length);
  const vaga = R && G.fase === 'corrida' ? R.vagas[R.vez] : null;
  const texto = (t: string) => t.replace(/Jogador (\d+)/g, (_, n: string) => nome(String(Number(n) - 1)));

  const status = G.fase === 'fim' ? `Fim! Venceu: ${vencedoresDe(G).map(nome).join(' e ')}`
    : G.fase === 'draft' ? (minha ? 'Sua vez: escolha um corredor' : `${nome(G.fila[0])} está escolhendo`)
      : G.fase === 'escolha' ? (minha ? `Escolha ${k === 1 ? 'quem corre' : `${k} corredores`}` : `Aguardando ${quem.map(nome).join(', ')}`)
        : G.pergunta ? (minha ? 'Sua decisão' : `${nome(G.pergunta.de)} está decidindo`)
          : minha ? 'Sua vez: jogue!' : `Vez de ${nome(vaga!.dono)} (${porId[vaga!.carta].nome})`;

  const titulo = G.fase === 'draft' ? 'Montando os times' : G.fase === 'fim' ? 'Pódio'
    : `Corrida ${Math.min(G.n + 1, CORRIDAS)} de ${CORRIDAS}`;
  const premio = TROFEUS[Math.min(G.n, CORRIDAS - 1)];
  const extra = R && G.fase !== 'draft' ? `${PISTAS[R.pista].nome} · 1º vale ${G.fase === 'escolha' ? premio[0] : TROFEUS[R.n][0]}, 2º vale ${G.fase === 'escolha' ? premio[1] : TROFEUS[R.n][1]}` : undefined;

  function marcar(id: string) {
    setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id].slice(-k)));
  }
  const mao = sou ? G.mao[sou] : [];

  return (
    <Mesa titulo={titulo} status={status} extra={extra}>
      <MotionConfig reducedMotion="user">
        <div className="ol-mesa">
          <Assentos ids={G.ordem} nome={nome} eu={eu} pontos={G.pontos} vez={quem.length === 1 ? quem[0] : null}
            marca={(p) => (G.fase === 'escolha' && G.escolhas[p] ? 'pronto' : `${G.mao[p].length} no banco`)} />

          {G.fase === 'draft' && (
            <div className="ol-cartas" aria-label="Corredores disponíveis">
              {G.oferta.map((id) => <Carta key={id} id={id} aoTocar={minha ? () => moves.draftar(id) : undefined} />)}
            </div>
          )}

          {R && G.fase !== 'draft' && (
            <Pista G={G} cor={(d) => G.ordem.indexOf(d)} aoVer={(id) => setVer((v) => (v === id ? null : id))}>
              {G.dado && (
                <div className="ol-dado" aria-live="polite">
                  {G.dado.valores.map((v, i) => (
                    <motion.span key={`${G.dado!.seq}-${i}`} initial={{ rotate: -360, scale: 0.3, y: -30 }} animate={{ rotate: 0, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14, delay: i * 0.05 }}>
                      <Face valor={v} />
                    </motion.span>
                  ))}
                  <small>{porId[G.dado.carta].nome}</small>
                </div>
              )}
              {vaga && (
                <motion.div key={vaga.carta} className="ol-atual" data-assento={vaga.dono} initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                  <Retrato id={vaga.fera ? 'lobisboca-fera' : vaga.carta} vivo />
                  <p><strong>{porId[vaga.carta].nome}</strong><small>{nome(vaga.dono)} · {porId[vaga.carta].poder}</small></p>
                </motion.div>
              )}
              {G.log.length > 0 && <motion.p key={`${ctx.numMoves}-${G.log.length}`} className="ol-fala" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{texto(G.log[G.log.length - 1])}</motion.p>}
              {minha && G.fase === 'corrida' && (
                <div className="ol-acoes">
                  {G.pergunta ? (
                    <>
                      <p>{texto(G.pergunta.texto)}</p>
                      {G.pergunta.opcoes.map((o) => <button key={o.v} type="button" className="botao" onClick={() => moves.responder(o.v)}>{o.r}</button>)}
                    </>
                  ) : <button type="button" className="botao ol-jogar" onClick={() => moves.jogar()}>🎲 Jogar a vez de {porId[vaga!.carta].nome}</button>}
                </div>
              )}
            </Pista>
          )}

          {R && G.fase !== 'draft' && (
            <div className="ol-painel">
              {R.reviravoltas.map((id) => { const r = REVIRAVOLTAS.find((x) => x.id === id)!; return <p key={id} className="ol-aviso"><b>🌀 {r.nome}</b> {r.texto}</p>; })}
              <ul className="ol-corredores">
                {R.vagas.map((v) => (
                  <li key={v.carta} data-assento={v.dono} data-vez={v === vaga || undefined} data-fora={v.fora || undefined}>
                    <button type="button" onClick={() => setVer((x) => (x === v.carta ? null : v.carta))}>
                      <Retrato id={v.carta} /><span><strong>{porId[v.carta].nome}</strong><small>{nome(v.dono)} · {v.lugar ? `${v.lugar}º lugar` : v.fora ? 'eliminado' : `casa ${v.pos}${v.caido ? ' · caído' : ''}`}</small></span>
                    </button>
                  </li>
                ))}
              </ul>
              {ver && porId[ver] && (
                <p className="ol-aviso" role="status">
                  <b>{porId[ver].nome} · {porId[ver].poder}:</b> {porId[ver].texto}
                  {R.vagas.find((v) => v.carta === ver)?.poderes.filter((p) => p !== ver && porId[p]).map((p) => <span key={p}> Também: {porId[p].nome} ({porId[p].texto})</span>)}
                </p>
              )}
            </div>
          )}

          {sou && mao.length > 0 && (
            <section className="ol-banco" aria-label="Meus corredores">
              <h3>Meu banco</h3>
              <div className="ol-cartas">
                {mao.map((id) => <Carta key={id} id={id} marcada={marcadas.includes(id)} aoTocar={G.fase === 'escolha' && minha ? () => marcar(id) : undefined} />)}
              </div>
              {G.fase === 'escolha' && minha && (
                <button type="button" className="botao ol-jogar" disabled={marcadas.length !== k} onClick={() => moves.escolher(marcadas)}>
                  Confirmar ({marcadas.length}/{k})
                </button>
              )}
            </section>
          )}

          {G.log.length > 0 && (
            <details className="ol-log" open>
              <summary>Narração</summary>
              <ul>{G.log.slice(-8).reverse().map((l, i) => <li key={`${ctx.numMoves}-${i}`}>{texto(l)}</li>)}</ul>
            </details>
          )}
        </div>
      </MotionConfig>
    </Mesa>
  );
}
