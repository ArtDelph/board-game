import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion, MotionConfig } from 'motion/react';
import { jogadas, nomeC, nomeLado, nomeP, outro, quemAge, vivos, type State, type Tarefa } from '../../../games/bangduel/game';
import { PERSONAGENS, SIMBOLOS, TIPOS, type Carta } from '../../../games/bangduel/cartas';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { arte } from './arte';
import { Ampliar } from '../../Ampliar';
import './bangduel.css';

/** Com `onClick` a carta joga/escolhe; sem ele, tocar amplia e mostra o que faz. */
const Face = ({ c, sel, onClick, apagada }: { c: Carta; sel?: boolean; onClick?: () => void; apagada?: boolean }) => {
  if (c.t === '?') return <span className="bd-carta"><span className="bd-verso">BANG!</span></span>;
  const corpo = <><img src={arte(c.t)} alt="" /><i className="bd-simbolo">{SIMBOLOS[c.s]}</i></>;
  if (!onClick) return (
    <Ampliar titulo={nomeC(c)} descricao={<p>{TIPOS[c.t].texto}</p>} miniatura={<span className="bd-carta">{corpo}</span>}>
      <img src={arte(c.t)} alt="" />
    </Ampliar>
  );
  return (
    <button type="button" className="bd-carta" data-sel={sel || undefined} data-apagada={apagada || undefined} onClick={onClick}
      title={`${nomeC(c)} (${SIMBOLOS[c.s]}): ${TIPOS[c.t].texto}`} aria-label={`${nomeC(c)}, ${SIMBOLOS[c.s]}`} aria-pressed={sel}>{corpo}</button>
  );
};

/** O que está sendo esperado, em uma frase. */
function pedido(G: State, t: Tarefa | undefined): string {
  if (!t) return 'escolhendo quem começa na frente';
  switch (t.k) {
    case 'jogar': return 'jogando';
    case 'descartar': return 'descartando o excesso';
    case 'tiro': return `${nomeP(t.alvo.id)} está na mira${t.carta ? ` (${TIPOS[t.carta].nome})` : ''}${t.falta ? ': falta 1 carta' : ''}`;
    case 'indios': return `Índios! em ${nomeP(t.alvo.id)}`;
    case 'duelo': return `Duelo: ${nomeP(t.quem.id)} responde a ${nomeP(t.outro.id)}`;
    case 'loja': return 'Empório: escolhendo uma carta';
    case 'carroca': return 'Carroça: escolhendo cartas';
    case 'sundance': return 'Sundance Kid: escolhendo a carta';
    case 'pm': return 'Peacemaker: descartando 1 carta';
    case 'carabina': return 'Carabina: escolhendo um equipamento';
    case 'shotgun': return 'Shotgun: decidindo a troca';
    case 'perda': return `Buffalo Bell: quem perde vida?`;
    case 'bull': return 'Bull Anderson: pegando cartas';
    default: return 'resolvendo';
  }
}

