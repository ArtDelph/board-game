import type { BoardProps } from 'boardgame.io/react';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { precisa, qtdEspioes, tamanhos, type ResistanceState } from '../../../games/resistance/game';
import { Assentos, Avatar, Comecar, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import './resistance.css';

export function ResistanceBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<ResistanceState>) {
  const nome = nomeDe(matchData);
  const n = ctx.numPlayers;
  const [escolha, setEscolha] = useState<string[]>([]);
  const [vendo, setVendo] = useState(false);
  const [aviso, setAviso] = useState(false);
  const etapa = `${G.fase}-${G.missoes.length}-${G.votacao?.n ?? 0}`;
  useEffect(() => { setEscolha([]); setAviso(false); setVendo(false); }, [etapa]);
  const ultima = G.missoes[G.missoes.length - 1];
  useSomAoMudar(etapa, G.fase === 'fim' ? 'skVitoria' : G.fase === 'voto' ? 'tensao' : G.fase === 'missao' ? 'distribuir' : ultima ? (ultima.falhou ? 'mentira' : 'verdade') : 'virar');

  const fim = G.fase === 'fim';
  const tam = tamanhos(n)[G.missoes.length] ?? 0;
  const espiao = !!eu && G.espioes.includes(eu);
  const lider = eu === G.lider;
  const naEquipe = !!eu && G.time.includes(eu);
  const votei = !!eu && eu in G.votos;
  const joguei = !!eu && eu in G.cartas;
  const lista = (l: string[]) => l.map(nome).join(', ');
  const status =
    G.fase === 'espera' ? 'Esperando começar'
    : G.fase === 'time' ? (lider ? `Você lidera: escolha ${tam} pessoas` : `${nome(G.lider)} está montando a equipe`)
    : G.fase === 'voto' ? (votei ? 'Voto dado. Esperando os outros' : eu ? 'Aprovar a equipe? Vote' : 'A mesa está votando')
    : G.fase === 'missao' ? (naEquipe && !joguei ? 'Você está na missão: jogue sua carta' : 'A equipe está em missão')
    : G.vencedor === 'resistencia' ? 'A Resistência venceu!' : 'Os espiões venceram!';

  const marca = (p: string) =>
    (fim || vendo) && G.espioes.includes(p) ? 'espião'
    : G.fase === 'voto' && p in G.votos ? 'votou'
    : G.fase !== 'espera' && !fim && p === G.lider ? 'líder'
    : G.time.includes(p) && (G.fase === 'voto' || G.fase === 'missao') ? 'equipe' : null;

  const alternar = (p: string) => setEscolha((l) => (l.includes(p) ? l.filter((x) => x !== p) : l.length < tam ? [...l, p] : l));

  return (
    <Mesa titulo="The Resistance" status={status} extra={G.fase === 'espera' ? `${n} jogadores · ${qtdEspioes(n)} espiões` : fim ? undefined : `${qtdEspioes(n)} espiões na mesa`}>
      <Assentos ids={[...ctx.playOrder]} nome={nome} eu={eu} vez={G.fase === 'time' ? G.lider : null} marca={marca} />

      {G.fase === 'espera' && <Comecar arte="resistance" matchData={matchData} eu={eu} onClick={() => moves.comecar()} texto="Há espiões entre vocês. O líder monta equipes, todos votam e a equipe faz a missão em segredo. A Resistência precisa de 3 missões; os espiões, de 3 sabotagens." />}

      {G.fase !== 'espera' && (
        <section className="rs-painel" aria-label="Missões">
          <ol className="rs-missoes">
            {tamanhos(n).map((t, i) => {
              const m = G.missoes[i];
              return (
                <li key={i} data-r={m ? (m.falhou ? 'falhou' : 'ok') : undefined} data-atual={!fim && i === G.missoes.length || undefined}>
                  <small>Missão {i + 1}</small>
                  <b>{m ? (m.falhou ? '✕' : '✓') : t}</b>
                  <small>{m ? (m.sabotagens === 1 ? '1 sabotagem' : `${m.sabotagens} sabotagens`) : precisa(n, i) === 2 ? '2 p/ falhar' : 'pessoas'}</small>
                </li>
              );
            })}
          </ol>
          <p className="rs-rejeicoes" aria-label={`${G.rejeicoes} de 5 equipes rejeitadas`}>
            <span>Rejeições</span>{[0, 1, 2, 3, 4].map((i) => <i key={i} data-on={i < G.rejeicoes || undefined} />)}
          </p>
        </section>
      )}

      {eu && G.fase !== 'espera' && !fim && (
        <button type="button" className="rs-papel" aria-expanded={vendo} data-espiao={(vendo && espiao) || undefined} onClick={() => setVendo((v) => !v)}>
          {!vendo ? 'Ver meu papel'
            : espiao ? <>Você é <b>espião</b>. Com você: {lista(G.espioes.filter((p) => p !== eu))}. <small>Tocar para esconder</small></>
            : <>Você é da <b>Resistência</b>. <small>Tocar para esconder</small></>}
        </button>
      )}

      {G.fase === 'time' && lider && (
        <section className="fs-cartao">
          <h3>Quem vai na missão? ({escolha.length}/{tam})</h3>
          <div className="rs-urna">
            {ctx.playOrder.map((p) => <button key={p} type="button" className="rs-nome" aria-pressed={escolha.includes(p)} onClick={() => alternar(p)}><Avatar p={p} nome={nome(p)} /><span>{nome(p)}{p === eu ? ' (você)' : ''}</span></button>)}
          </div>
          <button type="button" className="ft-btn" disabled={escolha.length !== tam} onClick={() => moves.propor(escolha)}>Propor equipe</button>
        </section>
      )}

      {G.fase === 'voto' && (
        <section className="fs-cartao">
          <h3>Equipe proposta por {nome(G.lider)}</h3>
          <p className="rs-equipe">{lista(G.time)}</p>
          {eu && (
            <div className="fs-btns">
              <button type="button" className="ft-btn" aria-pressed={G.votos[eu] === 's'} onClick={() => moves.votar('s')}>👍 Aprovar</button>
              <button type="button" className="ft-btn ft-btn--sec" aria-pressed={G.votos[eu] === 'n'} onClick={() => moves.votar('n')}>👎 Rejeitar</button>
            </div>
          )}
        </section>
      )}

      {G.fase === 'missao' && (
        <section className="fs-cartao">
          <h3>Em missão</h3>
          <p className="rs-equipe">{lista(G.time)}</p>
          {naEquipe && !joguei && (
            // Os dois botões aparecem para todos da equipe: quem olha de lado não descobre o papel.
            <div className="fs-btns">
              <button type="button" className="rs-carta" data-c="s" onClick={() => moves.jogar('s')}><b aria-hidden="true">✓</b>Sucesso</button>
              <button type="button" className="rs-carta" data-c="f" onClick={() => (espiao ? moves.jogar('f') : setAviso(true))}><b aria-hidden="true">✕</b>Sabotar</button>
            </div>
          )}
          {aviso && !joguei && <p className="fs-erro" role="alert">A Resistência só pode jogar Sucesso.</p>}
          {naEquipe && joguei && <p className="fs-mudo">Carta entregue.</p>}
          <p className="fs-mudo">{Object.keys(G.cartas).length} de {G.time.length} cartas entregues</p>
        </section>
      )}

      {fim && (
        <section className="fs-cartao">
          <h3>{G.vencedor === 'resistencia' ? 'Três missões cumpridas' : G.rejeicoes >= 5 ? 'Cinco equipes rejeitadas' : 'Três missões sabotadas'}</h3>
          <p>Os espiões eram: <b>{lista(G.espioes)}</b></p>
        </section>
      )}

      {G.votacao && (
        <motion.section key={G.votacao.n} className="rs-ultima" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-label="Última votação">
          <h3>Última votação: equipe {G.votacao.aprovada ? 'aprovada' : 'rejeitada'}</h3>
          <p>{nome(G.votacao.lider)} propôs {lista(G.votacao.time)}</p>
          <ul>{ctx.playOrder.map((p) => <li key={p} data-v={G.votacao!.votos[p]}>{G.votacao!.votos[p] === 's' ? '👍' : '👎'} {nome(p)}</li>)}</ul>
        </motion.section>
      )}
    </Mesa>
  );
}
