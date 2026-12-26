import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { pontosDe, type Jogada, type ZiquiziraState } from '../../../games/ziquizira/game';
import { Assentos, Avatar, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Carta, nomeCarta } from './Carta';
import '../festa/novos.css';
import './ziquizira.css';

const EFEITO: Record<Jogada['efeito'], string> = { passou: 'a vez passou', comprou: 'era maior: comprou 1', denovo: 'joga de novo', limpou: 'a pilha foi limpa', figa: 'passou sem comprar' };

export function ZiquiziraBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<ZiquiziraState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const minha = !fim && eu === vez;
  const faltam = matchData?.some((m) => !m.name);
  const mao = eu != null ? G.maos[eu] : undefined;
  const reta = eu != null && G.reta[eu];
  useSomAoMudar(G.ev, fim ? 'skVitoria' : G.ultimo?.efeito === 'comprou' ? 'contestar' : 'virar');

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : minha ? (reta ? 'Vire uma carta às cegas' : 'Sua vez: jogue uma carta') : `Vez de ${nome(vez)}`;
  const placar = Object.entries(G.pontos).sort((a, b) => a[1] - b[1]);

  return (
    <Mesa titulo="Ziquizira" status={status} extra={`Rodada ${G.rodada} · fim aos ${G.limite} pontos, vence o menor`}>
      <Assentos ids={Object.keys(G.pontos)} nome={nome} eu={eu} vez={fim ? null : vez} pontos={G.pontos}
        marca={(p) => `${G.maos[p].length}${G.reta[p] ? ' viradas' : ' cartas'}`} />

      {G.resumo && (
        <details className="zq-resumo" key={`${G.rodada}-${fim}`} open={fim || undefined}>
          <summary>{nome(G.resumo.quem)} zerou a rodada (amuleto +{G.resumo.amuleto}). Ver contas</summary>
          <ul>
            {Object.entries(G.resumo.ganho).map(([p, v]) => (
              <li key={p}><strong>{nome(p)}</strong> +{v}{G.resumo!.sobras[p].length > 0 && <small> ({G.resumo!.sobras[p].map(nomeCarta).join(', ')})</small>}</li>
            ))}
          </ul>
        </details>
      )}

      {fim ? (
        <section className="fs-cartao" aria-label="Placar final">
          <h3>Placar final (menos é melhor)</h3>
          <ol className="fs-placar">
            {placar.map(([p, v]) => (
              <li key={p} data-lider={v === placar[0][1] || undefined}>
                <em>{placar.findIndex((x) => x[1] === v) + 1}º</em><Avatar p={p} nome={nome(p)} /><strong>{nome(p)}</strong><span>{v} pontos</span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <>
          <section className="fs-cartao zq-centro" aria-label="Mesa">
            <div className="zq-pilhas">
              <figure>
                <Carta v={null} />
                <figcaption>Monte: {G.monte.length}</figcaption>
              </figure>
              <figure>
                <motion.div key={G.ev} initial={{ y: -16, rotate: -8, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }}>
                  <Carta v={G.pilha[G.pilha.length - 1]} />
                </motion.div>
                <figcaption>{G.topo === null ? 'Pilha limpa' : `A bater: ${G.topo}`}</figcaption>
              </figure>
              <figure>
                <span className="zq-amuleto" data-ruim={G.amuleto > 0 || undefined}>+{G.amuleto}</span>
                <figcaption>Amuleto</figcaption>
              </figure>
            </div>
            <p className="fs-mudo" aria-live="polite">
              {G.ultimo ? `${nome(G.ultimo.p)} jogou ${nomeCarta(G.ultimo.carta)}: ${EFEITO[G.ultimo.efeito]}.` : 'Rodada nova: quem zerar soma o amuleto.'}
            </p>
          </section>

          {mao && (
            <section className="zq-eu" aria-label="Suas cartas">
              <p>{reta ? 'Reta final: suas cartas estão viradas' : `Sua mão vale ${pontosDe(mao.filter((c) => c !== null))} pontos`}</p>
              <ul className="zq-mao">
                {mao.map((c, i) => (
                  <li key={i}>
                    <button type="button" disabled={!minha || !!faltam} onClick={() => moves.jogar(i)} aria-label={c === null ? `Virar carta ${i + 1}` : `Jogar ${nomeCarta(c)}`}>
                      <Carta v={c} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {faltam && <p className="fs-mudo">Esperando todos entrarem.</p>}
        </>
      )}
    </Mesa>
  );
}
