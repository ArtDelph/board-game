import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { ROTAS, rotaDe, valorDe } from '../../../games/abissal/cartas';
import { podeJogar, pontosDaRota, RODADAS, type AbissalState } from '../../../games/abissal/game';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { Carta, CORES, Simbolo } from './Carta';
import '../festa/novos.css';
import './abissal.css';

const soma = (a: number[]) => a.reduce((s, v) => s + v, 0);

export function AbissalBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<AbissalState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const faltam = !!matchData?.some((m) => !m.name);
  const agir = !fim && eu === vez && !faltam;
  const jogando = agir && G.fase === 'jogar';
  const comprando = agir && G.fase === 'comprar';
  const [sel, setSel] = useState<number | null>(null);
  useSomAoMudar(`${G.aviso.n}-${fim}`, fim ? 'skVitoria' : 'virar');

  const mao = eu != null ? [...(G.maos[eu] ?? [])].sort((a, b) => a - b) : [];
  const alvo = sel !== null && mao.includes(sel) ? sel : null;
  const eles = ctx.playOrder.find((p) => p !== (eu ?? '0'))!;
  const meu = eu ?? '0';

  const status = fim ? (ctx.gameover.vencedores.length > 1 ? 'Empate' : `Venceu: ${nome(ctx.gameover.vencedores[0])}`)
    : eu !== vez ? `Vez de ${nome(vez)}`
      : faltam ? 'Esperando todos entrarem'
        : G.fase === 'jogar' ? 'Jogue ou descarte uma carta' : 'Compre: monte ou descarte';

  const rotas = (p: string) => (
    <section className="ab-grade" data-assento={p} aria-label={p === eu ? 'Minhas rotas' : `Rotas de ${nome(p)}`}>
      <strong className="ab-dono">{p === eu ? 'Minhas rotas' : `Rotas de ${nome(p)}`}</strong>
      {ROTAS.map((r, i) => {
        const l = G.rotas[p][i];
        return (
          <div key={r} className="ab-rota" style={{ borderTopColor: CORES[i] }} aria-label={`${r}: ${l.map((id) => valorDe(id) || 'patrocínio').join(', ') || 'vazia'}`}>
            <span className="ab-nome"><Simbolo r={i} />{r}</span>
            <span className="ab-fichas">{l.map((id) => <i key={id} style={{ background: CORES[i] }}>{valorDe(id) || '×'}</i>)}</span>
            <b>{l.length ? pontosDaRota(l) : '–'}</b>
          </div>
        );
      })}
    </section>
  );

  return (
    <Mesa titulo="Lost Cities" status={status} extra={`Rodada ${G.rodada} de ${RODADAS} · monte: ${G.monte.length}`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : vez} pontos={G.total} />
      {fim && <Placar pontos={G.total} nome={nome} />}
      {rotas(eles)}
      <section className="ab-centro" aria-label="Monte e descartes">
        <button type="button" className="ab-monte" disabled={!comprando} aria-label={`Comprar do monte, ${G.monte.length} cartas`} onClick={() => moves.comprar(-1)}>
          <b>{G.monte.length}</b><small>monte</small>
        </button>
        {G.descartes.map((pilha, i) => (
          <button key={i} type="button" className="ab-descarte" disabled={!comprando || !pilha.length || G.bloqueada === i}
            aria-label={`Descarte de ${ROTAS[i]}: ${pilha.length ? `topo ${valorDe(pilha[pilha.length - 1]) || 'patrocínio'}, ${pilha.length} cartas` : 'vazio'}`} onClick={() => moves.comprar(i)}>
            {pilha.length ? <Carta id={pilha[pilha.length - 1]} /> : <span className="ab-carta ab-vazia"><Simbolo r={i} /></span>}
            <small>{pilha.length}</small>
          </button>
        ))}
      </section>
      {rotas(meu)}
      {eu != null && !fim && (
        <>
          <section className="ab-mao" data-assento={eu} aria-label="Minha mão">
            {mao.map((id) => <Carta key={id} id={id} marcada={alvo === id} onClick={() => setSel(alvo === id ? null : id)} />)}
          </section>
          <div className="ab-acoes">
            <div className="fs-btns">
              {jogando && alvo !== null && (
                <>
                  <button type="button" className="ft-btn" disabled={!podeJogar(G.rotas[eu][rotaDe(alvo)], alvo)} onClick={() => { moves.jogar(alvo); setSel(null); }}>Jogar na rota</button>
                  <button type="button" className="ft-btn ft-btn--sec" onClick={() => { moves.descartar(alvo); setSel(null); }}>Descartar</button>
                </>
              )}
            </div>
            {jogando && alvo === null && <p className="fs-mudo">Toque em uma carta da sua mão.</p>}
          </div>
        </>
      )}
      {G.aviso.texto && !fim && <p className="fs-mudo" role="status">{G.aviso.p === eu ? 'Você' : nome(G.aviso.p)} {G.aviso.texto}.</p>}
      {!!G.historico.length && (
        <section className="ab-historico" aria-label="Rodadas encerradas">
          {G.historico.map((h, k) => (
            <p key={k}><b>Rodada {k + 1}:</b> {ctx.playOrder.map((p) => `${nome(p)} ${soma(h[p])} (${h[p].join(', ')})`).join(' · ')}</p>
          ))}
        </section>
      )}
    </Mesa>
  );
}
