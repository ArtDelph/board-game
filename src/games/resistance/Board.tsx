import type { BoardProps } from 'boardgame.io/react';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { MAUS, PAPEIS, TRAMAS, type Papel } from '../../../games/resistance/cartas';
import { precisa, qtdEspioes, tamanhos, vizinhos, type ResistanceState } from '../../../games/resistance/game';
import { Assentos, Avatar, Comecar, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { ARTE, retrato } from './arte';
import './resistance.css';

/** Botões de pessoas para escolher um alvo. */
function Alvos({ ids, nome, eu, marcados, onClick }: { ids: string[]; nome: (p: string) => string; eu?: string | null; marcados?: string[]; onClick: (p: string) => void }) {
  return (
    <div className="rs-urna">
      {ids.map((p) => <button key={p} type="button" className="rs-nome" aria-pressed={marcados ? marcados.includes(p) : undefined} onClick={() => onClick(p)}><Avatar p={p} nome={nome(p)} /><span>{nome(p)}{p === eu ? ' (você)' : ''}</span></button>)}
    </div>
  );
}

export function ResistanceBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<ResistanceState>) {
  const nome = nomeDe(matchData);
  const n = ctx.numPlayers;
  const todos = [...ctx.playOrder];
  const [escolha, setEscolha] = useState<string[]>([]);
  const [carta, setCarta] = useState<number | null>(null);
  const [vendo, setVendo] = useState(false);
  const [aviso, setAviso] = useState(false);
  const etapa = `${G.fase}-${G.missoes.length}-${G.votacao?.n ?? 0}`;
  useEffect(() => { setEscolha([]); setCarta(null); setAviso(false); setVendo(false); }, [etapa]);
  const ultima = G.missoes[G.missoes.length - 1];
  useSomAoMudar(etapa, G.fase === 'fim' ? 'skVitoria' : G.fase === 'voto' || G.fase === 'assassino' ? 'tensao' : G.fase === 'missao' ? 'distribuir' : ultima ? (ultima.falhou ? 'mentira' : 'verdade') : 'virar');

  const fim = G.fase === 'fim';
  const tam = tamanhos(n)[G.missoes.length] ?? 0;
  const papel = eu ? G.papeis[eu] : undefined;
  const mau = !!papel && MAUS.includes(papel);
  const lider = eu === G.lider;
  const naEquipe = !!eu && G.time.includes(eu);
  const votei = !!eu && eu in G.votos;
  const joguei = !!eu && eu in G.cartas;
  const decido = !!eu && G.falta.includes(eu);
  const janelaLider = G.falta.length > 0 && (G.fase === 'trama' || G.fase === 'time');
  const esperaAbertos = G.fase === 'voto' && !!eu && !G.formadores.includes(eu) && !G.formadores.every((p) => p in G.votos);
  const pd = G.pendente;
  const lista = (l: string[]) => l.map(nome).join(', ');
  const ladoBom = G.avalon ? 'O Bem' : 'A Resistência';
  const ladoMau = G.avalon ? 'O Mal' : 'Os espiões';
  const status =
    G.fase === 'espera' ? 'Esperando começar'
    : janelaLider ? (decido ? 'Quer tomar a liderança?' : `Aguardando ${lista(G.falta)}`)
    : G.fase === 'trama' ? (pd ? (pd.quem === eu ? 'Use a carta que você recebeu' : `${nome(pd.quem)} está usando uma carta`) : lider ? 'Entregue as cartas de Trama' : `${nome(G.lider)} está entregando cartas de Trama`)
    : G.fase === 'time' ? (lider ? `Você lidera: escolha ${tam} pessoas` : `${nome(G.lider)} está montando a equipe`)
    : G.fase === 'voto' ? (votei ? 'Voto dado. Esperando os outros' : esperaAbertos ? 'Aguardando quem vota primeiro' : eu ? 'Aprovar a equipe? Vote' : 'A mesa está votando')
    : G.fase === 'confianca' || G.fase === 'holofote' || G.fase === 'vigiar' ? (decido ? 'Quer usar sua carta?' : `Aguardando ${lista(G.falta)}`)
    : G.fase === 'missao' ? (naEquipe && !joguei ? 'Você está na missão: jogue sua carta' : 'A equipe está em missão')
    : G.fase === 'assassino' ? (papel === 'assassino' ? 'Aponte quem é Merlin' : 'Três missões cumpridas. O Assassino vai apontar Merlin')
    : G.vencedor === 'resistencia' ? `${ladoBom} venceu!` : `${ladoMau} venceram!`;

  /** O que aparece no assento com o papel aberto. */
  const conheco = (p: string) => {
    if (G.sabe?.[p] === 'mau') return G.avalon ? 'do Mal' : 'espião';
    if (G.sabe?.[p] === 'mago') return G.especiais.includes('morgana') ? 'Merlin?' : 'Merlin';
    const v = eu ? G.visto[eu]?.[p] : undefined;
    return v ? `viu: ${v === 'mal' ? (G.avalon ? 'Mal' : 'espião') : G.avalon ? 'Bem' : 'leal'}` : null;
  };
  const marca = (p: string) =>
    fim ? (G.avalon ? PAPEIS[G.papeis[p]]?.nome : G.espioes.includes(p) ? 'espião' : null)
    : (vendo && conheco(p))
    || (G.fase === 'voto' && p in G.votos ? (G.formadores.includes(p) ? (G.votos[p] === 's' ? 'aprovou' : 'rejeitou') : 'votou')
      : G.fase !== 'espera' && p === G.lider ? 'líder'
      : G.time.includes(p) ? 'equipe' : null);

  const alternar = (p: string) => setEscolha((l) => (l.includes(p) ? l.filter((x) => x !== p) : l.length < tam ? [...l, p] : l));
  const especiais = G.avalon ? ['Merlin', 'Assassino', ...G.especiais.map((p: Papel) => PAPEIS[p].nome)].join(', ') : '';
  const emMissao = G.fase === 'holofote' || G.fase === 'missao' || G.fase === 'vigiar';
  const comCartas = todos.filter((p) => G.maos[p]?.length || G.formadores.includes(p));

  return (
    <Mesa titulo={G.avalon ? 'The Resistance: Avalon' : 'The Resistance'} status={status} classe="rs-tema"
      extra={G.fase === 'espera' ? `${n} jogadores · ${qtdEspioes(n)} ${G.avalon ? 'do Mal' : 'espiões'}` : fim ? undefined : `${qtdEspioes(n)} ${G.avalon ? 'do Mal' : 'espiões'} na mesa`}>
      <Assentos ids={todos} nome={nome} eu={eu} vez={G.fase === 'time' || G.fase === 'trama' ? G.lider : null} marca={marca} />

      {G.fase === 'espera' && <Comecar arte="resistance" figura={<div className="rs-leque" aria-hidden="true"><img src={ARTE.agente} alt="" /><img src={ARTE.verso} alt="" /><img src={ARTE.espiao} alt="" /></div>} matchData={matchData} eu={eu} onClick={() => moves.comecar()}
        texto={`Há traidores entre vocês. O líder monta equipes, todos votam e a equipe faz a missão em segredo. Três sucessos ou três sabotagens decidem.${G.avalon ? ` Papéis: ${especiais}.` : ''}${G.comTrama ? ' Com cartas de Trama.' : ''}`} />}

      {G.fase !== 'espera' && (
        <section className="rs-painel" aria-label="Missões">
          <ol className="rs-missoes">
            {tamanhos(n).map((t, i) => {
              const m = G.missoes[i];
              return (
                <li key={i} data-r={m ? (m.falhou ? 'falhou' : 'ok') : undefined} data-atual={!fim && i === G.missoes.length || undefined}>
                  <small>Missão {i + 1}</small>
                  {m ? <img src={m.falhou ? ARTE.sabotagem : ARTE.sucesso} alt={m.falhou ? 'Falhou' : 'Cumprida'} /> : <b>{t}</b>}
                  <small>{m ? (m.sabotagens === 1 ? '1 sabotagem' : `${m.sabotagens} sabotagens`) : precisa(n, i) === 2 ? '2 p/ falhar' : 'pessoas'}</small>
                </li>
              );
            })}
          </ol>
          {G.missoes.map((m, i) => m.aberta && <p key={i} className="rs-rejeicoes">Holofote na missão {i + 1}: {nome(m.aberta.p)} jogou {m.aberta.c === 'f' ? 'Sabotar' : 'Sucesso'}</p>)}
          <p className="rs-rejeicoes" aria-label={`${G.rejeicoes} de 5 equipes rejeitadas`}>
            <span>Rejeições</span>{[0, 1, 2, 3, 4].map((i) => <i key={i} data-on={i < G.rejeicoes || undefined} />)}
          </p>
        </section>
      )}

      {eu && papel && !fim && (
        <div className="rs-identidade">
          <button type="button" className="rs-papel" aria-expanded={vendo} aria-label={vendo ? 'Esconder meu papel' : 'Ver meu papel'} onClick={() => setVendo((v) => !v)}>
            <motion.img key={String(vendo)} src={vendo ? retrato(papel, eu) : ARTE.verso} alt="" initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }} />
          </button>
          <div className="rs-ficha">
            {!vendo ? <p>Toque na carta para ver seu papel.</p> : (
              <>
                <h3 data-mau={mau || undefined}>{PAPEIS[papel].nome}</h3>
                <p>{PAPEIS[papel].texto}</p>
                {todos.some((p) => conheco(p)) && <p><b>Você sabe:</b> {todos.filter((p) => conheco(p)).map((p) => `${nome(p)} (${conheco(p)})`).join(', ')}</p>}
                {(G.espiadas[eu] ?? []).map((e, i) => <p key={i}><b>Missão {e.m}:</b> {nome(e.p)} jogou {e.c === 'f' ? 'Sabotar' : 'Sucesso'}</p>)}
              </>
            )}
          </div>
        </div>
      )}

      {decido && (
        <section className="fs-cartao rs-janela">
          {janelaLider && <><h3>{TRAMAS.lider.nome}</h3><p>{TRAMAS.lider.texto}</p><div className="fs-btns"><button type="button" className="ft-btn" onClick={() => moves.usar()}>Virar líder</button><button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passar()}>Passar</button></div></>}
          {G.fase === 'confianca' && <><h3>{TRAMAS.semconfianca.nome}</h3><p>Equipe aprovada: {lista(G.time)}</p><div className="fs-btns"><button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.usar()}>Derrubar equipe</button><button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passar()}>Passar</button></div></>}
          {G.fase === 'holofote' && <><h3>{TRAMAS.holofote.nome}</h3><p>Quem vai jogar a carta aberta?</p><Alvos ids={G.time} nome={nome} eu={eu} onClick={(p) => moves.usar(p)} /><button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passar()}>Passar</button></>}
          {G.fase === 'vigiar' && <><h3>{TRAMAS.vigiar.nome}</h3><p>De quem você quer olhar a carta? Só você verá, no seu papel.</p><Alvos ids={G.time.filter((p) => p !== eu && !G.vigiados.includes(p))} nome={nome} onClick={(p) => moves.usar(p)} /><button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.passar()}>Passar</button></>}
        </section>
      )}

      {G.fase === 'trama' && !G.falta.length && (
        <section className="fs-cartao">
          {pd ? (
            <>
              <h3>{TRAMAS[pd.k].nome}</h3>
              <p>{TRAMAS[pd.k].texto}</p>
              {pd.quem === eu && pd.k !== 'assumir' && <Alvos ids={(pd.k === 'ouvir' ? vizinhos(todos, eu) : todos).filter((p) => p !== eu)} nome={nome} onClick={(p) => moves.escolher(p)} />}
              {pd.quem === eu && pd.k === 'assumir' && <div className="rs-urna">{todos.filter((p) => p !== eu).flatMap((p) => G.maos[p].map((k, i) => <button key={`${p}-${i}`} type="button" className="rs-nome" onClick={() => moves.escolher(p, i)}><span>{TRAMAS[k].nome} de {nome(p)}</span></button>))}</div>}
            </>
          ) : (
            <>
              <h3>Cartas de Trama compradas</h3>
              <div className="rs-tramas">
                {G.compradas.map((k, i) => <button key={i} type="button" className="rs-trama" disabled={!lider} aria-pressed={carta === i} onClick={() => setCarta(i)}><img src={ARTE.trama} alt="" /><b>{TRAMAS[k].nome}</b><small>{TRAMAS[k].texto}</small></button>)}
              </div>
              {lider && (carta === null ? <p>Toque em uma carta e depois em quem vai recebê-la.</p> : <Alvos ids={todos.filter((p) => p !== eu)} nome={nome} onClick={(p) => { moves.dar(carta, p); setCarta(null); }} />)}
            </>
          )}
        </section>
      )}

      {G.fase === 'time' && lider && !G.falta.length && (
        <section className="fs-cartao">
          <h3><img className="rs-selo" src={ARTE.lider} alt="" /> Quem vai na missão? ({escolha.length}/{tam})</h3>
          <Alvos ids={todos} nome={nome} eu={eu} marcados={escolha} onClick={alternar} />
          <button type="button" className="ft-btn" disabled={escolha.length !== tam} onClick={() => moves.propor(escolha)}>Propor equipe</button>
        </section>
      )}

      {G.fase === 'voto' && (
        <section className="fs-cartao">
          <h3>Equipe proposta por {nome(G.lider)}</h3>
          <p className="rs-equipe">{lista(G.time)}</p>
          {eu && !esperaAbertos && (
            <div className="fs-btns">
              {(['s', 'n'] as const).map((v) => <button key={v} type="button" className="rs-voto" aria-pressed={G.votos[eu] === v} disabled={votei && G.formadores.includes(eu)} onClick={() => moves.votar(v)}><img src={v === 's' ? ARTE.sim : ARTE.nao} alt="" />{v === 's' ? 'Aprovar' : 'Rejeitar'}</button>)}
            </div>
          )}
        </section>
      )}

      {emMissao && (
        <section className="fs-cartao">
          <h3>Em missão</h3>
          <p className="rs-equipe">{lista(G.time)}</p>
          {G.fase === 'missao' && naEquipe && !joguei && (
            // Os dois botões aparecem para todos da equipe: quem olha de lado não descobre o papel.
            <div className="fs-btns">
              <button type="button" className="rs-carta" onClick={() => moves.jogar('s')}><img src={ARTE.sucesso} alt="" />Sucesso</button>
              <button type="button" className="rs-carta" onClick={() => (mau ? moves.jogar('f') : setAviso(true))}><img src={ARTE.sabotagem} alt="" />Sabotar</button>
            </div>
          )}
          {aviso && !joguei && <p className="fs-erro" role="alert">Do seu lado só dá para jogar Sucesso.</p>}
          {G.fase === 'missao' && naEquipe && joguei && <p className="fs-mudo">Carta entregue.</p>}
          {G.holofote && <p><b>Holofote em {nome(G.holofote)}</b>{G.cartas[G.holofote] ? `: jogou ${G.cartas[G.holofote] === 'f' ? 'Sabotar' : 'Sucesso'}` : ': a carta será aberta'}</p>}
          {G.fase !== 'holofote' && <p className="fs-mudo">{Object.keys(G.cartas).length} de {G.time.length} cartas entregues</p>}
        </section>
      )}

      {G.fase === 'assassino' && papel === 'assassino' && (
        <section className="fs-cartao">
          <h3>Quem é Merlin?</h3>
          <Alvos ids={todos.filter((p) => p !== eu && G.sabe?.[p] !== 'mau')} nome={nome} marcados={escolha} onClick={(p) => setEscolha([p])} />
          <button type="button" className="ft-btn ft-btn--verm" disabled={!escolha.length} onClick={() => moves.assassinar(escolha[0])}>Assassinar</button>
        </section>
      )}

      {fim && (
        <section className="fs-cartao">
          <h3>{G.motivo === 'merlin' ? 'Merlin foi assassinado' : G.motivo === 'rejeicoes' ? 'Cinco equipes rejeitadas' : G.vencedor === 'resistencia' ? 'Três missões cumpridas' : 'Três missões sabotadas'}</h3>
          <ul className="rs-revelacao">
            {todos.map((p) => <li key={p} data-mau={G.espioes.includes(p) || undefined}><img src={retrato(G.papeis[p], p)} alt="" /><b>{nome(p)}</b><small>{PAPEIS[G.papeis[p]].nome}</small></li>)}
          </ul>
        </section>
      )}

      {(comCartas.length > 0 || G.avisos.length > 0) && !fim && (
        <section className="rs-ultima" aria-label="Cartas de Trama">
          <h3>Trama na mesa</h3>
          <ul>
            {comCartas.map((p) => <li key={p}>{nome(p)}: {[...(G.formadores.includes(p) ? [TRAMAS.opiniao.nome] : []), ...G.maos[p].map((k) => TRAMAS[k].nome)].join(', ')}</li>)}
          </ul>
          {G.avisos.map((a, i) => <p key={i}>{nome(a.por)}: {TRAMAS[a.k].nome}{a.alvo ? ` → ${nome(a.alvo)}` : ''}</p>)}
        </section>
      )}

      {G.votacao && (
        <motion.section key={G.votacao.n} className="rs-ultima" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-label="Última votação">
          <h3>Última votação: equipe {G.votacao.vetou ? `derrubada por ${nome(G.votacao.vetou)}` : G.votacao.aprovada ? 'aprovada' : 'rejeitada'}</h3>
          <p>{nome(G.votacao.lider)} propôs {lista(G.votacao.time)}</p>
          <ul>{todos.map((p) => <li key={p}><img src={G.votacao!.votos[p] === 's' ? ARTE.sim : ARTE.nao} alt={G.votacao!.votos[p] === 's' ? 'Aprovou' : 'Rejeitou'} />{nome(p)}</li>)}</ul>
        </motion.section>
      )}
    </Mesa>
  );
}
