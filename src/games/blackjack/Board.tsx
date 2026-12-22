import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { total, natural, podeDobrar, podeDividir, type BlackjackState, type Mao } from '../../../games/blackjack/game';
import { Carta, type Naipe, type Valor } from '../baralho/Carta';
import './blackjack.css';

const cartaDe = (c: string) => { const [n, v] = c.split('_'); return { naipe: n as Naipe, valor: v as Valor }; };
const ROT: Record<string, string> = { blackjack: 'Blackjack 3:2', ganha: 'Ganhou', perde: 'Perdeu', empate: 'Empate', estourou: 'Estourou' };

export function BlackjackBoard({ G, ctx, moves, playerID, matchData }: BoardProps<BlackjackState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const [val, setVal] = useState(0);
  const eu = playerID ?? '';
  const sou = ctx.playOrder.includes(eu);
  const ativo = G.ativos.includes(eu);
  const minhaVez = G.fase === 'jogando' && G.vez === eu;
  const mh: Mao | undefined = minhaVez ? G.maos[eu]?.[G.vezMao] : undefined;
  const fichas = G.fichas[eu] ?? 0;
  const tot = (cs: string[]) => (cs.includes('x') ? '?' : String(total(cs)));

  const Maos = ({ p }: { p: string }) => (
    <div className="bj-maos">
      {(G.maos[p] ?? []).map((h, i) => (
        <div key={i} className={`bj-mao ${G.fase === 'jogando' && G.vez === p && G.vezMao === i ? 'ativa' : ''}`}>
          <div className="bj-leque">{h.c.map((c, k) => (c === 'x' ? <Carta key={k} verso /> : <Carta key={k} {...cartaDe(c)} />))}</div>
          <span>{total(h.c)}{total(h.c) > 21 ? ' (estourou)' : natural(h) ? ' (blackjack)' : ''} · aposta {h.b}</span>
          {h.res && <span className={`bj-tag ${h.delta! > 0 ? 'bom' : h.delta! < 0 ? 'ruim' : ''}`}>{ROT[h.res]} {h.delta! > 0 ? '+' : ''}{h.delta}</span>}
        </div>
      ))}
    </div>
  );
  const Cx = ({ p }: { p: string }) => (
    <div data-assento={p} className={`bj-cx ${p === eu ? 'eu' : ''} ${G.vez === p ? 'vez' : ''}`}>
      <span className="bj-nome">{nome(p)}{p === eu ? ' (você)' : ''}</span>
      <span className="bj-fichas">Fichas: {G.fichas[p]}{G.fase === 'apostas' && G.ativos.includes(p) ? (G.aposta[p] > 0 ? ' · apostou' : ' · apostando...') : ''}{!G.ativos.includes(p) ? ' · fora' : ''}</span>
      <Maos p={p} />
    </div>
  );

  const status = G.fase === 'apostas' ? (ativo && !G.aposta[eu] ? 'Faça sua aposta' : 'Aguardando apostas')
    : G.fase === 'jogando' ? (minhaVez ? 'Sua vez' : `Vez de ${nome(G.vez)}`) : 'Fim da rodada';
  const outros = ctx.playOrder.filter((p) => p !== eu);
  const add = (n: number) => setVal((v) => Math.min(fichas, v + n));

  return (
    <div className="bj">
      <div className="bj-topo">
        <b>{status}</b>
        <small>Rodada {G.rodada}{G.rodadasMax ? `/${G.rodadasMax}` : ''} · aposta mínima {G.minAposta} · sapato: {G.sapatoN} cartas</small>
      </div>
      <div className="bj-banca">
        <div className="bj-cx">
          <span className="bj-nome">Banca</span>
          {G.banca.length > 0 && (
            <div className="bj-mao">
              <div className="bj-leque">{G.banca.map((c, k) => (c === 'x' ? <Carta key={k} verso /> : <Carta key={k} {...cartaDe(c)} />))}</div>
              <span>{tot(G.banca)}</span>
            </div>
          )}
        </div>
      </div>
      {outros.length > 0 && <div className="bj-mesa">{outros.map((p) => <Cx key={p} p={p} />)}</div>}
      {sou && <div className="bj-mesa"><Cx p={eu} /></div>}
      <div className="bj-base">
        {G.fase === 'apostas' && ativo && !G.aposta[eu] && (
          <div className="bj-aposta">
            {[G.minAposta, 50, 100, 500].map((n, i) => <button key={i} className="bj-btn ghost" title={`Somar ${n} fichas`} onClick={() => add(n)}>+{n}</button>)}
            <button className="bj-btn ghost" title="Todas as fichas" onClick={() => setVal(fichas)}>Tudo</button>
            <button className="bj-btn ghost" title="Zerar a aposta" onClick={() => setVal(0)}>Limpar</button>
            <b>{val}</b>
            <button className="bj-btn alt" title="Confirmar a aposta" disabled={val < G.minAposta || val > fichas} onClick={() => { moves.apostar(val); setVal(0); }}>Apostar</button>
          </div>
        )}
        {mh && (
          <>
            <button className="bj-btn" title="Pedir: recebe mais uma carta" onClick={() => moves.pedir()}>＋ Pedir</button>
            <button className="bj-btn" title="Parar: mantém a mão como está" onClick={() => moves.parar()}>■ Parar</button>
            <button className="bj-btn" title="Dobrar: dobra a aposta e recebe só 1 carta" disabled={!podeDobrar(G, eu, mh)} onClick={() => moves.dobrar()}>×2 Dobrar</button>
            <button className="bj-btn" title="Dividir: 2 cartas iguais viram 2 mãos" disabled={!podeDividir(G, eu)} onClick={() => moves.dividir()}>⇔ Dividir</button>
          </>
        )}
        {G.fase === 'fim' && sou && <button className="bj-btn alt" title="Começa nova rodada de apostas" onClick={() => moves.proxima()}>Próxima rodada</button>}
        {sou && <button className="bj-btn ghost" title="Encerra a partida e mostra o resultado" onClick={() => { if (window.confirm('Encerrar a partida?')) moves.encerrar(); }}>Encerrar</button>}
      </div>
    </div>
  );
}
