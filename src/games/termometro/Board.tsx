import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { erroDica, membros, objetivoMesa, outro, podeMarcar, timeDaVez, TIMES, type TermometroState, type Time } from '../../../games/termometro/game';
import { Assentos, Enviar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import { Termometro } from './Termometro';
import capa from '../../../assets/capas/termometro.svg';
import '../festa/novos.css';
import './termometro.css';

const NOME: Record<Time, string> = { vermelha: 'Equipe Vermelha', azul: 'Equipe Azul' };

export function TermometroBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<TermometroState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  useSomAoMudar(`${G.fase}-${G.rodada}`, G.fase === 'fim' ? 'skVitoria' : G.fase === 'dica' ? 'distribuir' : 'virar');
  // O ponteiro segue o dedo aqui; o servidor recebe quando solta.
  const [local, setLocal] = useState(G.ponteiro);
  useEffect(() => setLocal(G.ponteiro), [G.ponteiro, G.rodada]);

  const espera = G.fase === 'espera';
  const fim = G.fase === 'fim';
  const t = espera ? null : timeDaVez(G);
  const meu = eu != null && G.times ? G.times[eu] : null;
  const souGuia = eu === G.guia;
  const marco = eu != null && G.fase === 'palpite' && podeMarcar(G, eu);
  const aposto = G.fase === 'lado' && meu != null && meu !== t;
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const impede = faltam ? `Falta entrar: ${faltam}` : G.times && TIMES.some((x) => membros(G, x).length < 2) ? 'Cada equipe precisa de pelo menos 2 pessoas' : null;

  const status =
    espera ? (G.times ? 'Montem as equipes' : 'Jogo cooperativo')
    : fim ? (G.venceu === 'mesa' ? 'Vocês venceram!' : G.venceu === 'ninguem' ? 'Não foi desta vez' : `A ${NOME[G.venceu as Time]} venceu!`)
    : G.fase === 'dica' ? (souGuia ? 'Dê uma dica para o ponto marcado' : `${nome(G.guia)} está pensando na dica`)
    : G.fase === 'palpite' ? (marco ? 'Levem o ponteiro até o ponto' : souGuia ? 'Silêncio: deixe marcarem' : `A ${NOME[t!]} está marcando`)
    : aposto ? 'O ponto está para que lado do ponteiro?' : `A ${NOME[outro(t!)]} está apostando`;

  const ultimo = G.historico[G.historico.length - 1];
  const assentos = (ids: string[]) => <Assentos ids={ids} nome={nome} eu={eu} vez={espera || fim ? null : G.guia} marca={(p) => (!espera && !fim && p === G.guia ? 'dica' : null)} />;

  return (
    <Mesa titulo="Termômetro" status={status} seg={seg} extra={espera || fim ? undefined : G.times ? `Rodada ${G.rodada} · meta ${G.meta}` : `Rodada ${G.rodada} de ${G.rodadas}`}>
      {G.times ? (
        <div className="tm-placar">
          {TIMES.map((x) => <section key={x} className="tm-time" data-time={x}><h3>{NOME[x]}: {G.pontos[x]}</h3>{assentos(membros(G, x))}</section>)}
        </div>
      ) : (
        <>
          {assentos(ctx.playOrder)}
          {!espera && <p><b>{G.total}</b> de {objetivoMesa(G.rodadas)} pontos</p>}
        </>
      )}

      {espera && (
        <section className="fs-cartao fs-comecar">
          <img src={capa} alt="" width={260} style={{ maxWidth: '100%', height: 'auto' }} />
          <p>Uma pessoa vê um ponto secreto entre dois opostos e dá uma dica. Os outros marcam onde acham que ele está.</p>
          {eu != null && (
            <div className="fs-btns">
              {meu && <button type="button" className="ft-btn ft-btn--sec" disabled={membros(G, meu).length <= 1} onClick={() => moves.trocarTime()}>Ir para a {NOME[outro(meu)]}</button>}
              <button type="button" className="ft-btn" disabled={!!impede} onClick={() => moves.comecar()}>Começar</button>
            </div>
          )}
          {impede && <p className="fs-mudo">{impede}</p>}
        </section>
      )}

      {!espera && !fim && G.escala && (
        <section className="fs-cartao tm-cartao">
          {G.dica && <p className="tm-dica">“{G.dica}”</p>}
          <Termometro escala={G.escala} alvo={souGuia ? G.alvo : null} valor={G.fase === 'dica' ? null : marco ? local : G.ponteiro}
            onMudar={marco ? setLocal : undefined} onSoltar={(v) => moves.apontar(v)} />
          {G.fase === 'dica' && souGuia && (
            <>
              <Enviar key={G.rodada} rotulo="Sua dica" botao="Enviar dica" max={60} foco valida={(x) => erroDica(G.escala!, x)} onEnviar={(x) => moves.dica(x)} />
              {!G.trocou && <button type="button" className="ft-btn ft-btn--sec" onClick={() => moves.trocarEscala()}>Trocar de escala</button>}
            </>
          )}
          {marco && <button type="button" className="ft-btn" onClick={() => moves.travar(local)}>Travar palpite</button>}
          {aposto && (
            <div className="fs-btns">
              <button type="button" className="ft-btn" onClick={() => moves.apostar('menos')}>Mais para a esquerda</button>
              <button type="button" className="ft-btn ft-btn--verm" onClick={() => moves.apostar('mais')}>Mais para a direita</button>
            </div>
          )}
        </section>
      )}

      {ultimo && (
        <section key={ultimo.rodada} className="fs-cartao tm-cartao" aria-label="Resultado da última rodada">
          <h3>Rodada {ultimo.rodada}: {ultimo.pontos} {ultimo.pontos === 1 ? 'ponto' : 'pontos'}</h3>
          <p>{ultimo.dica ? <>{nome(ultimo.guia)} disse <b>“{ultimo.dica}”</b></> : `${nome(ultimo.guia)} ficou sem dica`}</p>
          <Termometro escala={ultimo.escala} alvo={ultimo.alvo} valor={ultimo.ponteiro} />
          {ultimo.aposta && <p>{ultimo.acertouLado ? 'A rival acertou o lado: +1' : 'A aposta da rival não pontuou'}</p>}
        </section>
      )}
    </Mesa>
  );
}
