import { useEffect, useState } from 'react';
import { Ampliar } from '../../Ampliar';
import { descreverDuelo } from '../../listas/duelo';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { NOME_COR, SIMBOLOS, carta, descoberta, maravilha, type Cor } from '../../../games/duelo/cartas';
import { CAPITAL, custoCarta, custoMaravilha, livre, opcoesPendentes, placar, rival, simbolos, valorDescarte, type DueloState } from '../../../games/duelo/game';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Arte, Custo, Efeito, Face, Moeda, Recs } from './Pecas';
import './duelo.css';

const CORES: Cor[] = ['marrom', 'cinza', 'amarela', 'vermelha', 'verde', 'azul', 'roxa'];
const ERA = ['', 'I', 'II', 'III'];

function Cidade({ G, p, nome, vez }: { G: DueloState; p: string; nome: string; vez: boolean }) {
  const j = G.cidades[p];
  const ciencia = [...new Set(simbolos(j))];
  return (
    <section className="du-cidade" data-assento={p} data-vez={vez || undefined} aria-label={`Cidade de ${nome}`}>
      <p className="du-cab"><strong>{nome}</strong> <Moeda n={j.moedas} /> <span>{placar(G, p).total}★</span></p>
      {!!j.cartas.length && (
        <ul className="du-pilhas">
          {CORES.flatMap((cor) => j.cartas.filter((id) => carta[id].cor === cor).map((id) => (
            <li key={id} data-cor={cor}><Ampliar titulo={carta[id].nome} descricao={<p>{descreverDuelo(carta[id])}</p>} miniatura={<><span>{carta[id].nome}</span><Efeito x={carta[id]} /></>}><Arte id={id} /></Ampliar></li>
          )))}
        </ul>
      )}
      {!!j.maravilhas.length && (
        <ul className="du-maravilhas">
          {j.maravilhas.map((m) => (
            <li key={m.id} data-feita={m.feita || undefined}>
              <Ampliar titulo={maravilha[m.id].nome} descricao={<p>{descreverDuelo(maravilha[m.id])}</p>} miniatura={<>
                <Arte id={m.id} maravilha />
                <b>{m.feita ? '✓ ' : ''}{maravilha[m.id].nome}</b>
                {!m.feita && <Custo x={maravilha[m.id]} />}
                <Efeito x={maravilha[m.id]} />
              </>}><Arte id={m.id} maravilha /></Ampliar>
            </li>
          ))}
        </ul>
      )}
      {(!!ciencia.length || !!j.fichas.length) && (
        <div className="du-extra">
          {!!ciencia.length && <span>Ciência {ciencia.length}/6: {ciencia.map((s) => SIMBOLOS[s]).join(', ')}. </span>}
          {!!j.fichas.length && <span>Descobertas: {j.fichas.map((f) => <Ampliar key={f} titulo={descoberta[f].nome} descricao={<p>{descoberta[f].texto}</p>} miniatura={<u>{descoberta[f].nome}</u>} />)}</span>}
        </div>
      )}
    </section>
  );
}

