import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { CORES, ehPedido, muda, NA_MAO, pedido } from '../../../games/meio/cartas';
import { canteiroDe, donos, type Lado, type MeioState } from '../../../games/meio/game';
import { Assentos, Mesa, nomeDe, Placar, useSomAoMudar } from '../festa/Mesa';
import { Carta, rotulo } from './Carta';
import './meio.css';

export function MeioBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<MeioState>) {
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<string | null>(null);
  const ordem = ctx.playOrder;
  const n = ordem.length;
  const fim = !!ctx.gameover;
  const faltam = matchData?.some((m) => !m.name);
  const i = eu == null ? -1 : ordem.indexOf(eu);
  const minha = i >= 0 ? G.escolhas[eu!] : undefined;
  const mao = i >= 0 ? G.maos[eu!] : [];
  const carta = sel && mao.includes(sel) ? sel : null;
  useSomAoMudar(`${G.turno}-${fim}`, fim ? 'skVitoria' : 'virar');

  const faltaJogar = ordem.filter((p) => !G.escolhas[p]).length;
  const status = fim ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : faltam ? 'Esperando todos entrarem'
    : i < 0 || minha ? `Faltam ${faltaJogar} escolher`
    : carta ? 'Escolha o lado' : 'Escolha uma carta';

  const lados = i < 0 ? [] : (['e', 'd'] as Lado[]).map((l) => ({ l, k: canteiroDe(i, l, n), vizinho: ordem[(i + (l === 'd' ? 1 : n - 1)) % n] }));
  const outros = ordem.map((_, k) => k).filter((k) => !lados.some((x) => x.k === k));

  const canteiro = (k: number, titulo: string) => {
    const z = G.canteiros[k];
    const mudas = z.filter((x) => !ehPedido(x.carta)).map((x) => ({ ...x, ...muda(x.carta) })).sort((a, b) => a.c - b.c || a.v - b.v);
    const pedidos = z.filter((x) => ehPedido(x.carta));
    const novo = (c: string) => G.ultimas.includes(c) || undefined;
    return (
      <section key={k} className="mm-canteiro" aria-label={titulo}>
        <h3>{titulo}</h3>
        <p className="mm-conta">{mudas.length} {mudas.length === 1 ? 'muda' : 'mudas'} · soma {mudas.reduce((s, m) => s + m.v, 0)}</p>
        <ul className="mm-mudas">
          {mudas.map((m) => (
            <motion.li key={m.carta} data-cor={m.c} data-novo={novo(m.carta)} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} aria-label={rotulo(m.carta)}>
              <span aria-hidden="true">{CORES[m.c].simbolo}{m.v}</span>
            </motion.li>
          ))}
        </ul>
        <ul className="mm-pedidos">
          {pedidos.map((x) => {
            const d = pedido(x.carta);
            const r = G.resultado?.find((y) => y.carta === x.carta);
            return (
              <li key={x.carta} data-novo={novo(x.carta)} data-ok={r ? r.cumpriu : undefined}>
                <b>{r ? (r.cumpriu ? `+${d.pontos}` : '✗') : d.pontos}</b>
                <span><strong>{d.nome}</strong><small>{d.texto}</small></span>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  const plantar = (l: Lado) => { if (carta) { moves.plantar(carta, l); setSel(null); } };

  return (
    <Mesa titulo="Meio a Meio" status={status} extra={fim ? 'Pedidos conferidos em cada canteiro' : `Carta ${G.turno} de ${NA_MAO}`}>
      <Assentos ids={ordem} nome={nome} eu={eu} pontos={fim ? G.pontos : undefined} marca={(p) => (!fim && G.escolhas[p] ? '✓' : null)} />
      {fim && <Placar pontos={G.pontos} nome={nome} />}
      {lados.length > 0 && (
        <div className="mm-meus">
          {lados.map((x) => canteiro(x.k, `${x.l === 'e' ? '← Esquerda' : 'Direita →'} · com ${nome(x.vizinho)}`))}
        </div>
      )}
      {i >= 0 && !fim && (
        <section className="mm-base" aria-label="Sua mão">
          <div className="mm-acoes">
            {minha && minha !== true ? (
              <p>Plantada à {minha.lado === 'e' ? 'esquerda' : 'direita'}: {rotulo(minha.carta)}</p>
            ) : (
              lados.map((x) => (
                <button key={x.l} type="button" className="ft-btn" disabled={!carta || faltam} onClick={() => plantar(x.l)}>
                  {x.l === 'e' ? '← Esquerda' : 'Direita →'} ({nome(x.vizinho)})
                </button>
              ))
            )}
          </div>
          <div className="mm-mao">
            {mao.map((c) => (
              <button key={c} type="button" aria-pressed={c === carta || (!!minha && minha !== true && minha.carta === c)} aria-label={rotulo(c)} disabled={!!minha} onClick={() => setSel(c === carta ? null : c)}>
                <Carta id={c} />
              </button>
            ))}
          </div>
        </section>
      )}
      {outros.length > 0 && (
        <div className="mm-outros">
          {outros.map((k) => canteiro(k, donos(k, ordem).map(nome).join(' e ')))}
        </div>
      )}
    </Mesa>
  );
}
