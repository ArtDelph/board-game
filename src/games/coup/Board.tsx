import { useRef, useState } from 'react';
import './coup.css';
import type { AcaoId, CartaId } from '../../../games/coup/content/cartas';
import { Acoes } from './Acoes';
import { Assento } from './Assento';
import { Duvidas } from './Duvidas';
import { Examinar } from './Examinar';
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
  // Cadeiras em elipse: eu embaixo (90deg), demais em ordem de turno no sentido horario.
  const assentos = eu ? [eu, ...outros] : ordem;
  const cadeiras = assentos.map((id, i) => {
    const ang = ((90 + (i * 360) / assentos.length) * Math.PI) / 180;
    return { id, x: 50 + 40 * Math.cos(ang), y: 50 + 35 * Math.sin(ang), lado: id === eu ? 'eu' : 'outro' };
  });
  const [inicio] = useState(
    () =>
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      ctx.turn <= 1 && G.etapa === 'acao' && !G.pendente && ordem.every((p) => G.jogadores[p].cartas.every((c) => !c.revelada)),
  );
  const { fx, done, dist, pular, onEvento } = useFx(arenaRef, G, eu, assentos, inicio);
  const log = useLog(props, onEvento);
  const emJogo =ordem.reduce((s, p) => s + G.jogadores[p].moedas, 0);

  const alvos = ordem.filter((p) => p !== eu && vivo(G.jogadores[p])).map((id) => ({ id, nome: nome(id) }));
  const minhaVez = !!eu && !vencedor && ctx.currentPlayer === eu && G.etapa === 'acao';

  const status = vencedor
    ? ''
    : G.etapa === 'acao'
      ? minhaVez ? 'Sua vez' : `Vez de ${nome(ctx.currentPlayer)}`
      : pend
        ? `${nome(pend.ator)}: ${tema.acoes[pend.acao]}${pend.alvo ? ` em ${nome(pend.alvo)}` : ''}${stage ? '' : ' — aguardando respostas'}`
        : 'Aguardando escolha de carta';

  return (
    <div className="coup-mesa" data-etapa={G.etapa} data-dist={dist || undefined}>
      <header className="coup-topo">
        <h2>Coup</h2>
        <p role="status" aria-live="polite" className="coup-status" data-minha={minhaVez || stage ? 'sim' : undefined} key={status}>{status}</p>
        {!eu && <span className="coup-espectador">Espectador</span>}
        <Duvidas />
      </header>

      <div className="coup-arena" data-jogadores={cadeiras.length} ref={arenaRef}>
        <Efeitos fx={fx} done={done} onPular={pular} />
        <div className="coup-feltro" aria-hidden="true" />
        <div className="coup-centro-mesa">
          <div className="coup-pilha coup-pilha--tesouro" aria-label={`Tesouro: ${emJogo} moedas em jogo`}>
            <span className="coup-pilha__moedas" aria-hidden="true"><Moeda tamanho={30} /><Moeda tamanho={30} /><Moeda tamanho={30} /></span>
            <small>Tesouro</small>
          </div>
          <div className="coup-pilha coup-pilha--corte" aria-label={`Corte: ${G.corte.length} cartas`}>
            <span className="coup-pilha__cartas" aria-hidden="true"><CartaVerso tamanho={58} /></span>
            <small>Corte · {G.corte.length}</small>
          </div>
        </div>
        {cadeiras.map(({ id, x, y, lado }) => (
          <div key={id} className="coup-cadeira" data-lado={lado} style={{ left: `${x}%`, top: `${y}%` }}>
            <Assento
              id={id}
              nome={nome(id)}
              j={G.jogadores[id]}
              eu={id === eu}
              tamanho={id === eu ? 96 : 60}
              atual={ctx.currentPlayer === id && !vencedor}
              aguardando={aguardando(id)}
              onCarta={id === eu && stage === 'perderInfluencia' ? (i) => moves.revelar(i) : id === eu && stage === 'examinarEntrega' ? (i) => moves.entregar(i) : undefined}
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
            ) : (stage === 'responderAcao' || stage === 'responderBloqueio') && pend ? (
              <Respostas pend={pend} etapa={stage} eu={eu} inquisidor={G.inquisidor} matchData={matchData} moves={moves} />
            ) : minhaVez ? (
              <Acoes moedas={meu.moedas} inquisidor={G.inquisidor} alvos={alvos} onAcao={(a: AcaoId, alvo?: string) => moves[a](...(alvo ? [alvo] : []))} />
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
            <a className="coup-btn coup-btn--primario" href={location.pathname} autoFocus>Voltar ao lobby</a>
          </div>
        </div>
      )}
    </div>
  );
}
