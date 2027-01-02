import { useRef, useState } from 'react';
import './coup.css';
import type { AcaoId, CartaId } from '../../../games/coup/content/cartas';
import { Acoes } from './Acoes';
import { Assento } from './Assento';
import { Examinar } from './Examinar';
import { Desordem } from './Desordem';
import { img } from '../../../assets/coup/CartaFoto';
import { religiaoImpede } from '../../../games/coup/game';
import { acoesDisponiveis, cartasDoJogo, type OpcoesCoup } from '../../../games/coup/content/cartas';
import { Efeitos } from './Efeitos';
import { Log } from './Log';
import { useFx } from './useFx';
import { Respostas } from './Respostas';
import { Troca } from './Troca';
import { useLog } from './useLog';
import { arte, nomeDe, tema, vivo, type Props } from './util';

export function CoupBoard(props: Props) {
  const { G, ctx, moves, playerID, matchData } = props;
  const arenaRef = useRef<HTMLDivElement>(null);
  const nome = (id: string) => nomeDe(matchData, id);
  const ordem = ctx.playOrder;
  const eu = playerID ?? null;
  const minhaPos = eu ? ordem.indexOf(eu) : 0;
  const outros = ordem.map((_, i) => ordem[(minhaPos + 1 + i) % ordem.length]).filter((p) => p !== eu);
  const stage = eu ? ((ctx.activePlayers?.[eu] as string | undefined) ?? null) : null;
  const meu = eu ? G.jogadores[eu] : null;
  const pend = G.pendente;
  const vencedor = (ctx.gameover as { winner?: string } | undefined)?.winner;
  const aguardando = (p: string) => !!ctx.activePlayers?.[p];
  const { Moeda, CartaVerso } = arte;
  // Eu embaixo; adversarios em arco na parte de cima (nunca colidem comigo), em ordem de turno da esquerda p/ direita.
  const assentos = eu ? [eu, ...outros] : ordem;
  const cadeiras = assentos.map((id, i) => {
    if (id === eu) return { id, x: 50, y: 100, lado: 'eu' };
    const k = eu ? i - 1 : i, n = eu ? assentos.length - 1 : assentos.length;
    const graus = n === 1 ? 270 : 195 + (k * 150) / (n - 1);
    const ang = (graus * Math.PI) / 180;
    return { id, x: 50 + 42 * Math.cos(ang), y: 2 + 40 * (1 + Math.sin(ang)), lado: 'outro' };
  });
  const [inicio] = useState(
    () =>
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      ctx.turn <= 1 && G.etapa === 'acao' && !G.pendente && ordem.every((p) => G.jogadores[p].cartas.every((c) => !c.revelada)),
  );
  const { fx, done, dist, pular, onEvento } = useFx(arenaRef, G, eu, assentos, inicio);
  const log = useLog(props, onEvento);
  const emJogo =ordem.reduce((s, p) => s + G.jogadores[p].moedas, 0);

  const alvos = ordem.filter((p) => p !== eu && vivo(G.jogadores[p])).map((id) => ({ id, nome: nome(id), moedas: G.jogadores[id].moedas }));
  const opts: OpcoesCoup = { inquisidor: G.inquisidor, embaixador: G.embaixador, duque: G.duque, reforma: G.reforma, inquisicao: G.inquisicao, marcador: G.marcador, desordemIneficaz: G.desordemIneficaz };
  const minhaVez = !!eu && !vencedor && ctx.currentPlayer === eu && G.etapa === 'acao';

  const status = vencedor
    ? ''
    : G.etapa === 'acao'
      ? minhaVez ? ((meu?.moedas ?? 0) >= 10 ? 'Sua vez: com 10 moedas, o Golpe é obrigatório' : 'Sua vez: escolha uma ação') : `Vez de ${nome(ctx.currentPlayer)}`
      : pend
        ? `${nome(pend.ator)}: ${tema.acoes[pend.acao]}${pend.alvo ? ` em ${nome(pend.alvo)}` : ''}${stage ? '. Sua resposta?' : ' — aguardando respostas'}`
        : stage ? 'Sua escolha' : 'Aguardando escolha de carta';

  return (
    <div className="coup-mesa" data-etapa={G.etapa} data-dist={dist || undefined}>
      <header className="coup-topo">
        <h2>Coup</h2>
        <p role="status" aria-live="polite" className="coup-status" data-minha={minhaVez || stage ? 'sim' : undefined} key={status}>{status}</p>
        {!eu && <span className="coup-espectador">Espectador</span>}
      </header>

      <div className="coup-arena" data-jogadores={cadeiras.length} ref={arenaRef}>
        <Efeitos fx={fx} done={done} onPular={pular} />
        <div className="coup-area">
        <div className="coup-centro-mesa">
          <div className="coup-pilha coup-pilha--tesouro" aria-label={`Tesouro: ${emJogo} moedas em jogo`}>
            <span className="coup-pilha__moedas" aria-hidden="true"><Moeda tamanho={40} /><Moeda tamanho={40} /><Moeda tamanho={40} /></span>
            <small>Tesouro</small>
          </div>
          <div className="coup-pilha coup-pilha--corte" aria-label={`Corte: ${G.corte.length} cartas`}>
            <span className="coup-pilha__cartas" aria-hidden="true"><CartaVerso tamanho={76} /></span>
            <small>Corte · {G.corte.length}</small>
          </div>
          {G.reforma && (
            <div className="coup-asilo" aria-label={`Asilo: ${G.asilo ?? 0} moedas`}>
              <img src={img('asilo')} alt="" />
              <small>Asilo</small>
              <span className="coup-asilo__n">{G.asilo ?? 0} {(G.asilo ?? 0) === 1 ? 'moeda' : 'moedas'}</span>
            </div>
          )}
          {G.inquisicao && <span className="coup-marcador">Marcador: {(G.marcador ?? 'inquisidor') === 'inquisidor' ? 'Inquisidor' : 'Duque'}</span>}
        </div>
        <div className="coup-oponentes">
        {cadeiras.filter((c) => c.lado !== 'eu').map(({ id, lado }) => (
          <div key={id} className="coup-cadeira" data-lado={lado}>
            <Assento
              id={id}
              nome={nome(id)}
              j={G.jogadores[id]}
              eu={id === eu}
              tamanho={id === eu ? 96 : 60}
              atual={ctx.currentPlayer === id && !vencedor}
              aguardando={aguardando(id)}
              religiao={G.religiao?.[id]}
              onCarta={id === eu && stage === 'desordemEntrega' ? (i) => moves.entregarDesordem(i) : id === eu && stage === 'perderInfluencia' ? (i) => moves.revelar(i) : id === eu && stage === 'examinarEntrega' ? (i) => moves.entregar(i) : undefined}
            />
          </div>
        ))}
        </div>
        </div>
        {cadeiras.filter((c) => c.lado === 'eu').map(({ id, x, y, lado }) => (
          <div key={id} className="coup-cadeira" data-lado={lado} style={{ left: `${x}%`, top: `${y}%` }}>
            <Assento
              id={id}
              nome={nome(id)}
              j={G.jogadores[id]}
              eu={id === eu}
              tamanho={id === eu ? 96 : 60}
              atual={ctx.currentPlayer === id && !vencedor}
              aguardando={aguardando(id)}
              religiao={G.religiao?.[id]}
              onCarta={id === eu && stage === 'desordemEntrega' ? (i) => moves.entregarDesordem(i) : id === eu && stage === 'perderInfluencia' ? (i) => moves.revelar(i) : id === eu && stage === 'examinarEntrega' ? (i) => moves.entregar(i) : undefined}
            />
          </div>
        ))}
      </div>

      <div className="coup-base">
      <div className="coup-centro">
        <Log itens={log} />
      </div>

      {meu && eu && (
        <div className="coup-eu">
          <div className="coup-painel">
            {vencedor ? null : stage === 'perderInfluencia' ? (
              <p className="coup-aviso coup-aviso--alerta" role="alert">Escolha uma das suas cartas para perder.</p>
            ) : stage === 'desordemEntrega' ? (
              <p className="coup-aviso coup-aviso--alerta" role="alert">{pend ? nome(pend.ator) : 'O Bufão'} causa Desordem. Escolha qual carta sua entregar.</p>
            ) : stage === 'desordemTroca' && pend?.compradas?.[0] ? (
              <Desordem
                minhas={meu.cartas.map((c, i) => ({ i, id: c.id as CartaId, revelada: c.revelada })).filter((c) => !c.revelada && c.id).map(({ i, id }) => ({ i, id }))}
                corte={pend.compradas[0] as CartaId}
                tomada={pend.tomada?.carta ?? null}
                alvo={pend.alvo ? nome(pend.alvo) : 'o alvo'}
                onConcluir={(t, pegar, paraAlvo) => moves.concluirDesordem(t, pegar, paraAlvo)}
              />
            ) : stage === 'dividendosDeclarar' ? (
              <section className="coup-resposta" aria-label="Dividendos">
                <h3 className="coup-titulo coup-titulo--resp">{pend ? nome(pend.ator) : 'Alguém'} declara Dividendos</h3>
                <p className="coup-aviso">Declare o {tema.cartas[G.duque ?? 'burgues'].nome} para ganhar 1 moeda (você pode ser contestado).</p>
                <div className="coup-resposta__btns" role="group">
                  <button type="button" className="coup-resp coup-resp--bloquear" onClick={() => moves.declararDividendos()}><span>Declarar<small>Reivindicar o personagem</small></span></button>
                  <button type="button" className="coup-resp coup-resp--passar" onClick={() => moves.passarDividendos()}><span>Passar<small>Não declarar</small></span></button>
                </div>
              </section>
            ) : stage === 'examinarEntrega' ? (
              <p className="coup-aviso coup-aviso--alerta" role="alert">{pend ? nome(pend.ator) : 'O Inquisidor'} vai examinar uma carta sua. Escolha qual entregar.</p>
            ) : stage === 'examinarDecisao' && pend?.alvo ? (
              <Examinar carta={pend.exame?.carta ?? null} alvo={nome(pend.alvo)} onDecidir={(t) => moves.decidir(t)} />
            ) : stage === 'trocar' && pend?.compradas ? (
              <Troca
                maos={meu.cartas.filter((c) => !c.revelada).map((c) => c.id as CartaId | null)}
                compradas={pend.compradas}
                onConcluir={(m) => moves.concluirTroca(m)}
              />
            ) : stage === 'escolhaInicial' ? (
              <section className="coup-resposta" aria-label="Carta inicial">
                <h3 className="coup-titulo coup-titulo--resp">Escolha sua carta inicial</h3>
                <p className="coup-aviso">Setup de 2 jogadores: guarde 1 personagem (o resto sai do jogo). Você também recebe 1 sorteada.</p>
                <div className="coup-resposta__btns" role="group">
                  {cartasDoJogo(opts).map((id) => (
                    <button key={id} type="button" className="coup-resp coup-resp--bloquear" onClick={() => moves.escolher(id)}>
                      <arte.CartaFrente id={id} tamanho={56} tema={tema} />
                      <span>{tema.cartas[id].nome}<small>Guardar</small></span>
                    </button>
                  ))}
                </div>
              </section>
            ) : stage === 'escolherAlegante' && pend?.empate ? (
              <section className="coup-resposta" aria-label="Escolher alegante">
                <h3 className="coup-titulo coup-titulo--resp">Empate entre alegantes</h3>
                <p className="coup-aviso">Mais de um jogador alegou o Inquisidor com o mesmo número de moedas. Escolha quem vale.</p>
                <div className="coup-resposta__btns" role="group">
                  {pend.empate.map((p) => (
                    <button key={p} type="button" className="coup-resp coup-resp--bloquear" onClick={() => moves.escolher(p)}><span>{nome(p)}<small>Vale a alegação deste</small></span></button>
                  ))}
                </div>
              </section>
            ) : (stage === 'responderAcao' || stage === 'responderBloqueio' || stage === 'dividendosContestar') && pend ? (
              <Respostas pend={pend} etapa={stage} eu={eu} opts={opts} matchData={matchData} moves={moves} />
            ) : minhaVez && G.etapa !== 'escolhaInicial' ? (
              <Acoes moedas={meu.moedas} ordem={acoesDisponiveis(opts)} alvos={alvos} mao={meu.cartas.flatMap((c) => (!c.revelada && c.id ? [c.id as CartaId] : []))} placar={ordem.filter((p) => vivo(G.jogadores[p])).map((id) => ({ id, nome: nome(id), moedas: G.jogadores[id].moedas }))} onAcao={(a: AcaoId, ...args: string[]) => moves[a](...args)} religiaoImpede={(id: string) => !!G.reforma && eu !== null && religiaoImpede(G, eu, id)} />
            ) : (
              <p className="coup-aviso coup-aviso--espera">
                {G.etapa === 'acao' ? `${nome(ctx.currentPlayer)} está escolhendo uma ação…` : 'Aguardando os outros jogadores…'}
              </p>
            )}
          </div>
        </div>
      )}
      </div>

      {vencedor !== undefined && (
        <div className="coup-vitoria" role="alertdialog" aria-modal="true" aria-labelledby="coup-vitoria-tit">
          <div className="coup-vitoria__card" data-eu={vencedor === eu ? 'sim' : 'nao'}>
            <span className="coup-vitoria__selo" aria-hidden="true"><Moeda tamanho={64} /></span>
            <p className="coup-vitoria__pre">Fim de jogo</p>
            <h2 id="coup-vitoria-tit">{vencedor === eu ? 'Você venceu!' : `${nome(vencedor)} venceu!`}</h2>
            <p className="coup-vitoria__sub">
              {vencedor === eu ? 'Última influência de pé na corte.' : 'Foi a última influência de pé na corte.'}
              {' '}{ctx.turn} turnos.
            </p>
            <a className="coup-btn coup-btn--primario" href={location.pathname} autoFocus>Voltar ao início</a>
          </div>
        </div>
      )}
    </div>
  );
}