export function BangDuelBoard({ G, ctx, moves, playerID, matchData }: BoardProps<State>) {
  const eu = playerID ?? null;
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<string | null>(null);
  // No celular não há "passar o mouse": tocar num personagem ou equipamento mostra o texto.
  const [info, setInfo] = useState<{ p: string; titulo: string; texto: string } | null>(null);
  const ver = (p: string, titulo: string, texto: string) => setInfo(info?.titulo === titulo && info.p === p ? null : { p, titulo, texto });
  const t = G.pilha[G.pilha.length - 1];
  const espera = quemAge(G);
  const faltaGente = !!matchData?.some((m) => !m.name);
  const acoes = eu != null && !ctx.gameover && !faltaGente ? jogadas(G, eu) : [];
  const agir = (k: string) => { setSel(null); moves.agir(k); };
  useEffect(() => { setSel(null); }, [G.pilha.length, G.vez]);
  useSomAoMudar(G.log.join().length, G.vencedor ? 'skVitoria' : 'virar');

  // Cartas mostradas na área do pedido (empório, carroça, Sundance, Bull).
  const abertas: Carta[] = t?.k === 'loja' ? t.cartas : (t?.k === 'carroca' || t?.k === 'sundance') && t.p === eu ? t.cartas : t?.k === 'bull' ? t.equips : [];
  const naMao = new Set(eu != null ? G.jog[eu].mao.map((c) => c.id) : []);
  const daCarta = (id: string) => acoes.filter((a) => a.c === id);
  const gerais = acoes.filter((a) => !a.c);
  const selecionadas = sel ? daCarta(sel) : [];

  const status = G.vencedor ? `${nome(G.vencedor)} venceu o duelo!`
    : faltaGente ? 'Esperando o segundo jogador'
    : eu != null && espera.includes(eu) ? (t?.k === 'jogar' ? 'Sua vez' : `Sua decisão: ${pedido(G, t)}`)
    : `${espera.map(nome).join(' e ')}: ${pedido(G, t)}`;

  const lado = (p: string) => {
    const j = G.jog[p], aberto = !!t;
    const lista = aberto ? vivos(j).sort((a) => (a === j.ac ? -1 : 1)) : [];
    return (
      <section className="bd-lado" data-assento={p} data-vez={espera.includes(p) || undefined} aria-label={nome(p)}>
        <header><strong>{nome(p)}</strong><span>{nomeLado(G, p)} · {j.mao.length} cartas · baralho {j.deck.length} · reserva {j.reserva.length}</span></header>
        <div className="bd-personagens">
          {lista.map((s) => {
            const x = j.pers[s]!, dados = PERSONAGENS[x.id], frente = s === j.ac;
            return (
              <div key={x.id} className="bd-pers" data-frente={frente || undefined}>
                <b className="bd-posto">{vivos(j).length === 1 ? 'Sozinho' : frente ? 'Ativo' : 'Retaguarda'}</b>
                <button type="button" className="bd-retrato" title={dados.texto} onClick={() => ver(p, dados.nome, dados.texto)}><img src={arte(x.id)} alt={dados.nome} /></button>
                <span className="bd-vida" aria-label={`${x.vida} de ${dados.vida} de vida`}>{'●'.repeat(x.vida)}<em>{'○'.repeat(dados.vida - x.vida)}</em></span>
                <ul className="bd-equip">
                  {x.equip.map((c) => <li key={c.id}><button type="button" title={TIPOS[c.t].texto} onClick={() => ver(p, nomeC(c), TIPOS[c.t].texto)}>{nomeC(c)}</button></li>)}
                </ul>
              </div>
            );
          })}
          {!aberto && (p === eu ? j.reserva.slice(-2).map((id) => <div key={id} className="bd-pers"><button type="button" className="bd-retrato" title={PERSONAGENS[id].texto} onClick={() => ver(p, PERSONAGENS[id].nome, PERSONAGENS[id].texto)}><img src={arte(id)} alt={PERSONAGENS[id].nome} /></button></div>)
            : <p className="bd-mudo">{G.escolha[p] === undefined ? 'Escolhendo…' : 'Já escolheu'}</p>)}
        </div>
        {info?.p === p && <p className="bd-dica" role="status"><b>{info.titulo}</b>: {info.texto}</p>}
      </section>
    );
  };

  const meu = eu ?? '0';
  const acima = G.descarte[G.descarte.length - 1];
  return (
    <MotionConfig reducedMotion="user">
      <Mesa titulo="Bang! The Duel" status={status}>
        <div className="bd-mesa" data-assiste={eu == null || undefined}>
          {lado(outro(meu))}

          <section className="bd-centro" aria-label="Centro da mesa">
            <div className="bd-pilha"><small>Descarte</small>{acima ? <Face c={acima} /> : <span className="bd-vazio">vazio</span>}</div>
            {G.revelado.length > 0 && <div className="bd-pilha"><small>Sorteio</small><div className="bd-fila">{G.revelado.map((c) => <Face key={c.id} c={c} />)}</div></div>}
            {abertas.length > 0 && <div className="bd-pilha"><small>À escolha</small><div className="bd-fila">{abertas.map((c) => {
              const a = acoes.find((x) => x.k.endsWith(`:${c.id}`) && !naMao.has(c.id));
              return a
                ? <div key={c.id} className="ver-abaixo"><Face c={c} onClick={() => agir(a.k)} /><Ampliar titulo={nomeC(c)} descricao={<p>{TIPOS[c.t].texto}</p>}><img src={arte(c.t)} alt="" /></Ampliar></div>
                : <Face key={c.id} c={c} />;
            })}</div></div>}
            <ol className="bd-log" aria-live="polite">{G.log.slice(-4).map((l, i) => <li key={`${G.log.length}-${i}`}>{l}</li>)}</ol>
          </section>

          {lado(meu)}

          {eu != null && (
            <section className="bd-acoes" aria-label="Suas ações">
              <div className="bd-mao">
                {G.jog[eu].mao.map((c) => (
                  <motion.div key={c.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                    <Face c={c} sel={sel === c.id} apagada={!daCarta(c.id).length} onClick={() => setSel(sel === c.id ? null : c.id)} />
                  </motion.div>
                ))}
              </div>
              <p className="bd-dica">{sel ? (() => { const c = G.jog[eu].mao.find((x) => x.id === sel); return c ? <><b>{nomeC(c)}</b>: {TIPOS[c.t].texto}</> : null; })() : acoes.some((a) => a.c && naMao.has(a.c)) ? 'Toque numa carta para ver o que ela faz.' : ''}</p>
              <div className="bd-botoes">
                {selecionadas.map((a) => <button key={a.k} type="button" className="ft-btn" onClick={() => agir(a.k)}>{a.r}</button>)}
                {gerais.filter((a) => !abertas.some((c) => a.k.endsWith(`:${c.id}`))).map((a) => <button key={a.k} type="button" className="ft-btn ft-btn--sec" onClick={() => agir(a.k)}>{a.r}</button>)}
              </div>
            </section>
          )}
          {eu == null && <p className="bd-mudo">As mãos ficam nos celulares.</p>}
        </div>
      </Mesa>
    </MotionConfig>
  );
}
