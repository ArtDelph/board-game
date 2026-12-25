import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { total, natural, podeDobrar, podeDividir, type BlackjackState, type Mao } from '../../../games/blackjack/game';
import { faceDe } from '../baralho/Carta';
import { CartaMesa, Mini } from '../baralho/CartaMesa';
import { Assento, Eu, Mesa, nomeDe } from '../baralho/Mesa';
import './blackjack.css';

const ROT: Record<string, string> = { blackjack: 'Blackjack 3:2', ganha: 'Ganhou', perde: 'Perdeu', empate: 'Empate', estourou: 'Estourou' };
const sinal = (d = 0) => (d > 0 ? `+${d}` : `${d}`);
const Resultado = ({ h }: { h: Mao }) => (h.res ? <span className="bj-tag" data-r={h.delta! > 0 ? 'bom' : h.delta! < 0 ? 'ruim' : undefined}>{ROT[h.res]} {sinal(h.delta)}</span> : null);
const soma = (h: Mao) => `${total(h.c)}${total(h.c) > 21 ? ' (estourou)' : natural(h) ? ' (blackjack)' : ''}`;

export function BlackjackBoard({ G, ctx, moves, playerID, matchData }: BoardProps<BlackjackState>) {
  const nome = nomeDe(matchData);
  const [val, setVal] = useState(0);
  const eu = playerID ?? '';
  const sou = ctx.playOrder.includes(eu);
  const ativo = G.ativos.includes(eu);
  const minhaVez = !ctx.gameover && G.fase === 'jogando' && G.vez === eu;
  const mh: Mao | undefined = minhaVez ? G.maos[eu]?.[G.vezMao] : undefined;
  const fichas = G.fichas[eu] ?? 0;
  const apostando = !ctx.gameover && G.fase === 'apostas' && ativo && !G.aposta[eu];
  const outros = ctx.playOrder.filter((p) => p !== eu);
  const faltam = G.ativos.filter((p) => !G.aposta[p]);
  const add = (n: number) => setVal((v) => Math.min(fichas, v + n));

  const status = ctx.gameover ? `Fim de jogo: ${nome(ctx.gameover.winner)} terminou com mais fichas`
    : G.fase === 'apostas' ? (apostando ? 'Escolha as fichas e confirme a aposta' : `Aguardando: ${faltam.map(nome).join(', ')}`)
    : G.fase === 'jogando' ? (minhaVez ? `Sua vez${G.maos[eu].length > 1 ? ` (mão ${G.vezMao + 1} de ${G.maos[eu].length})` : ''}: peça carta ou pare${mh ? ` com ${total(mh.c)}` : ''}` : `Vez de ${nome(G.vez)}`)
    : total(G.banca) > 21 ? `A banca estourou com ${total(G.banca)}` : `Fim da rodada: a banca fez ${total(G.banca)}`;

  return (
    <Mesa classe="bj" titulo="Blackjack" status={status} minha={minhaVez || apostando}
      info={<><span>Rodada {G.rodada}{G.rodadasMax ? `/${G.rodadasMax}` : ''}</span><span>Mínimo {G.minAposta}</span><span>Sapato: {G.sapatoN}</span></>}
      nAdv={outros.length}
      adv={outros.length > 0 && outros.map((p) => (
        <Assento key={p} p={p} nome={nome(p)} vez={G.fase === 'jogando' && G.vez === p} fora={!G.ativos.includes(p)}
          sub={<><b>{G.fichas[p]}</b> fichas{!G.ativos.includes(p) ? ' · fora' : ''}</>}>
          {G.fase === 'apostas' && G.ativos.includes(p) && <span>{G.aposta[p] > 0 ? 'apostou' : 'apostando…'}</span>}
          {(G.maos[p] ?? []).map((h, i) => (
            <span key={i} className="bj-alheia" data-ativa={(G.fase === 'jogando' && G.vez === p && G.vezMao === i) || undefined}>
              <span className="bj-minis">{h.c.map((c, k) => <Mini key={k} face={faceDe(c)} />)}</span>
              <span><b>{soma(h)}</b> · {h.b}</span><Resultado h={h} />
            </span>
          ))}
        </Assento>
      ))}
      centro={(
        <div className="mb-papel bj-banca">
          <b>Banca</b>
          <div className="bj-leque" data-pilha="monte">
            {G.banca.length ? G.banca.map((c, k) => <CartaMesa key={`${G.rodada}-${k}`} face={faceDe(c)} vira atraso={k * 60} />) : <><span className="mb-vaga" /><span className="mb-vaga" /></>}
          </div>
          {G.banca.length > 0 && <span>{G.banca.includes('x') ? `Mostra ${total(G.banca)}` : `Total ${total(G.banca)}`}</span>}
        </div>
      )}
      mao={sou && (
        <div className="bj-eu">
          <div className="bj-dados"><Eu p={eu} nome={nome(eu)} vez={minhaVez || apostando} /><span>Fichas <b>{fichas}</b>{!ativo && ' · fora da rodada'}</span></div>
          <div className="bj-maos">
            {(G.maos[eu] ?? []).map((h, i) => (
              <div key={i} className="bj-mao" data-ativa={(minhaVez && G.vezMao === i) || undefined}>
                <div className="bj-leque">{h.c.map((c, k) => <CartaMesa key={`${G.rodada}-${k}`} face={faceDe(c)} de=".bj-banca" atraso={k * 60} />)}</div>
                <span><b className="bj-soma">{soma(h)}</b> · aposta {h.b}</span>
                <Resultado h={h} />
              </div>
            ))}
          </div>
        </div>
      )}
      base={(
        <>
          {apostando && (
            <>
              <div className="bj-fichas">
                {[...new Set([G.minAposta, 50, 100, 500])].map((n) => <button key={n} type="button" className="mb-btn mb-btn--papel" title={`Somar ${n} fichas`} disabled={val >= fichas} onClick={() => add(n)}>+{n}</button>)}
                <button type="button" className="mb-btn mb-btn--papel" title="Todas as fichas" onClick={() => setVal(fichas)}>Tudo</button>
              </div>
              <button type="button" className="mb-btn mb-btn--papel" title="Zerar a aposta" disabled={!val} onClick={() => setVal(0)}>Limpar</button>
              <button type="button" className="mb-btn mb-btn--jogar" title="Confirmar a aposta" disabled={val < G.minAposta || val > fichas} onClick={() => { moves.apostar(val); setVal(0); }}>Apostar {val}</button>
            </>
          )}
          {mh && (
            <>
              <button type="button" className="mb-btn mb-btn--jogar" title="Recebe mais uma carta" onClick={() => moves.pedir()}>Pedir</button>
              <button type="button" className="mb-btn" title="Mantém a mão como está" onClick={() => moves.parar()}>Parar</button>
              {podeDobrar(G, eu, mh) && <button type="button" className="mb-btn mb-btn--ouro" title="Dobra a aposta e recebe só 1 carta" onClick={() => moves.dobrar()}>Dobrar</button>}
              {podeDividir(G, eu) && <button type="button" className="mb-btn mb-btn--ouro" title="2 cartas iguais viram 2 mãos" onClick={() => moves.dividir()}>Dividir</button>}
            </>
          )}
          {G.fase === 'fim' && sou && !ctx.gameover && <button type="button" className="mb-btn mb-btn--jogar" title="Começa nova rodada de apostas" onClick={() => moves.proxima()}>Próxima rodada</button>}
          {sou && !mh && !ctx.gameover && <button type="button" className="mb-btn mb-btn--sair" title="Encerra a partida e mostra o resultado" onClick={() => { if (window.confirm('Encerrar a partida?')) moves.encerrar(); }}>Encerrar</button>}
        </>
      )} />
  );
}
