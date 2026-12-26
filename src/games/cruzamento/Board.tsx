import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { LETRAS, MAX_DICA, nomeCasa, problema, type CruzamentoState } from '../../../games/cruzamento/game';
import { Assentos, Avatar, Enviar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import '../festa/novos.css';
import './cruzamento.css';

const nota = (r: number) => (r === 1 ? 'Perfeito!' : r >= 0.75 ? 'Ótima sintonia!' : r >= 0.5 ? 'Boa sintonia' : 'Dá para melhorar');

export function CruzamentoBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<CruzamentoState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const jogando = !fim && G.fase === 'jogo';
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const seg = useRelogio(G, fim ? null : eu, () => moves.tique());
  const [sel, setSel] = useState<string | null>(null);
  useSomAoMudar(`${G.acertos}-${G.erros}-${fim}`, fim ? 'skVitoria' : G.ultimo?.ok ? 'virar' : 'contestar');

  const n = G.grade, total = n * n;
  const abertas = ctx.playOrder.filter((p) => G.dicas[p]);
  const alheias = abertas.filter((p) => p !== eu);
  // Sem escolha válida, vale a primeira dica que não é minha.
  const foco = jogando && eu != null ? (sel && alheias.includes(sel) ? sel : alheias[0] ?? null) : null;
  const carta = eu != null ? G.cartas[eu] : null;
  const minha = eu != null ? G.dicas[eu] : null;

  const status = fim ? `${G.acertos} de ${total}: ${nota(G.acertos / total)}` : G.fase === 'espera' ? 'Aguardando o começo' : foco ? `Onde fica "${G.dicas[foco]!.texto}"?` : minha ? 'Esperando o grupo' : carta != null ? 'Escreva sua dica' : 'Esperando dicas';

  return (
    <Mesa titulo="Entre Linhas" status={status} seg={jogando ? seg : null} extra={`${G.acertos} acertos · ${G.erros} erros · ${G.restam} no baralho`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} marca={(p) => (G.dicas[p] ? 'deu dica' : null)} />
      {G.fase === 'espera' ? (
        <section className="fs-cartao fs-comecar">
          <p>Grade {n}x{n}. {G.segundos ? `${Math.round(G.segundos / 6) / 10} min de partida.` : 'Sem limite de tempo.'}</p>
          {eu != null && <button type="button" className="ft-btn" disabled={!!faltam} onClick={() => moves.comecar()}>Começar</button>}
          {!!faltam && <p className="fs-mudo">Esperando todos entrarem.</p>}
        </section>
      ) : (
        <>
          {G.ultimo && !fim && (
            <p className="cz-aviso" role="status" data-ok={G.ultimo.ok || undefined}>
              "{G.ultimo.texto}" de {nome(G.ultimo.p)}: {G.ultimo.ok ? `acertou ${nomeCasa(G.ultimo.casa, n)}!` : `não era ${nomeCasa(G.ultimo.casa, n)}. Carta descartada.`}
            </p>
          )}
          <div className="cz-grade" style={{ gridTemplateColumns: `minmax(58px, 1.25fr) repeat(${n}, minmax(40px, 1fr))` }}>
            <span />
            {G.cols.map((p, c) => <span key={p} className="cz-cab"><b>{LETRAS[c]}</b>{p}</span>)}
            {G.lins.map((p, l) => [
              <span key={p} className="cz-cab cz-cab--lin"><b>{l + 1}</b>{p}</span>,
              ...G.cols.map((col, c) => {
                const i = l * n + c, ok = G.casas[i], marcas = abertas.filter((q) => G.dicas[q]!.marca === i);
                const rotulo = `${nomeCasa(i, n)}: ${col} e ${p}`;
                return (
                  <button key={`${p}-${col}`} type="button" className="cz-casa" data-ok={ok ? true : undefined} data-foco={(foco && G.dicas[foco]!.marca === i) || undefined} data-minha={(jogando && carta === i) || undefined}
                    disabled={!foco || !!ok} title={ok || rotulo} aria-label={ok ? `${rotulo}, preenchida com ${ok}` : rotulo}
                    onClick={() => moves.marcar(foco, G.dicas[foco!]!.n, i)}>
                    {ok ? <motion.em initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{ok}</motion.em> : <small>{nomeCasa(i, n)}</small>}
                    {!!marcas.length && <span className="cz-marcas">{marcas.map((q) => <Avatar key={q} p={q} nome={nome(q)} />)}</span>}
                  </button>
                );
              }),
            ])}
          </div>
          {jogando && !!abertas.length && (
            <ul className="cz-dicas" aria-label="Dicas abertas">
              {abertas.map((p) => {
                const d = G.dicas[p]!, meu = p === eu;
                return (
                  <li key={p} data-foco={p === foco || undefined}>
                    <button type="button" className="cz-dica" disabled={meu || eu == null} aria-pressed={p === foco} onClick={() => setSel(p)}>
                      <Avatar p={p} nome={nome(p)} /><strong>{d.texto}</strong><small>{meu ? 'sua dica' : nome(p)}</small>
                    </button>
                    {!meu && eu != null ? (
                      <button type="button" className="ft-btn" disabled={d.marca == null} onClick={() => moves.confirmar(p, d.n, d.marca)}>
                        {d.marca == null ? 'Marque' : `Confirmar ${nomeCasa(d.marca, n)}`}
                      </button>
                    ) : <span className="cz-marcado">{d.marca == null ? 'sem marca' : `marcada ${nomeCasa(d.marca, n)}`}</span>}
                  </li>
                );
              })}
            </ul>
          )}
          {jogando && eu != null && !minha && (
            <section className="fs-cartao cz-eu">
              {carta == null ? <p>Suas cartas acabaram. Ajude nas dicas dos outros.</p> : (
                <>
                  <p>Sua casa secreta: <b>{nomeCasa(carta, n)}</b><br />{G.cols[carta % n]} + {G.lins[Math.floor(carta / n)]}</p>
                  <Enviar key={carta} rotulo="Sua dica" botao="Dar dica" max={MAX_DICA} valida={(t) => problema(t, [...G.cols, ...G.lins])} onEnviar={(t) => moves.dica(t)} />
                </>
              )}
            </section>
          )}
          {fim && (
            <section className="fs-cartao">
              <h3>{nota(G.acertos / total)}</h3>
              <p>O grupo preencheu {G.acertos} de {total} casas.</p>
            </section>
          )}
        </>
      )}
    </Mesa>
  );
}
