import { useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { analisar, anexo, equipe, tipoCanastra, type BuracoState, type Carta as C } from '../../../games/buraco/game';
import { Carta, type Valor } from '../baralho/Carta';
import './buraco.css';

const NOMES_V: Record<number, Valor> = { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'jack', 12: 'queen', 13: 'king' };
const ORD_N = { club: 0, diamond: 1, heart: 2, spade: 3, '': 4 } as const;
const ROTULO = { real: 'Real', limpa: 'Limpa', suja: 'Suja' };

function Cart({ c, ...p }: { c: C; selecionada?: boolean; onClick?: () => void }) {
  if (c.v < 0) return <Carta verso />;
  return c.v === 0 ? <Carta valor="joker_red" {...p} /> : <Carta naipe={c.n as 'club'} valor={NOMES_V[c.v]} {...p} />;
}

export function BuracoBoard({ G, ctx, moves, playerID, matchData, isActive }: BoardProps<BuracoState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? null;
  const [sel, setSel] = useState<number[]>([]);
  const minhaVez = !!eu && isActive && ctx.currentPlayer === eu;
  const t = eu ? equipe(eu) : 0;
  const mao = useMemo(() => [...(eu ? G.maos[eu] ?? [] : [])].sort((a, b) => ORD_N[a.n] - ORD_N[b.n] || a.v - b.v), [G.maos, eu]);
  const selCartas = sel.map((i) => mao.find((c) => c.id === i)).filter(Boolean) as C[];
  const valida = selCartas.length >= 3 && analisar(selCartas).ok;
  const alternar = (id: number) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const jogar = (f: () => void) => { f(); setSel([]); };
  const etapa = G.etapa;
  const adversarios = ctx.playOrder.filter((p) => p !== eu);
  const lixoTopo = G.lixo[G.lixo.length - 1];
  const fimMao = etapa === 'fimMao';

  const status = fimMao ? 'Fim da rodada'
    : minhaVez ? (etapa === 'comprar' ? 'Sua vez: compre do monte ou pegue o lixo' : 'Baixe jogos e descarte 1 carta')
      : `Vez de ${nome(ctx.currentPlayer)}`;

  const rotuloEq = (e: number) => (eu ? (e === t ? 'Nós' : 'Eles') : `Equipe ${e + 1}`);
  const jogosDe = (e: number) => (
    <div className="bu-jogos">
      <h4>{e === t && eu ? 'Jogos da sua dupla' : eu ? 'Jogos dos adversários' : `Jogos da equipe ${e + 1}`}</h4>
      <div className="bu-fila">
        {G.jogos[e].length === 0 && <span className="bu-log">nenhum jogo ainda</span>}
        {G.jogos[e].map((j, i) => {
          const k = tipoCanastra(j);
          const meu = e === t && !!eu;
          const ok = meu && minhaVez && etapa === 'jogar' && selCartas.length > 0 && !!anexo(j, selCartas);
          return (
            <div key={i} className="bu-jogo bu-sel" data-ok={ok || undefined} data-canastra={k || undefined}
              title={ok ? 'Juntar as cartas selecionadas' : undefined}
              onClick={ok ? () => jogar(() => moves.anexar(i, sel)) : undefined}>
              {k && <span className="bu-tag">{ROTULO[k]}</span>}
              {j.cartas.map((c) => <Cart key={c.id} c={c} />)}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="bu-mesa">
      <div className="bu-topo">
        <div className="bu-status" data-minha={minhaVez || undefined}>{status}</div>
        <div className="bu-placar">
          {[0, 1].map((e) => <span key={e}>{rotuloEq(e)}: <b>{G.pontos[e]}</b></span>)}
          <span>Meta {G.meta} · Rodada {G.mao}</span>
        </div>
      </div>

      <div className="bu-adv">
        {adversarios.map((p) => (
          <div key={p} data-assento={p} className="bu-card bu-assento" data-vez={ctx.currentPlayer === p || undefined}>
            <div style={{ ['--cw' as string]: '30px' }}><Carta verso /></div>
            <div><b>{nome(p)}</b><small>{G.maos[p]?.length ?? 0} cartas{eu && equipe(p) === t ? ' · parceiro' : ''}</small></div>
          </div>
        ))}
      </div>

      <div className="bu-centro">
        <div className="bu-pilhas" style={{ ['--cw' as string]: '56px' }}>
          <div className="bu-pilha">
            <Carta verso onClick={minhaVez && etapa === 'comprar' && !fimMao ? () => jogar(() => moves.comprar()) : undefined} titulo="Comprar do monte" />
            Monte ({G.monte.length})
          </div>
          <div className="bu-pilha">
            {lixoTopo ? <Cart c={lixoTopo} /> : <div style={{ width: 56, aspectRatio: '2.5/3.5', border: '2px dashed #f7f0df', borderRadius: 6 }} />}
            Lixo ({G.lixo.length})
          </div>
          <div className="bu-mortos">
            {[0, 1].map((e) => <span key={e}>Morto {rotuloEq(e)}: {G.mortoTomado[e] ? 'pego' : 'disponível'}</span>)}
          </div>
        </div>
        {eu ? <>{jogosDe(t)}{jogosDe(1 - t)}</> : <>{jogosDe(0)}{jogosDe(1)}</>}
      </div>

      {fimMao && G.resumo && (
        <div className="bu-card bu-fim">
          <b>{G.bateu === null ? 'Monte acabou' : `${rotuloEq(G.bateu)} bateu`}</b>
          <table>
            <thead><tr><th /><th>{rotuloEq(0)}</th><th>{rotuloEq(1)}</th></tr></thead>
            <tbody>
              {([['baixado', 'Cartas baixadas', 1], ['canastras', 'Canastras', 1], ['bate', 'Bater', 1], ['mao', 'Cartas na mão', -1], ['morto', 'Morto não pego', -1], ['total', 'Total da rodada', 1]] as const).map(([k, rot, s]) => (
                <tr key={k}><td>{rot}</td>{G.resumo!.map((r, e) => <td key={e}>{s * r[k]}</td>)}</tr>
              ))}
            </tbody>
          </table>
          <button className="bu-btn pri" disabled={!minhaVez} onClick={() => moves.proximaMao()}>Próxima rodada</button>
        </div>
      )}

      {eu && !fimMao && (
        <div className="bu-eu">
          <div className="bu-base">
            <button className="bu-btn" disabled={!minhaVez || etapa !== 'comprar'} title="Comprar 1 carta do monte" onClick={() => jogar(() => moves.comprar())}>Comprar</button>
            <button className="bu-btn" disabled={!minhaVez || etapa !== 'comprar' || G.lixo.length === 0} title="Pegar todo o lixo (a carta de cima precisa entrar em um jogo)" onClick={() => jogar(() => moves.pegarLixo())}>Pegar lixo</button>
            <button className="bu-btn pri" disabled={!minhaVez || etapa !== 'jogar' || !valida} title="Baixar as cartas selecionadas como jogo novo (mín. 3)" onClick={() => jogar(() => moves.baixar(sel))}>Baixar jogo</button>
            <button className="bu-btn" disabled={!minhaVez || etapa !== 'jogar' || sel.length !== 1} title="Descartar a carta selecionada e passar a vez" onClick={() => jogar(() => moves.descartar(sel[0]))}>Descartar</button>
            <button className="bu-btn" disabled={sel.length === 0} onClick={() => setSel([])}>Limpar seleção</button>
          </div>
          <div className="bu-log">{G.log.length ? G.log.slice(-3).map((l) => `${nome(l.p)} ${l.txt}`).join(' · ') : 'Selecione cartas na mão; clique num jogo realçado para juntar.'}</div>
          <div className="bu-mao">
            {mao.map((c) => <Cart key={c.id} c={c} selecionada={sel.includes(c.id)} onClick={() => alternar(c.id)} />)}
          </div>
        </div>
      )}
    </div>
  );
}
