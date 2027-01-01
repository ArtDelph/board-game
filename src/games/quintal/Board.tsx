import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { BARALHO, bonusCor, DUPLAS, EFEITOS, NOMES, pontos, type Dupla } from '../../../games/quintal/cartas';
import { MINIMO, type QuintalState } from '../../../games/quintal/game';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { EXPLICA_QUINTAL } from '../../listas/quintal';
import { Carta } from './Carta';
import '../festa/novos.css';
import './quintal.css';

export function QuintalBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<QuintalState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const minha = !fim && eu === vez;
  const faltam = !!matchData?.some((m) => !m.name);
  const [sel, setSel] = useState<number[]>([]);
  const [fica, setFica] = useState<number | null>(null);
  const [visto, setVisto] = useState(0);
  useSomAoMudar(`${G.aviso.n}-${G.rodada}-${fim}`, fim ? 'skVitoria' : 'virar');

  // Pelo id, as iguais ficam lado a lado.
  const mao = eu != null ? [...G.maos[eu]].sort((a, b) => a - b) : [];
  const meus = eu != null ? [...mao, ...G.mesas[eu]] : [];
  const agir = minha && !faltam;
  const marcadas = sel.filter((id) => mao.includes(id));
  const dupla = marcadas.length === 2 && BARALHO[marcadas[0]].tipo === BARALHO[marcadas[1]].tipo ? (BARALHO[marcadas[0]].tipo as Dupla) : null;
  const jogando = agir && G.fase === 'jogar';
  const semCompra = G.fase === 'comprar' && !G.monte.length && !G.descartes.some((d) => d.length);
  const escolhida = G.fase === 'escolher' && minha ? (G.compra.length === 1 ? 0 : fica) : null;
  const temPar = (id: number) => DUPLAS.includes(BARALHO[id].tipo as Dupla) && mao.some((x) => x !== id && BARALHO[x].tipo === BARALHO[id].tipo);
  const podeBaixar = jogando && mao.some(temPar);
  const escolhendo = minha && G.fase === 'escolher';
  const vitimas = ctx.playOrder.filter((q) => q !== eu && G.maos[q].length);
  const minhocaLivre = dupla === 'minhoca' && G.descartes.some((d) => d.length);

  const marcar = (id: number) => {
    if (!DUPLAS.includes(BARALHO[id].tipo as Dupla)) return;
    setSel(marcadas.includes(id) ? marcadas.filter((x) => x !== id) : [...marcadas.filter((x) => BARALHO[x].tipo === BARALHO[id].tipo).slice(-1), id]);
  };
  const baixar = (alvo?: number | string) => { moves.baixar(marcadas[0], marcadas[1], alvo); setSel([]); };
  const ficar = (pilha: number) => { moves.ficar(escolhida, pilha); setFica(null); };
  const tocarPilha = (i: number) => {
    if (G.fase === 'comprar') moves.pegarDescarte(i);
    else if (G.fase === 'escolher') ficar(i);
    else baixar(i);
  };
  const pilhaAtiva = (i: number) => {
    if (!agir) return false;
    if (G.fase === 'comprar') return !!G.descartes[i].length;
    if (G.fase === 'escolher') return escolhida != null && G.compra.length > 1 && (!G.descartes[i].length || !!G.descartes[1 - i].length);
    return minhocaLivre && !!G.descartes[i].length;
  };

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : !minha ? `Vez de ${nome(vez)}`
      : G.fase === 'comprar' ? (semCompra ? 'Não há o que comprar' : 'Compre do monte ou de um descarte')
        : G.fase === 'escolher' ? (escolhida == null ? 'Escolha a carta que fica' : G.compra.length > 1 ? 'Toque no descarte para a outra' : 'Guarde a carta')
          : minhocaLivre ? 'Toque no descarte que vai cavar' : podeBaixar ? 'Baixe uma dupla ou passe a vez' : 'Passe a vez';
  const extra = G.chamada ? `Última chance de ${nome(G.chamada.p)}!` : `Rodada ${G.rodada} · meta ${G.meta}`;
  const r = G.resumo;
  // O resultado da rodada ocupa a mesa até ser lido.
  const lendo = !!r && r.rodada !== visto;

  return (
    <Mesa titulo="Sea Salt & Paper" status={status} extra={extra}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : vez} pontos={G.total} marca={(p) => String(G.maos[p].length)} />
      {!lendo && !fim && ctx.playOrder.some((p) => p !== eu && G.mesas[p].length) && (
        <ul className="qt-rivais" aria-label="Duplas dos adversários">
          {ctx.playOrder.filter((p) => p !== eu && G.mesas[p].length).map((p) => (
            <li key={p}><strong>{nome(p)}</strong><div className="qt-fila qt-mini">{G.mesas[p].map((id) => <Carta key={id} id={id} />)}</div></li>
          ))}
        </ul>
      )}
      {r && lendo && (
        <section className="fs-cartao qt-resumo" aria-label="Resultado da rodada">
          <h3>Rodada {r.rodada}</h3>
          <p>{!r.chamada ? 'O monte acabou: ninguém pontua.' : r.chamada.tipo === 'parar' ? `${nome(r.chamada.p)} disse Parar.` : `${nome(r.chamada.p)} chamou Última chance e ${r.chamada.venceu ? 'venceu' : 'perdeu'}.`}</p>
          {ctx.playOrder.map((p) => (
            <div key={p}><strong>{nome(p)} <b>+{r.ganho[p]}</b></strong><div className="qt-fila qt-mini">{r.maos[p].map((id) => <Carta key={id} id={id} />)}</div></div>
          ))}
          {!fim && <button type="button" className="ft-btn" onClick={() => setVisto(r.rodada)}>Ir para a rodada {G.rodada}</button>}
        </section>
      )}
      {fim ? <Placar pontos={G.total} nome={nome} /> : !lendo && (
        <>
          <section className="qt-centro ic-mao" aria-label="Monte e descartes">
            {escolhendo
              ? (
                <div className="qt-compra" role="group" aria-label="Cartas compradas">
                  {G.compra.map((id, i) => <motion.div key={id} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}><Carta id={id} marcada={escolhida === i} onClick={() => setFica(i)} rotulo="Ficar com" /></motion.div>)}
                  <small>{escolhida == null || G.compra.length === 1 ? 'Compradas' : 'A marcada fica'}</small>
                </div>
              )
              : <button type="button" className="qt-carta qt-monte" disabled={!agir || G.fase !== 'comprar' || !G.monte.length} onClick={() => moves.comprarMonte()}><b>{G.monte.length}</b><span>Monte</span></button>}
            {G.descartes.map((d, i) => (
              <div key={i} className="qt-pilha" data-ativa={pilhaAtiva(i) || undefined}>
                {d.length
                  ? <Carta id={d[d.length - 1]} rotulo={`Descarte ${i + 1}`} onClick={() => pilhaAtiva(i) && tocarPilha(i)} />
                  : <button type="button" className="qt-carta qt-vazia" disabled={!pilhaAtiva(i)} onClick={() => tocarPilha(i)}><span>Vazio</span></button>}
                <small>Descarte {i + 1} ({d.length})</small>
              </div>
            ))}
          </section>
          {G.aviso.texto && !escolhendo && <p className="fs-mudo" role="status">{G.aviso.p === eu ? 'Você' : nome(G.aviso.p)} {G.aviso.texto}.</p>}
          {escolhendo && G.compra.length === 1 && <button type="button" className="ft-btn" onClick={() => ficar(0)}>Guardar</button>}
        </>
      )}
      {eu != null && !fim && !lendo && (
        <section className="qt-eu" aria-label="Minhas cartas">
          {!!G.mesas[eu].length && <div className="qt-fila qt-mini" aria-label="Minhas duplas">{G.mesas[eu].map((id) => <Carta key={id} id={id} />)}</div>}
          <div className="qt-fila">
            {mao.map((id) => <Carta key={id} id={id} marcada={marcadas.includes(id)} par={jogando && temPar(id)} onClick={() => marcar(id)} />)}
          </div>
          <p><b>{pontos(meus)}</b> pontos · cor {bonusCor(meus)}{pontos(meus) < MINIMO && ` · encerre com ${MINIMO} ou mais`}</p>
          {podeBaixar && !dupla && <p className="fs-mudo">Toque em duas cartas iguais para baixar a dupla.</p>}
          {dupla && <p className="fs-mudo">{NOMES[dupla]}: {EFEITOS[dupla]}.</p>}
          {faltam && <p className="fs-mudo">Esperando todos entrarem.</p>}
          <details className="fs-cartao">
            <summary>O que cada carta faz</summary>
            {EXPLICA_QUINTAL.map(([n, t]) => <p key={n}><strong>{n}:</strong> {t}</p>)}
          </details>
          <div className="fs-btns">
            {jogando && dupla && dupla !== 'gato' && !minhocaLivre && <button type="button" className="ft-btn" onClick={() => baixar()}>Baixar dupla</button>}
            {jogando && dupla === 'gato' && (vitimas.length
              ? vitimas.map((q) => <button key={q} type="button" className="ft-btn" onClick={() => baixar(q)}>Roubar de {nome(q)}</button>)
              : <button type="button" className="ft-btn" onClick={() => baixar()}>Baixar dupla</button>)}
            {(jogando || (agir && semCompra)) && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passar()}>Passar a vez</button>}
            {jogando && !G.chamada && pontos(meus) >= MINIMO && (
              <>
                <button type="button" className="ft-btn ft-btn--verm qt-fecha" onClick={() => moves.parar()}>Parar<small>todos somam agora</small></button>
                <button type="button" className="ft-btn ft-btn--verm qt-fecha" onClick={() => moves.ultimaChance()}>Última chance<small>os outros jogam mais 1 vez</small></button>
              </>
            )}
          </div>
        </section>
      )}
    </Mesa>
  );
}