export function DueloBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<DueloState>) {
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => setSel(null), [ctx.turn, G.era, G.ultima?.texto]);
  const faltam = !!matchData?.some((m) => !m.name);
  const fim = G.fim;
  const minha = !fim && !faltam && eu === ctx.currentPlayer;
  const vez = ctx.currentPlayer;
  const meu = eu ?? '0', outro = rival(meu);
  useSomAoMudar(`${G.ultima?.texto}-${G.fase}-${G.pendentes.length}`, fim ? 'skVitoria' : 'virar');

  const status = fim
    ? fim.vencedor === null ? 'Empate!' : `${fim.vencedor === eu ? 'Você venceu' : `${nome(fim.vencedor)} venceu`} ${fim.motivo === 'militar' ? 'pelo confronto' : fim.motivo === 'ciencia' ? 'pela ciência' : 'nos pontos'}`
    : faltam ? 'Esperando o outro jogador'
    : !minha ? `Vez de ${nome(vez)}`
    : G.fase === 'sorteio' ? 'Escolha uma maravilha'
    : G.fase === 'inicio' ? 'Escolha quem começa esta era'
    : G.pendentes.length ? 'Faça sua escolha' : sel === null ? 'Sua vez: toque numa carta livre' : 'O que fazer com a carta?';

  const j = G.cidades[meu];
  const lugar = sel === null ? null : G.mesa[sel];
  const escolhida = lugar && !lugar.tirada && lugar.id ? carta[lugar.id] : null;
  const custo = escolhida && eu != null ? custoCarta(G, eu, escolhida.id) : null;
  const podeJogar = minha && G.fase === 'jogo' && !G.pendentes.length && sel !== null && !!escolhida && livre(G.mesa, sel);
  const jogar = (acao: string, qual?: string) => { moves.jogar(sel, acao, qual); setSel(null); };
  const pend = G.pendentes[0];
  const nomeOpcao = (id: string) => (pend?.tipo === 'ficha' || pend?.tipo === 'biblioteca' ? descoberta[id].nome : carta[id].nome);
  const filas = G.mesa.length ? Math.max(...G.mesa.map((x) => x.fila)) + 1 : 0;

  return (
    <Mesa titulo="7 Wonders Duel" status={status} extra={G.fase === 'sorteio' ? 'Sorteio das maravilhas' : `Era ${ERA[G.era]}${G.ultima ? ` · ${nome(G.ultima.p)} ${G.ultima.texto}` : ''}`}>
      <div className="du-militar" role="img" aria-label={`Confronto: peão na posição ${G.militar} de ${CAPITAL}`}>
        <span>{nome(meu)}</span>
        <ol>
          {Array.from({ length: CAPITAL * 2 + 1 }, (_, i) => {
            const pos = (i - CAPITAL) * (meu === '0' ? 1 : -1);
            return <li key={i} data-peao={G.militar === pos || undefined} data-zona={[3, 6].includes(Math.abs(i - CAPITAL)) && !G.multas.includes(pos) ? true : undefined} data-capital={Math.abs(i - CAPITAL) === CAPITAL || undefined} />;
          })}
        </ol>
        <span>{nome(outro)}</span>
      </div>

      <Cidade G={G} p={outro} nome={nome(outro)} vez={!fim && vez === outro} />

      {G.fase === 'sorteio' ? (
        <section className="du-painel" aria-label="Maravilhas à escolha">
          {G.oferta.map((id) => (
            <button key={id} type="button" className="du-opcao" disabled={!minha} onClick={() => moves.escolherMaravilha(id)}>
              <Arte id={id} maravilha /><b>{maravilha[id].nome}</b><Custo x={maravilha[id]} /><Efeito x={maravilha[id]} /><small>{descreverDuelo(maravilha[id])}</small>
            </button>
          ))}
        </section>
      ) : !fim && (
        <div className="du-piramide-rolagem"><div className="du-piramide" style={{ ['--filas' as string]: filas }} aria-label="Cartas da era">
          {G.mesa.map((x, i) => x.tirada ? null : (
            <motion.button key={`${G.era}-${i}`} type="button" className="du-carta" style={{ gridRow: x.fila + 1, gridColumn: `${x.col} / span 2`, zIndex: x.fila }}
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              data-cor={x.id ? carta[x.id].cor : undefined} data-virada={!x.id || undefined} data-livre={livre(G.mesa, i) || undefined} aria-pressed={sel === i} data-sel={sel === i || undefined}
              disabled={!x.id} onClick={() => setSel(sel === i ? null : i)}
              aria-label={x.id ? `${carta[x.id].nome}, ${NOME_COR[carta[x.id].cor]}` : 'Carta virada'}>
              {x.id ? <Face id={x.id} /> : <span className="du-costas">{ERA[G.era]}</span>}
            </motion.button>
          ))}
        </div></div>
      )}

      <div className="du-acoes" aria-live="polite">
        {minha && G.fase === 'inicio' && [meu, outro].map((q) => <button key={q} type="button" className="du-btn" onClick={() => moves.comecar(q)}>{q === meu ? 'Eu começo' : `${nome(q)} começa`}</button>)}
        {minha && !!pend && (
          <>
            <p>{pend.tipo === 'destruir' ? 'Escolha a carta rival a destruir:' : pend.tipo === 'reviver' ? 'Construa de graça uma carta descartada:' : 'Escolha uma descoberta:'}</p>
            {opcoesPendentes(G).map((id) => (
              <button key={id} type="button" className="du-btn" onClick={() => moves.escolher(id)}>
                <b>{nomeOpcao(id)}</b><small>{pend.tipo === 'ficha' || pend.tipo === 'biblioteca' ? descoberta[id].texto : descreverDuelo(carta[id])}</small>
              </button>
            ))}
          </>
        )}
        {escolhida && (
          <p>
            <b>{escolhida.nome}</b> <small>{NOME_COR[escolhida.cor]}</small> <Custo x={escolhida} /> <Efeito x={escolhida} />
            {escolhida.elo && <small>De graça com {carta[escolhida.elo].nome}</small>}
            <small>{descreverDuelo(escolhida)}</small>
          </p>
        )}
        {podeJogar && custo && (
          <>
            <button type="button" className="du-btn" disabled={custo.total > j.moedas} onClick={() => jogar('construir')}>Construir {custo.elo ? '(de graça)' : custo.total ? <Moeda n={custo.total} /> : ''}</button>
            <button type="button" className="du-btn" onClick={() => jogar('descartar')}>Descartar +<Moeda n={valorDescarte(j)} /></button>
            {j.maravilhas.filter((m) => !m.feita).map((m) => {
              const k = custoMaravilha(G, meu, m.id);
              return <button key={m.id} type="button" className="du-btn" disabled={k.total > j.moedas} onClick={() => jogar('maravilha', m.id)}>Erguer {maravilha[m.id].nome} {!!k.total && <Moeda n={k.total} />}</button>;
            })}
          </>
        )}
      </div>

      {eu != null && <Cidade G={G} p={meu} nome={nome(meu)} vez={!fim && vez === meu} />}
      {eu == null && <Cidade G={G} p="0" nome={nome('0')} vez={!fim && vez === '0'} />}

      {!fim && G.fase !== 'sorteio' && !!G.fichas.length && (
        <details className="du-fichas">
          <summary>Descobertas no tabuleiro: {G.fichas.map((f) => descoberta[f].nome).join(', ')}</summary>
          <ul>{G.fichas.map((f) => <li key={f}><b>{descoberta[f].nome}:</b> {descoberta[f].texto}</li>)}</ul>
        </details>
      )}
      {!!G.cidades['0'].cartas.length && !fim && <p className="du-legenda">Recursos: <Recs u="MPBST" /> · ★ pontos · ⚔ escudo</p>}
      {fim?.pontos && (
        <table className="du-placar">
          <thead><tr><th />{['0', '1'].map((q) => <th key={q}>{nome(q)}</th>)}</tr></thead>
          <tbody>
            {([['militar', 'Confronto'], ['azul', 'Cultura'], ['verde', 'Saber'], ['amarela', 'Comércio'], ['roxa', 'Confrarias'], ['maravilhas', 'Maravilhas'], ['fichas', 'Descobertas'], ['moedas', 'Moedas'], ['total', 'Total']] as const).map(([k, t]) => (
              <tr key={k}><th>{t}</th>{['0', '1'].map((q) => <td key={q}>{fim.pontos![q][k]}</td>)}</tr>
            ))}
          </tbody>
        </table>
      )}
    </Mesa>
  );
}
