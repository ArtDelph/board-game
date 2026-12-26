import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { CORES, SIMBOLOS, VALORES } from '../../../games/varal/cartas';
import { CHUVAS, DICAS, pontosDe, type CartaMao, type VaralState } from '../../../games/varal/game';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Carta, TINTA } from './Carta';
import '../festa/novos.css';
import './varal.css';

const sabido = (c: CartaMao) => [c.sabe.cor, c.sabe.valor].filter((x) => x != null).join(' ');
const negado = (c: CartaMao) => [...(c.sabe.cor ? [] : c.sabe.naoCor.map((x) => SIMBOLOS[x])), ...(c.sabe.valor ? [] : c.sabe.naoValor)].join(' ');

export function VaralBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<VaralState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const faltam = !!matchData?.some((m) => !m.name);
  const agir = !fim && !faltam && eu === vez;
  // A escolha vale só para o turno em que foi feita.
  const [sel, setSel] = useState<{ n: number; p: string; uid?: number } | null>(null);
  const s = agir && sel?.n === G.aviso.n ? sel : null;
  useSomAoMudar(`${G.aviso.n}-${fim}`, fim ? 'skVitoria' : 'virar');

  const status = fim ? (pontosDe(G) === 25 ? 'Arraial completo: vocês venceram!' : `Fim da festa: ${pontosDe(G)} de 25`)
    : faltam ? 'Esperando todos entrarem'
      : eu !== vez ? `Vez de ${nome(vez)}`
        : G.dicas ? 'Toque numa carta sua ou de alguém' : 'Sem bilhetes: pendure ou descarte';
  const i = s?.p === eu ? G.maos[eu!].findIndex((c) => c.uid === s.uid) : -1;
  const eus = eu != null ? G.maos[eu] : null;

  return (
    <Mesa titulo="Varal do Arraial" status={status} extra={G.restam != null && !fim ? `Monte acabou: faltam ${G.restam} jogadas` : `${pontosDe(G)} de 25 bandeirinhas`}>
      <div className="vr-rivais">
        {ctx.playOrder.filter((p) => p !== eu).map((p) => {
          const marcado = s?.p === p ? G.maos[p].find((c) => c.uid === s.uid) : undefined;
          return (
            <section key={p} className="vr-mao" data-assento={p} data-vez={(!fim && p === vez) || undefined} aria-label={`Cartas de ${nome(p)}`}>
              <strong>{nome(p)}</strong>
              <div className="vr-fila">
                {G.maos[p].map((c) => (
                  <div key={c.uid} className="vr-lugar">
                    <Carta cor={c.cor} valor={c.valor} marcada={marcado === c} onClick={agir && G.dicas ? () => setSel({ n: G.aviso.n, p, uid: c.uid }) : undefined} />
                    <small title="O que já sabe">{sabido(c) ? `sabe: ${sabido(c)}` : ''}</small>
                  </div>
                ))}
              </div>
              {marcado?.cor && (
                <div className="fs-btns">
                  <button type="button" className="ft-btn" onClick={() => moves.dica(p, 'cor', marcado.cor)}>Dica: {marcado.cor}</button>
                  <button type="button" className="ft-btn" onClick={() => moves.dica(p, 'valor', marcado.valor)}>Dica: número {marcado.valor}</button>
                </div>
              )}
            </section>
          );
        })}
      </div>
      <section className="vr-centro" aria-label="Varal">
        <div className="vr-fila">
          {CORES.map((c) => (
            <motion.div key={`${c}-${G.varal[c]}`} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
              <Carta cor={G.varal[c] ? c : null} valor={G.varal[c]} rotulo={`Varal ${c}`} />
            </motion.div>
          ))}
        </div>
        <strong>Bilhetes {G.dicas}/{DICAS} · Chuva {G.chuvas}/{CHUVAS} · Monte {G.monte.length}</strong>
        {!!G.descarte.length && (
          <ul className="vr-descarte" aria-label="Descarte">
            {CORES.filter((c) => G.descarte.some((d) => d.cor === c)).map((c) => (
              <li key={c} style={{ background: TINTA[c] }} title={c}>{SIMBOLOS[c]} {VALORES.flatMap((v) => G.descarte.filter((d) => d.cor === c && d.valor === v).map(() => v)).join(' ')}</li>
            ))}
          </ul>
        )}
      </section>
      {G.aviso.texto && <p className="fs-mudo" role="status">{G.aviso.p === eu ? 'Você' : nome(G.aviso.p)} {G.aviso.texto}{G.aviso.alvo != null && ` para ${G.aviso.alvo === eu ? 'você' : nome(G.aviso.alvo)}`}.</p>}
      {fim && (
        <section className="fs-cartao" aria-label="Resultado">
          <h3>{pontosDe(G)} de 25 bandeirinhas</h3>
          <p>{pontosDe(G) === 25 ? 'Festa perfeita.' : pontosDe(G) >= 20 ? 'Arraial bonito de ver.' : pontosDe(G) >= 12 ? 'Deu para dançar a quadrilha.' : 'No ano que vem o varal fica melhor.'}</p>
        </section>
      )}
      {eus && !fim && (
        <section className="vr-mao" data-assento={eu} data-vez={eu === vez || undefined} aria-label="Minhas cartas">
          <strong>Suas cartas (só os outros veem)</strong>
          <div className="vr-fila">
            {eus.map((c, k) => (
              <div key={c.uid} className="vr-lugar">
                <Carta cor={c.sabe.cor} valor={c.sabe.valor} rotulo={`Sua carta ${k + 1}`} marcada={i === k} onClick={agir ? () => setSel({ n: G.aviso.n, p: eu!, uid: c.uid }) : undefined} />
                <small>{negado(c) && `não: ${negado(c)}`}</small>
              </div>
            ))}
          </div>
          {i >= 0 && (
            <div className="fs-btns">
              <button type="button" className="ft-btn" onClick={() => moves.pendurar(i)}>Pendurar</button>
              <button type="button" className="ft-btn ft-btn--sec" disabled={G.dicas >= DICAS} onClick={() => moves.descartar(i)}>Descartar</button>
            </div>
          )}
        </section>
      )}
    </Mesa>
  );
}
