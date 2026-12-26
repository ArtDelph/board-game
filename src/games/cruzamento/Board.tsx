import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { LETRAS, MAX_DICA, nomeCasa, problema, type CruzamentoState } from '../../../games/cruzamento/game';
import { Assentos, Enviar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import '../festa/novos.css';
import './cruzamento.css';

const nota = (r: number) => (r === 1 ? 'Perfeito!' : r >= 0.75 ? 'Ótima sintonia!' : r >= 0.5 ? 'Boa sintonia' : 'Dá para melhorar');

export function CruzamentoBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<CruzamentoState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const jogando = !fim && G.fase === 'jogo';
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const seg = useRelogio(G, fim ? null : eu, () => moves.tique());
  useSomAoMudar(`${G.rodada}-${fim}`, fim ? 'skVitoria' : G.ultimo?.ok ? 'virar' : 'contestar');

  const n = G.grade, total = n * n;
  const dicante = jogando && eu === G.vez;
  const adivinha = jogando && eu != null && !dicante;
  const { dica, carta } = G;
  const marca = dica?.marca ?? null;
  const caiu = matchData?.find((m) => String(m.id) === G.vez)?.isConnected === false;

  const status = fim ? `${G.acertos} de ${total}: ${nota(G.acertos / total)}` : G.fase === 'espera' ? 'Aguardando o começo'
    : dicante ? (dica ? 'O grupo está escolhendo' : 'Sua vez: dê a dica')
    : dica ? `Onde fica "${dica.texto}"?` : `${nome(G.vez)} está escrevendo a dica`;

  return (
    <Mesa titulo="Entre Linhas" status={status} seg={jogando ? seg : null} extra={`${G.acertos} acertos · ${G.erros} erros · ${G.restam} no baralho`}>
      {G.fase === 'espera' ? (
        <>
          <Assentos ids={ctx.playOrder} nome={nome} eu={eu} />
          <section className="fs-cartao fs-comecar">
            <p>Grade {n}x{n}. {G.segundos ? `${Math.round(G.segundos / 6) / 10} min de partida.` : 'Sem limite de tempo.'}</p>
            {eu != null && <button type="button" className="ft-btn" disabled={!!faltam} onClick={() => moves.comecar()}>Começar</button>}
            {!!faltam && <p className="fs-mudo">Esperando todos entrarem.</p>}
          </section>
        </>
      ) : (
        <div className="cz-palco">
          <div className="cz-quem"><Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={jogando ? G.vez : null} /></div>
          <div className="cz-quadro">
            <div className="cz-grade" style={{ gridTemplateColumns: `minmax(0, 1.25fr) repeat(${n}, minmax(0, 1fr))`, gridTemplateRows: `auto repeat(${n}, minmax(0, 1fr))` }}>
              <span />
              {G.cols.map((p, c) => <span key={p} className="cz-cab"><b>{LETRAS[c]}</b>{p}</span>)}
              {G.lins.map((p, l) => [
                <span key={p} className="cz-cab cz-cab--lin"><b>{l + 1}</b>{p}</span>,
                ...G.cols.map((col, c) => {
                  const i = l * n + c, ok = G.casas[i];
                  const rotulo = `${nomeCasa(i, n)}: ${col} e ${p}`;
                  return (
                    <button key={`${p}-${col}`} type="button" className="cz-casa" data-ok={ok ? true : undefined} data-foco={(jogando && marca === i) || undefined} data-minha={(dicante && carta === i) || undefined}
                      disabled={!adivinha || !dica || !!ok} title={ok || rotulo} aria-label={ok ? `${rotulo}, preenchida com ${ok}` : rotulo} aria-pressed={jogando && marca === i}
                      onClick={() => moves.marcar(G.rodada, i)}>
                      {ok ? <motion.em initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{ok}</motion.em> : <small>{nomeCasa(i, n)}</small>}
                    </button>
                  );
                }),
              ])}
            </div>
          </div>
          <div className="cz-acoes">
            {G.ultimo && !fim && (
              <p className="cz-aviso" role="status" data-ok={G.ultimo.ok || undefined}>
                {G.ultimo.casa == null ? `A vez de ${nome(G.ultimo.p)} foi passada.` : `"${G.ultimo.texto}": ${G.ultimo.ok ? `acertou ${nomeCasa(G.ultimo.casa, n)}!` : `não era ${nomeCasa(G.ultimo.casa, n)}.`}`}
              </p>
            )}
            {dicante && !dica && carta != null && (
              <>
                <p className="cz-secreta">Só você vê: <b>{nomeCasa(carta, n)}</b> {G.cols[carta % n]} + {G.lins[Math.floor(carta / n)]}</p>
                <Enviar key={G.rodada} rotulo="Sua dica" botao="Dar dica" max={MAX_DICA} valida={(t) => problema(t, [...G.cols, ...G.lins])} onEnviar={(t) => moves.dica(t)} />
              </>
            )}
            {jogando && dica && (
              <>
                <p className="cz-palavra"><strong>{dica.texto}</strong> <small>{dicante ? 'sua dica: fique calado' : `dica de ${nome(G.vez)}`}</small></p>
                {adivinha
                  ? <button type="button" className="ft-btn" disabled={marca == null} onClick={() => moves.confirmar(G.rodada, marca)}>{marca == null ? 'Marque uma casa' : `Confirmar ${nomeCasa(marca, n)}`}</button>
                  : <p className="cz-marcado">{marca == null ? 'Ninguém marcou ainda.' : `Marcada ${nomeCasa(marca, n)}.`}</p>}
              </>
            )}
            {adivinha && !dica && caiu && (
              <>
                <p className="cz-marcado">{nome(G.vez)} caiu.</p>
                <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.pular(G.rodada)}>Passar a vez</button>
              </>
            )}
            {fim && (
              <section className="fs-cartao">
                <h3>{nota(G.acertos / total)}</h3>
                <p>O grupo preencheu {G.acertos} de {total} casas.</p>
              </section>
            )}
          </div>
        </div>
      )}
    </Mesa>
  );
}
