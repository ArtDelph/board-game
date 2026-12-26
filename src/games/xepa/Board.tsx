import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { CARTAS, FIADO, NIVEIS, NOME_FICHA } from '../../../games/xepa/cartas';
import { descontos, LIMITE, MAX_RESERVA, META, pagamento, PAR_MINIMO, podePassar, soma, type XepaState } from '../../../games/xepa/game';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { Bem, Carta, FreguesCartao, PAPEL } from './Carta';
import '../festa/novos.css';
import './xepa.css';

/** Carta tocada: da vitrine (nivel, i) ou das reservas (nivel = -1, i). */
type Alvo = { nivel: number; i: number } | null;

export function XepaBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<XepaState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const faltam = !!matchData?.some((m) => !m.name);
  const agir = !fim && eu === vez && !faltam;
  const [sel, setSel] = useState<number[]>([]);
  const [alvo, setAlvo] = useState<Alvo>(null);
  useSomAoMudar(`${G.aviso.n}-${fim}`, fim ? 'skVitoria' : 'virar');

  const par = sel.length === 2 && sel[0] === sel[1];
  const devolvendo = agir && G.fase === 'devolver';
  const livre = agir && G.fase === 'agir';
  const idAlvo = !alvo ? null : alvo.nivel < 0 ? G.reservas[eu!]?.[alvo.i]?.id ?? null : G.vitrine[alvo.nivel][alvo.i];
  const limpar = () => { setSel([]); setAlvo(null); };

  const tocarBem = (b: number) => {
    if (devolvendo) { moves.devolver(b); return; }
    setAlvo(null);
    if (par) setSel(sel[0] === b ? [] : [b]);
    else if (!sel.includes(b)) setSel(sel.length < 3 ? [...sel, b] : sel);
    // Segundo toque na única escolhida vira par, se a pilha deixar.
    else if (sel.length === 1 && G.banca[b] >= PAR_MINIMO) setSel([b, b]);
    else setSel(sel.filter((x) => x !== b));
  };
  const tocarCarta = (nivel: number, i: number) => { setSel([]); setAlvo(alvo?.nivel === nivel && alvo.i === i ? null : { nivel, i }); };
  const cartaDe = (id: number, nivel: number, i: number) => (
    <Carta id={id} marcada={alvo?.nivel === nivel && alvo.i === i} pode={livre && !!pagamento(G, eu!, id)} onClick={() => tocarCarta(nivel, i)} />
  );

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : eu !== vez ? `Vez de ${nome(vez)}`
      : faltam ? 'Esperando todos entrarem'
        : G.fase === 'devolver' ? `Devolva ${soma(G.fichas[vez]) - LIMITE}: toque nas suas fichas` : 'Pegue fichas, reserve ou compre';

  const resumoDe = (p: string) => {
    const d = descontos(G, p);
    return (
      <div className="xp-posses">
        {[0, 1, 2, 3, 4, FIADO].map((b) => {
          const n = G.fichas[p][b], desc = b < FIADO ? d[b] : 0;
          return (
            <button key={b} type="button" className="xp-posse" style={{ background: PAPEL[b] }} disabled={!(devolvendo && p === eu && n)}
              aria-label={`${NOME_FICHA[b]}: ${n} fichas, desconto ${desc}`} onClick={() => tocarBem(b)}>
              <Bem b={b} /><b>{n}</b><small>{b < FIADO ? `-${desc}` : 'fiado'}</small>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <Mesa titulo="Splendor" status={status} extra={G.ultima && !fim ? 'Última rodada!' : `Meta: ${META} pontos`}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : vez} pontos={G.total} />
      {!fim && (
        <ul className="xp-rivais" aria-label="Adversários">
          {ctx.playOrder.filter((p) => p !== eu).map((p) => (
            <li key={p} data-assento={p}>
              <strong>{nome(p)}{G.reservas[p].length ? ` · ${G.reservas[p].length} reservada(s)` : ''}</strong>
              {resumoDe(p)}
            </li>
          ))}
        </ul>
      )}
      {fim ? <Placar pontos={G.total} nome={nome} /> : (
        <>
          <section className="xp-fregueses" aria-label="Fregueses">{G.fregueses.map((f) => <FreguesCartao key={f} id={f} />)}</section>
          <section className="xp-vitrine" aria-label="Bancas à venda">
            {[2, 1, 0].map((n) => (
              <div key={n} className="xp-linha">
                <button type="button" className="xp-monte" disabled={!livre || !G.montes[n].length || (G.reservas[eu!]?.length ?? 0) >= MAX_RESERVA}
                  aria-label={`Reservar sem ver: ${NIVEIS[n]}, ${G.montes[n].length} no monte`} onClick={() => { limpar(); moves.reservar(n, -1); }}>
                  <span>{'•'.repeat(n + 1)}</span><b>{G.montes[n].length}</b>
                </button>
                {G.vitrine[n].map((id, i) => (id === null ? <span key={i} className="xp-carta xp-vazia" /> : <div key={id}>{cartaDe(id, n, i)}</div>))}
              </div>
            ))}
          </section>
          <section className="xp-estoque" aria-label="Fichas na banca">
            {G.banca.map((q, b) => (
              <button key={b} type="button" className="xp-pilha" style={{ background: PAPEL[b] }} disabled={b === FIADO || !livre || !q}
                data-sel={sel.filter((x) => x === b).length || undefined} aria-label={`${NOME_FICHA[b]}: ${q} na banca`} onClick={() => tocarBem(b)}>
                <Bem b={b} /><b>{q}</b><small>{NOME_FICHA[b]}</small>
              </button>
            ))}
          </section>
          <div className="xp-acoes">
            {G.aviso.texto && <p className="fs-mudo" role="status">{G.aviso.p === eu ? 'Você' : nome(G.aviso.p)} {G.aviso.texto}.</p>}
            <div className="fs-btns">
              {livre && sel.length > 0 && <button type="button" className="ft-btn" onClick={() => { if (par) moves.par(sel[0]); else moves.pegar(sel); limpar(); }}>{par ? `Pegar 2 de ${NOME_FICHA[sel[0]]}` : `Pegar ${sel.length}`}</button>}
              {livre && idAlvo !== null && (
                <button type="button" className="ft-btn" disabled={!pagamento(G, eu!, idAlvo)} onClick={() => { if (alvo!.nivel < 0) moves.comprarReserva(alvo!.i); else moves.comprar(alvo!.nivel, alvo!.i); limpar(); }}>
                  Comprar {NOME_FICHA[CARTAS[idAlvo].bem]}
                </button>
              )}
              {livre && idAlvo !== null && alvo!.nivel >= 0 && G.reservas[eu!].length < MAX_RESERVA && <button type="button" className="ft-btn ft-btn--sec" onClick={() => { moves.reservar(alvo!.nivel, alvo!.i); limpar(); }}>Reservar</button>}
              {livre && podePassar(G, eu!) && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passar()}>Passar a vez</button>}
            </div>
            {livre && !sel.length && idAlvo === null && <p className="fs-mudo">Toque em até 3 fichas (duas vezes na mesma para um par) ou em uma carta.</p>}
          </div>
        </>
      )}
      {eu != null && !fim && (
        <section className="xp-eu" data-assento={eu} aria-label="Minha banca">
          <strong>Minha banca · {soma(G.fichas[eu])}/{LIMITE} fichas</strong>
          {resumoDe(eu)}
          {!!G.reservas[eu].length && (
            <div className="xp-reservas" aria-label="Minhas reservas">
              <small>Reservadas</small>
              {G.reservas[eu].map((r, k) => <div key={r.id}>{cartaDe(r.id, -1, k)}</div>)}
            </div>
          )}
          {!!G.visitas[eu].length && <div className="xp-fregueses">{G.visitas[eu].map((f) => <FreguesCartao key={f} id={f} />)}</div>}
        </section>
      )}
    </Mesa>
  );
}
