import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { Carta } from '../baralho/Carta';
import { PROXIMO_VALOR, ORDEM, forca, timeDe, valorManilha, FIXAS, type CartaTruco, type TrucoState } from '../../../games/truco/game';
import './truco.css';

const NOME_VALOR: Record<string, string> = { '1': 'A', jack: 'J', queen: 'Q', king: 'K' };
const rotulo = (v: string) => NOME_VALOR[v] ?? v;
const GRITO: Record<number, string> = { 3: 'Truco!', 6: 'Seis!', 9: 'Nove!', 12: 'Doze!' };

export function TrucoBoard({ G, ctx, moves, playerID, matchData }: BoardProps<TrucoState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? undefined;
  const meuTime = eu !== undefined ? timeDe(G, eu) : -1;
  const minhaVez = !!eu && G.vez === eu && G.etapa === 'jogo' && !G.pedido;
  const [sel, setSel] = useState<number | null>(null);
  const minhaMao = eu ? G.maos[eu] ?? [] : [];
  const selecionada = sel !== null && sel < minhaMao.length ? sel : null;
  const vencedor = (ctx.gameover as { vencedores?: string[] } | undefined)?.vencedores;

  const nTimes = G.n === 4 ? 2 : G.n;
  const nomeTime = (t: number) => ctx.playOrder.filter((p) => timeDe(G, p) === t).map(nome).join(' & ');
  const outros = ctx.playOrder.filter((p) => p !== eu);

  const respondendo = !!G.pedido && meuTime >= 0 && meuTime !== G.pedido.de && G.etapa === 'jogo';
  const podeTruco = minhaVez && !G.semTruco && G.valor < 12 && (G.donoAumento === null || G.donoAumento === meuTime);
  const podeAumentar = respondendo && G.pedido!.valor < 12;
  const onzeMeu = G.etapa === 'onze' && meuTime === G.onzeTime;

  const status = vencedor ? `Fim de jogo: ${nomeTime(timeDe(G, vencedor[0]))} venceu!`
    : G.etapa === 'fim' ? (G.resultado ? `${nomeTime(G.resultado.time)} ganha ${G.resultado.valor} ponto(s)${G.resultado.motivo === 'correu' ? ' (adversário correu)' : G.resultado.motivo === 'onze' ? ' (correram da mão de onze)' : ''}` : '')
    : G.etapa === 'onze' ? (onzeMeu ? 'Mão de onze: jogar valendo 3 ou correr?' : `${nomeTime(G.onzeTime!)} decide a mão de onze…`)
    : G.pedido ? (respondendo ? `${GRITO[G.pedido.valor]} ${nome(G.pedido.por)} pediu ${G.pedido.valor}. Responda!` : `${nome(G.pedido.por)} pediu ${GRITO[G.pedido.valor]} Aguardando resposta…`)
    : minhaVez ? 'Sua vez de jogar' : `${nome(G.vez)} está jogando…`;

  const jogar = (coberta: boolean) => {
    if (selecionada === null) return;
    moves.jogar(selecionada, coberta);
    setSel(null);
  };
  const jogadaDe = (p: string) => G.mesa.find((j) => j.p === p);
  const ehManilha = (c: CartaTruco) => forca(c, G.vira, G.modo) >= 100;

  return (
    <div className="tr-mesa" data-jogadores={G.n}>
      <header className="tr-topo">
        <h2>Truco Paulista</h2>
        <p className="tr-status" role="status" aria-live="polite" data-minha={minhaVez || respondendo || onzeMeu || undefined}>{status}</p>
        <div className="tr-placar">
          {Array.from({ length: nTimes }, (_, t) => (
            <div key={t} className="tr-time" data-meu={t === meuTime || undefined}>
              <span className="tr-time__nome">{t === meuTime ? 'Nós' : nomeTime(t)}</span>
              <strong>{G.pontos[t]}</strong>
            </div>
          ))}
          <div className="tr-time tr-time--valor"><span className="tr-time__nome">Mão vale</span><strong>{G.valor}</strong></div>
        </div>
      </header>

      <section className="tr-adv">
        {outros.map((p) => (
          <div key={p} data-assento={p} className="tr-assento" data-vez={(G.vez === p && G.etapa === 'jogo') || undefined} data-parceiro={timeDe(G, p) === meuTime || undefined}>
            <span className="tr-assento__nome">{nome(p)}</span>
            <div className="tr-leque">{(G.maos[p] ?? []).map((_, i) => <Carta key={i} verso style={{ marginLeft: i ? -18 : 0 }} />)}</div>
          </div>
        ))}
      </section>

      <section className="tr-centro">
        <div className="tr-vira">
          {G.modo === 'virada' && G.vira ? (
            <>
              <Carta naipe={G.vira.naipe} valor={G.vira.valor} />
              <span>Vira · Manilha: {rotulo(valorManilha(G.vira))}</span>
            </>
          ) : (
            <>
              <div className="tr-fixas">{FIXAS.map((c) => <Carta key={c.naipe} naipe={c.naipe} valor={c.valor} style={{ marginLeft: -10 }} />)}</div>
              <span>Manilhas fixas</span>
            </>
          )}
        </div>
        <div className="tr-jogadas">
          {ctx.playOrder.map((p) => {
            const j = jogadaDe(p);
            return (
              <div key={p} className="tr-jogada">
                {j ? (j.coberta || !j.carta ? <Carta verso titulo="Carta coberta" /> : <Carta naipe={j.carta.naipe} valor={j.carta.valor} />) : <div className="tr-vazio" />}
                <span>{p === eu ? 'Você' : nome(p)}{j?.coberta ? ' (coberta)' : ''}</span>
              </div>
            );
          })}
        </div>
        <div className="tr-rodadas" aria-label="Rodadas">
          {[0, 1, 2].map((i) => {
            const r = G.rodadas[i];
            return <span key={i} className="tr-rodada" data-r={r === undefined ? 'x' : r === -1 ? 'e' : r === meuTime ? 'n' : 'a'}>{r === undefined ? i + 1 : r === -1 ? 'E' : nTimes === 2 ? (r === meuTime ? 'N' : 'A') : 'V'}</span>;
          })}
        </div>
      </section>

      <section className="tr-eu">
        {eu && (
          <>
            <span className="tr-assento__nome" data-vez={minhaVez || undefined}>{nome(eu)}</span>
            <div className="tr-mao">
              {minhaMao.map((c, i) => c && (
                <div key={`${c.naipe}${c.valor}`} className="tr-mao__carta">
                  <Carta naipe={c.naipe} valor={c.valor} selecionada={selecionada === i} onClick={() => setSel(selecionada === i ? null : i)} className={ehManilha(c) ? 'tr-manilha' : ''} />
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <footer className="tr-base">
        {!vencedor && eu && (
          <div className="tr-acoes">
            {minhaVez && <button className="tr-btn" disabled={selecionada === null} onClick={() => jogar(false)}>Jogar carta</button>}
            {minhaVez && G.rodadas.length >= 1 && <button className="tr-btn tr-btn--sec" disabled={selecionada === null} onClick={() => jogar(true)} title="Carta virada: perde de qualquer carta aberta">Jogar coberta</button>}
            {podeTruco && <button className="tr-btn tr-btn--grito" onClick={() => moves.truco()}>{GRITO[PROXIMO_VALOR[G.valor]]}</button>}
            {respondendo && <button className="tr-btn" onClick={() => moves.aceitar()}>Aceitar ({G.pedido!.valor})</button>}
            {respondendo && <button className="tr-btn tr-btn--perigo" onClick={() => moves.correr()}>Correr</button>}
            {podeAumentar && <button className="tr-btn tr-btn--grito" onClick={() => moves.aumentar()}>{GRITO[PROXIMO_VALOR[G.pedido!.valor]]}</button>}
            {onzeMeu && <button className="tr-btn" onClick={() => moves.aceitarOnze()}>Jogar (vale 3)</button>}
            {onzeMeu && <button className="tr-btn tr-btn--perigo" onClick={() => moves.correrOnze()}>Correr</button>}
            {G.etapa === 'fim' && <button className="tr-btn" onClick={() => moves.continuar()}>Próxima mão</button>}
          </div>
        )}
        <p className="tr-dica">Ordem: {ORDEM.map(rotulo).join(' < ')} · manilhas por cima</p>
      </footer>
    </div>
  );
}
