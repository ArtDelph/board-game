import type { BoardProps } from 'boardgame.io/react';
import { PROXIMO_VALOR, ORDEM, forca, timeDe, valorManilha, FIXAS, type CartaTruco, type TrucoState } from '../../../games/truco/game';
import { nomeDe } from '../baralho/Mesa';
import { Fixas, MesaTruco, Vira } from './MesaTruco';

const GRITO: Record<number, string> = { 3: 'Truco!', 6: 'Seis!', 9: 'Nove!', 12: 'Doze!' };

export function TrucoBoard({ G, ctx, moves, playerID, matchData }: BoardProps<TrucoState>) {
  const nome = nomeDe(matchData);
  const eu = playerID ?? undefined;
  const meuTime = eu !== undefined ? timeDe(G, eu) : -1;
  const vencedor = (ctx.gameover as { vencedores?: string[] } | undefined)?.vencedores;
  const minhaVez = !!eu && !vencedor && G.vez === eu && G.etapa === 'jogo' && !G.pedido;
  const nomeTime = (t: number) => ctx.playOrder.filter((p) => timeDe(G, p) === t).map(nome).join(' e ');

  const respondendo = !!G.pedido && meuTime >= 0 && meuTime !== G.pedido.de && G.etapa === 'jogo';
  const podeTruco = minhaVez && !G.semTruco && G.valor < 12 && (G.donoAumento === null || G.donoAumento === meuTime);
  const podeAumentar = respondendo && G.pedido!.valor < 12;
  const onzeMeu = G.etapa === 'onze' && meuTime === G.onzeTime;

  const status = vencedor ? `Fim de jogo: ${nomeTime(timeDe(G, vencedor[0]))} venceu!`
    : G.etapa === 'fim' ? (G.resultado ? `${nomeTime(G.resultado.time)} ganha ${G.resultado.valor} ponto(s)${G.resultado.motivo === 'correu' ? ' (adversário correu)' : G.resultado.motivo === 'onze' ? ' (correram da mão de onze)' : ''}` : 'Fim da mão')
    : G.etapa === 'onze' ? (onzeMeu ? 'Mão de onze: jogar valendo 3 ou correr?' : `${nomeTime(G.onzeTime!)} decide a mão de onze…`)
    : G.pedido ? (respondendo ? `${GRITO[G.pedido.valor]} ${nome(G.pedido.por)} pediu ${G.pedido.valor}. Responda!` : `${nome(G.pedido.por)} pediu ${GRITO[G.pedido.valor]} Aguardando resposta…`)
    : G.semTruco && G.rodadas.length === 0 && G.mesa.length === 0 && G.valor === 1 ? (minhaVez ? 'Mão de ferro (sem truco). Sua vez' : `Mão de ferro (sem truco). ${nome(G.vez)} está jogando…`)
    : minhaVez ? `Sua vez: jogue uma carta${podeTruco ? (G.valor < 3 ? ' ou peça truco' : ' ou aumente a aposta') : ''}` : `${nome(G.vez)} está jogando…`;

  return (
    <MesaTruco titulo="Truco Paulista" G={G} ordem={ctx.playOrder} eu={eu} nome={nome} time={(p) => timeDe(G, p)} status={status} fim={G.etapa === 'fim'}
      chamando={minhaVez || respondendo || onzeMeu} minhaVez={minhaVez} manilha={(c) => forca(c as CartaTruco, G.vira, G.modo) >= 100} ordemCartas={ORDEM}
      referencia={G.modo === 'virada' && G.vira ? <Vira c={G.vira} manilha={valorManilha(G.vira)} /> : <Fixas cartas={FIXAS} />}
      jogar={(i, coberta) => moves.jogar(i, coberta)} gritos={GRITO} sinalizar={(s) => moves.sinal(s)}
      acoes={!vencedor && eu && (
        <>
          {podeTruco && <button type="button" className="mb-btn mb-btn--ouro" onClick={() => moves.truco()}>{GRITO[PROXIMO_VALOR[G.valor]]}</button>}
          {respondendo && <button type="button" className="mb-btn" onClick={() => moves.aceitar()}>Aceitar ({G.pedido!.valor})</button>}
          {podeAumentar && <button type="button" className="mb-btn mb-btn--ouro" onClick={() => moves.aumentar()}>{GRITO[PROXIMO_VALOR[G.pedido!.valor]]}</button>}
          {respondendo && <button type="button" className="mb-btn mb-btn--sair" onClick={() => moves.correr()}>Correr</button>}
          {onzeMeu && <button type="button" className="mb-btn" onClick={() => moves.aceitarOnze()}>Jogar (vale 3)</button>}
          {onzeMeu && <button type="button" className="mb-btn mb-btn--sair" onClick={() => moves.correrOnze()}>Correr</button>}
          {G.etapa === 'fim' && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.continuar()}>Próxima mão</button>}
        </>
      )} />
  );
}
