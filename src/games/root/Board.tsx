import { MARCOS, type Marco } from '../../../games/root/marcos';
import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import type { Estado, Local } from '../../../games/root/estado';
import type { Acao, Args, Resposta } from '../../../games/root/game';
import { vezNoRoot } from '../../../games/root/vez';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { FACCAO, nomeCarta, nomeMissao, urlMissao, Icone } from './arte';
import { Acoes, type Sel_ } from './Acoes';
import { Decisoes, TITULO } from './Decisoes';
import { CartaImg, Funcao } from './Cartas';
import { Mapa } from './Mapa';
import { Painel } from './Painel';
import './root.css';

export function RootBoard({ G, ctx, moves, playerID, matchData }: BoardProps<Estado>) {
  const nome = nomeDe(matchData);
  const eu = playerID != null && G.jogadores[playerID] ? playerID : null;
  const [mapa, setMapa] = useState<Sel_>({});
  const [foco, setFoco] = useState<number | undefined>();
  const [doisToques, setDoisToques] = useState(false); // a ação aberta pede origem e destino
  useEffect(() => { setMapa({}); }, [G.vez, G.fase]);
  const d = G.pendente[0];
  const fim = ctx.gameover as { vencedores: string[] } | undefined;
  const completo = !matchData?.some((m) => !m.name);
  const posso = eu != null && !fim && completo && vezNoRoot(G, eu);
  const minhaDecisao = posso && !!d;
  const minhaVez = posso && !d;
  useSomAoMudar(G.log.length + (G.log[G.log.length - 1] ?? ''), fim ? 'skVitoria' : 'virar');

  /** Nomes de facção no histórico, com o nome de quem joga. */
  const narrar = (t: string) => G.ordem.reduce((s, p) => {
    const f = G.jogadores[p].faccao;
    return s.replace(new RegExp(`\\b${f === 'malandro' ? '[Mm]alandro' : f}\\b`, 'g'), FACCAO[f].nome);
  }, t);
  const status = fim ? `${fim.vencedores.map(nome).join(' e ')} venceu!`
    : d ? (d.quem === eu ? TITULO[d.tipo] : `Esperando ${nome(d.quem)}: ${TITULO[d.tipo].toLowerCase()}`)
    : minhaVez ? 'Sua vez' : `Vez de ${nome(G.vez)} (${FACCAO[G.jogadores[G.vez].faccao].nome})`;

  const tocar = (l: Local) => {
    if ('floresta' in l) return setMapa({ carta: mapa.carta, floresta: l.floresta });
    const c = l.clareira;
    // Ações com origem e destino: o segundo toque é o destino. Nas outras, troca a clareira.
    if (doisToques && mapa.clareira && !mapa.para && c !== mapa.clareira) setMapa({ ...mapa, para: c, floresta: undefined });
    else setMapa({ carta: mapa.carta, clareira: c });
  };
  const meuMalandro = eu != null && G.jogadores[eu].faccao === 'malandro';
  const malandro = G.ordem.some((p) => G.jogadores[p].faccao === 'malandro');
  const outros = G.ordem.filter((p) => p !== eu);
  const painel = (p: string) => <Painel key={p} G={G} pid={p} nome={nome(p)} vez={G.vez === p && !fim} eu={p === eu} verCarta={setFoco} />;

  return (
    <Mesa titulo="Root" status={status} extra="Vence quem fizer 30 PV (ou cumprir um Domínio)">
      <div className="rt-mesa">
        <div className="rt-adversarios">{outros.map(painel)}</div>
        <div className="rt-centro">
          <Mapa G={G} marcadas={[mapa.clareira, mapa.para, G.batalha?.clareira]} floresta={mapa.floresta}
            florestas={malandro} aoTocar={tocar} />
          <aside className="rt-lado">
            {minhaDecisao && <Decisoes key={`${d.tipo}-${d.quem}-${G.pendente.length}`} G={G} d={d} floresta={mapa.floresta} clareira={mapa.clareira} responder={(r: Resposta) => moves.responder(r)} />}
            {minhaVez && <Acoes key={`${G.vez}-${G.fase}`} G={G} pid={eu!} nome={nome} mapa={mapa} setMapa={setMapa} aoAbrir={setDoisToques} agir={(a: Acao, x: Args) => moves.agir(a, x)} />}
            <section className="rt-caixa">
              <p>Baralho {G.nBaralho} · Descarte {G.descarte.length}</p>
              {(Object.entries(G.marcos) as [Marco, number][]).map(([m, i]) => <p key={m}>{MARCOS[m].icone} <strong>{MARCOS[m].nome}</strong> (clareira {i}): {MARCOS[m].efeito}</p>)}
              <p className="rt-itens">Itens para fabricar: {Object.entries(G.suprimento).flatMap(([i, n]) => Array.from({ length: n }, (_, k) => <Icone key={`${i}${k}`} peca={i} s={20} />))}</p>
              {G.disponiveis.length > 0 && <div className="rt-area">Domínios disponíveis: {G.disponiveis.map((c) => <CartaImg key={c} n={c} onClick={() => setFoco(c)} />)}</div>}
              {G.missoes.length > 0 && <div className="rt-missoes" aria-label="Missões abertas">{G.missoes.map((m) => <img key={m} src={urlMissao(m)} alt={nomeMissao(m)} title={nomeMissao(m)} />)}</div>}
              {meuMalandro && G.missoesFeitas.length > 0 && <p>Missões cumpridas: {G.missoesFeitas.length}</p>}
              {Object.values(G.ruinas).some((r) => r.length) && <p>Ruínas com item: {Object.entries(G.ruinas).filter(([, r]) => r.length).map(([i]) => i).join(', ')}</p>}
            </section>
          </aside>
        </div>
        {eu != null && (
          <div className="rt-eu">
            {painel(eu)}
            <section className="rt-caixa">
              <div className="rt-mao" aria-label="Sua mão">
                {G.jogadores[eu].mao.map((c) => <CartaImg key={c} n={c} marcada={mapa.carta === c} onClick={() => { setFoco(c); setMapa({ ...mapa, carta: mapa.carta === c ? undefined : c }); }} />)}
              </div>
              <Funcao n={foco} />
              {G.jogadores[eu].faccao === 'alianca' && <p>Apoiadores: {G.apoiadores.length ? G.apoiadores.map((c, k) => <button type="button" key={k} className="rt-link" onClick={() => setFoco(c)}>{nomeCarta(c)}</button>) : 'nenhum'}</p>}
              {G.jogadores[eu].espiada && <div className="rt-area">Mão de {nome(G.jogadores[eu].espiada!.alvo)}: {G.jogadores[eu].espiada!.cartas.map((c) => <CartaImg key={c} n={c} onClick={() => setFoco(c)} />)}</div>}
            </section>
          </div>
        )}
        <div className="rt-base">
          {eu == null && <Funcao n={foco} />}
          <ol className="rt-log" aria-label="Histórico">{G.log.slice(-8).reverse().map((t, i) => <li key={`${G.log.length}-${i}`}>{narrar(t)}</li>)}</ol>
        </div>
      </div>
    </Mesa>
  );
}
