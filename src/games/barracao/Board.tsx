import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { CARTAS } from '../../../games/barracao/cartas';
import { notasDe, podeComprar, podeGanhar, poder, type BarracaoState, type Pendente } from '../../../games/barracao/game';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { Carta } from './Carta';
import '../festa/novos.css';
import './barracao.css';

const PEDIDO: Record<Pendente, string> = {
  destruir: 'Destrua até 2 cartas da mão', brecho: 'Destrua até 1 carta da mão', trocar: 'Troque até 3 cartas da mão',
  descartar: 'Descarte 1 carta', ganhar: 'Pegue da banca uma carta que custe até 4',
};
/** Banca: dinheiro, notas e depois as ações por custo. */
const ORDEM = CARTAS.map((_, i) => i).sort((a, b) => Number(CARTAS[a].tipo === 'acao') - Number(CARTAS[b].tipo === 'acao') || (CARTAS[a].tipo === 'acao' ? CARTAS[a].custo - CARTAS[b].custo : a - b));

export function BarracaoBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<BarracaoState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const faltam = !!matchData?.some((m) => !m.name);
  const agir = !fim && eu === vez && !faltam;
  const [banca, setBanca] = useState<number | null>(null);
  const [sel, setSel] = useState<number[]>([]);
  useSomAoMudar(`${G.aviso.n}-${fim}`, fim ? 'skVitoria' : 'virar');
  // Qualquer jogada muda as posições da mão: a seleção antiga não vale mais.
  useEffect(() => { setSel([]); setBanca(null); }, [G.aviso.n]);

  const pend = agir ? G.pendente : null;
  const mao = eu != null ? G.mao[eu] : [];
  const escolhendo = !!pend && pend !== 'ganhar';
  const max = pend === 'destruir' ? 2 : pend === 'trocar' ? 3 : 1;
  const tocarMao = (i: number) => {
    setBanca(null);
    if (sel.includes(i)) setSel(sel.filter((x) => x !== i));
    else if (!escolhendo || max === 1) setSel([i]);
    else if (sel.length < max) setSel([...sel, i]);
  };
  const vista = banca ?? (!escolhendo && sel.length ? mao[sel[0]] : null);
  const podeJogar = agir && !pend && banca === null && vista != null && CARTAS[vista].tipo === 'acao' && !G.comprando && G.acoes > 0;

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : faltam ? 'Esperando todos entrarem'
      : eu !== vez ? `Vez de ${nome(vez)}`
        : G.pendente ? PEDIDO[G.pendente] : G.comprando || !G.acoes ? 'Compre ou termine a vez' : 'Jogue ações ou compre';
  const pontos = fim ? Object.fromEntries(ctx.playOrder.map((p) => [p, notasDe(G, p)])) : undefined;

  return (
    <Mesa titulo="Barracão" status={status}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : vez} pontos={pontos}
        marca={(p) => (fim ? null : `${G.mao[p].length} na mão`)} />
      {pontos ? <Placar pontos={pontos} nome={nome} /> : (
        <>
          <section className="br-banca" aria-label="Banca">
            {ORDEM.map((id) => (
              <Carta key={id} id={id} resta={G.banca[id]} marcada={banca === id}
                pode={agir && (pend === 'ganhar' ? podeGanhar(G, id) : !pend && podeComprar(G, eu!, id))}
                onClick={() => { setBanca(banca === id ? null : id); if (!escolhendo) setSel([]); }} />
            ))}
          </section>
          <section className="br-avenida" aria-label="Avenida">
            <small>Na avenida de {vez === eu ? 'você' : nome(vez)}</small>
            <div>{G.mesa[vez].length ? G.mesa[vez].map((id, i) => <span key={i} className="br-chip">{CARTAS[id].nome}</span>) : <span className="fs-mudo">vazia</span>}</div>
          </section>
          <div className="br-painel">
            {G.aviso.texto && <p className="fs-mudo" role="status">{G.aviso.p === eu ? 'Você' : nome(G.aviso.p)} {G.aviso.texto}.</p>}
            {vista != null && <p className="br-texto"><strong>{CARTAS[vista].nome}</strong> {CARTAS[vista].texto}</p>}
            {eu != null && (
              <>
                <p className="br-contas">{agir ? <>Ações <b>{G.acoes}</b> · Compras <b>{G.compras}</b> · Dinheiro <b>{poder(G, eu)}</b></> : `Seu descarte: ${G.descarte[eu].length}`}</p>
                <div className="fs-btns">
                  {podeJogar && <button type="button" className="ft-btn" onClick={() => moves.jogar(sel[0])}>Jogar</button>}
                  {agir && !pend && banca !== null && <button type="button" className="ft-btn" disabled={!podeComprar(G, eu, banca)} onClick={() => moves.comprar(banca)}>Comprar por {CARTAS[banca].custo}</button>}
                  {pend === 'ganhar' && <button type="button" className="ft-btn" disabled={banca === null || !podeGanhar(G, banca)} onClick={() => moves.ganhar(banca)}>Pegar carta</button>}
                  {escolhendo && <button type="button" className="ft-btn" disabled={pend === 'descartar' && sel.length !== 1} onClick={() => moves.escolher(sel)}>Confirmar ({sel.length})</button>}
                  {agir && !pend && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.terminar()}>Terminar a vez</button>}
                </div>
              </>
            )}
          </div>
          {eu != null && (
            <section className="br-mao" data-assento={eu} aria-label="Minha mão">
              {mao.map((id, i) => <Carta key={i} id={id} marcada={sel.includes(i)} onClick={() => tocarMao(i)} />)}
            </section>
          )}
        </>
      )}
    </Mesa>
  );
}
