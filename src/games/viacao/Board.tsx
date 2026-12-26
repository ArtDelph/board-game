import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { coresPara, pagamento, podeOcupar, podePassar, RESERVA, type ViacaoState } from '../../../games/viacao/game';
import { BILHETES, ligadas, LIVRE, NOME_COR, nomeBilhete, PAPEL_COR, ROTAS, SIMBOLO, VALOR } from '../../../games/viacao/mapa';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { descricao, DONO, Mapa } from './Mapa';
import '../festa/novos.css';
import './viacao.css';

export function Passagem({ cor, n, onClick, disabled }: { cor: number; n?: number; onClick?: () => void; disabled?: boolean }) {
  const corpo = <><b aria-hidden="true">{SIMBOLO[cor]}</b><span>{NOME_COR[cor]}</span>{n != null && <em>×{n}</em>}</>;
  return onClick
    ? <button type="button" className="vi-carta" style={{ background: PAPEL_COR[cor] }} disabled={disabled} onClick={onClick}>{corpo}</button>
    : <span className="vi-carta" style={{ background: PAPEL_COR[cor] }}>{corpo}</span>;
}

export function ViacaoBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<ViacaoState>) {
  const nome = nomeDe(matchData);
  const fim = !!ctx.gameover;
  const vez = ctx.currentPlayer;
  const faltam = !!matchData?.some((m) => !m.name);
  const agir = !fim && eu === vez && !faltam;
  const [sel, setSel] = useState<number | null>(null);
  const [marcados, setMarcados] = useState<number[]>([]);
  useSomAoMudar(`${G.aviso.n}-${fim}`, fim ? 'skVitoria' : 'virar');

  const mao = eu != null ? G.maos[eu] : [];
  const meus = eu != null ? G.bilhetes[eu] : [];
  const oferta = eu != null ? G.ofertas[eu] : [];
  const minimo = Math.min(G.inicio ? 2 : 1, oferta.length);
  const minhas = G.donos.flatMap((d, i) => (d === eu ? [i] : []));
  const livre = agir && !G.inicio && !G.comprou && !oferta.length;
  const comprando = agir && !G.inicio && !oferta.length;
  const rota = sel != null ? ROTAS[sel] : null;
  const cores = sel != null && eu != null && G.donos[sel] === null && G.pecas[eu] >= rota!.n ? coresPara(mao, sel) : [];
  const alvos = [...meus, ...oferta].filter((i) => i >= 0).flatMap((i) => [BILHETES[i].a, BILHETES[i].b]);

  const abriveis = livre ? ROTAS.map((_, i) => i).filter((i) => podeOcupar(G, eu!, i)) : [];

  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : faltam ? 'Esperando todos entrarem'
      : eu !== vez ? `Vez de ${nome(vez)}`
        : oferta.length ? `Fique com ${minimo} ou mais bilhetes`
          : G.comprou ? 'Compre mais uma carta' : 'Compre cartas, abra uma linha ou busque bilhetes';
  const extra = G.restam !== null && !fim ? `Última volta: ${G.restam} jogada${G.restam > 1 ? 's' : ''}` : `Última volta com ${RESERVA} ônibus ou menos`;

  return (
    <Mesa titulo="Ticket to Ride" status={status} extra={extra}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : vez} pontos={G.pontos} marca={(p) => String(G.maos[p].length)} />
      <ul className="vi-frota ic-mao" aria-label="Ônibus restantes">
        {ctx.playOrder.map((p) => <li key={p}><i style={{ background: DONO[Number(p)] }}>{Number(p) + 1}</i>{nome(p)}: {G.pecas[p]} ônibus</li>)}
      </ul>
      {fim && G.resultado && (
        <>
          <Placar pontos={G.pontos} nome={nome} />
          <section className="fs-cartao vi-resumo" aria-label="Como foi a pontuação">
            {ctx.playOrder.map((p) => {
              const r = G.resultado![p];
              return (
                <div key={p}>
                  <strong>{nome(p)}: linhas {r.rotas}{r.bonus ? `, bônus +${r.bonus}` : ''}</strong>
                  <ul>{r.bilhetes.map((b) => <li key={b.id} data-ok={b.ok}>{nomeBilhete(b.id)} <b>{b.ok ? '+' : '−'}{BILHETES[b.id].v}</b></li>)}</ul>
                </div>
              );
            })}
          </section>
        </>
      )}
      {!fim && !!oferta.length && (
        <section className="fs-cartao vi-oferta" aria-label="Escolha de bilhetes">
          <div className="vi-fila">
            {oferta.map((id, i) => (
              <button key={id} type="button" className="vi-bilhete" aria-pressed={marcados.includes(i)} onClick={() => setMarcados(marcados.includes(i) ? marcados.filter((x) => x !== i) : [...marcados, i])}>
                {nomeBilhete(id)}<b>{BILHETES[id].v}</b>
              </button>
            ))}
          </div>
          {agir
            ? <button type="button" className="ft-btn" disabled={marcados.filter((i) => i < oferta.length).length < minimo} onClick={() => { moves.ficar(marcados.filter((i) => i < oferta.length)); setMarcados([]); }}>Ficar com os marcados</button>
            : <p className="fs-mudo">Você escolhe na sua vez.</p>}
        </section>
      )}
      <Mapa donos={G.donos} sel={sel} onSel={setSel} alvos={alvos} />
      {!fim && (
        <div className="vi-linha" role="status">
          {!!abriveis.length && (
            <select className="vi-lista" aria-label="Linhas que dá para abrir" value={sel != null && abriveis.includes(sel) ? sel : ''} onChange={(e) => setSel(e.target.value === '' ? null : Number(e.target.value))}>
              <option value="">Linhas que dá para abrir ({abriveis.length})</option>
              {abriveis.map((i) => <option key={i} value={i}>{descricao(i)}</option>)}
            </select>
          )}
          {rota ? (
            <>
              <p><strong>{descricao(sel!)}</strong> · vale {VALOR[rota.n]}{G.donos[sel!] !== null && ` · de ${nome(G.donos[sel!]!)}`}</p>
              {livre && G.donos[sel!] === null && (cores.length
                ? <div className="fs-btns">{cores.map((c) => {
                  const paga = pagamento(mao, sel!, c)!, curingas = paga.filter((x) => x === LIVRE).length;
                  return <button key={c} type="button" className="ft-btn" onClick={() => { moves.ocupar(sel, c); setSel(null); }}>Abrir com {c === LIVRE ? `${rota.n} passe livre` : `${rota.n - curingas} ${NOME_COR[c]}${curingas ? ` + ${curingas} livre` : ''}`}</button>;
                })}</div>
                : <p className="fs-mudo">Faltam cartas ou ônibus para esta linha.</p>)}
            </>
          ) : <p className="fs-mudo">Toque numa linha do mapa para ver o custo.</p>}
        </div>
      )}
      {!fim && (
        <section className="vi-fila" aria-label="Vitrine e monte">
          {G.vitrine.map((c, i) => <Passagem key={i} cor={c} disabled={!comprando || (G.comprou && c === LIVRE)} onClick={() => moves.comprar(i)} />)}
          <button type="button" className="vi-carta vi-monte" disabled={!comprando || (!G.monte.length && !G.descarte.length)} onClick={() => moves.comprar(-1)}><b>{G.monte.length}</b><span>monte</span></button>
        </section>
      )}
      {!fim && agir && (
        <div className="fs-btns">
          {livre && <button type="button" className="ft-btn ft-btn--sec" disabled={!G.monteBilhetes.length} onClick={() => moves.pedirBilhetes()}>Buscar bilhetes ({G.monteBilhetes.length})</button>}
          {!oferta.length && podePassar(G, vez) && <button type="button" className="ft-btn" onClick={() => moves.passar()}>Passar a vez</button>}
        </div>
      )}
      {eu != null && !fim && (
        <section className="vi-eu" aria-label="Minhas cartas e bilhetes">
          <div className="vi-fila">{NOME_COR.map((_, c) => [c, mao.filter((x) => x === c).length]).filter(([, n]) => n).map(([c, n]) => <Passagem key={c} cor={c} n={n} />)}</div>
          <ul className="vi-meus">
            {meus.map((id) => {
              const ok = ligadas(BILHETES[id].a, BILHETES[id].b, minhas);
              return <li key={id} data-ok={ok || undefined}>{ok ? '✓ ' : ''}{nomeBilhete(id)} <b>{BILHETES[id].v}</b></li>;
            })}
          </ul>
        </section>
      )}
    </Mesa>
  );
}
