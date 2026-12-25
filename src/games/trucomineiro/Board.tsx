import type { BoardProps } from 'boardgame.io/react';
import { PROXIMO_VALOR, ORDEM, FIXAS, forca, timeDe, type CartaTruco, type TrucoMineiroState } from '../../../games/trucomineiro/game';
import { nomeDe } from '../baralho/Mesa';
import { Fixas, MesaTruco } from '../truco/MesaTruco';

const GRITO: Record<number, string> = { 4: 'Truco!', 6: 'Seis!', 10: 'Dez!', 12: 'Doze!' };

export function TrucoMineiroBoard({ G, ctx, moves, playerID, matchData }: BoardProps<TrucoMineiroState>) {
  const nome = nomeDe(matchData);
  const eu = playerID ?? undefined;
  const meuTime = eu !== undefined ? timeDe(G, eu) : -1;
  const vencedor = (ctx.gameover as { vencedores?: string[] } | undefined)?.vencedores;
  const minhaVez = !!eu && !vencedor && G.vez === eu && G.etapa === 'jogo' && !G.pedido;
  const nomeTime = (t: number) => ctx.playOrder.filter((p) => timeDe(G, p) === t).map(nome).join(' e ');

  const respondendo = !!G.pedido && meuTime >= 0 && meuTime !== G.pedido.de && G.etapa === 'jogo';
  const podeTruco = minhaVez && !G.semTruco && G.valor < 12 && (G.donoAumento === null || G.donoAumento === meuTime);
  const podeAumentar = respondendo && G.pedido!.valor < 12;
  const dezMeu = G.etapa === 'dez' && meuTime === G.dezTime;

  const status = vencedor ? `Fim de jogo: ${nomeTime(timeDe(G, vencedor[0]))} venceu!`
    : G.etapa === 'fim' ? (G.resultado ? `${nomeTime(G.resultado.time)} ganha ${G.resultado.valor} ponto(s)${G.resultado.motivo === 'correu' ? ' (adversário correu)' : G.resultado.motivo === 'dez' ? ' (correram da mão de dez)' : ''}` : 'Fim da mão')
    : G.etapa === 'dez' ? (dezMeu ? 'Mão de dez: veja as cartas do parceiro. Jogar valendo 4 ou correr?' : `${nomeTime(G.dezTime!)} decide a mão de dez…`)
    : G.pedido ? (respondendo ? `${GRITO[G.pedido.valor]} ${nome(G.pedido.por)} pediu ${G.pedido.valor}. Responda!` : `${nome(G.pedido.por)} pediu ${GRITO[G.pedido.valor]} Aguardando resposta…`)
    : G.semTruco && G.rodadas.length === 0 && G.mesa.length === 0 ? (minhaVez ? 'Mão de ferro (sem truco). Sua vez' : `Mão de ferro (sem truco). ${nome(G.vez)} está jogando…`)
    : minhaVez ? `Sua vez: jogue uma carta${podeTruco ? (G.valor < 3 ? ' ou peça truco' : ' ou aumente a aposta') : ''}` : `${nome(G.vez)} está jogando…`;

  return (
    <MesaTruco titulo="Truco Mineiro" G={G} ordem={ctx.playOrder} eu={eu} nome={nome} time={(p) => timeDe(G, p)} status={status} fim={G.etapa === 'fim'}
      chamando={minhaVez || respondendo || dezMeu} minhaVez={minhaVez} manilha={(c) => forca(c as CartaTruco) >= 100} ordemCartas={ORDEM}
      referencia={<Fixas cartas={FIXAS} />} jogar={(i, coberta) => moves.jogar(i, coberta)} gritos={GRITO} sinalizar={(s) => moves.sinal(s)}
      acoes={!vencedor && eu && (
        <>
          {podeTruco && <button type="button" className="mb-btn mb-btn--ouro" onClick={() => moves.truco()}>{GRITO[PROXIMO_VALOR[G.valor]]}</button>}
          {respondendo && <button type="button" className="mb-btn" onClick={() => moves.aceitar()}>Aceitar ({G.pedido!.valor})</button>}
          {podeAumentar && <button type="button" className="mb-btn mb-btn--ouro" title="Aceitar e aumentar" onClick={() => moves.aumentar()}>{GRITO[PROXIMO_VALOR[G.pedido!.valor]]}</button>}
          {respondendo && <button type="button" className="mb-btn mb-btn--sair" onClick={() => moves.correr()}>Correr</button>}
          {dezMeu && <button type="button" className="mb-btn" onClick={() => moves.aceitarDez()}>Jogar (vale 4)</button>}
          {dezMeu && <button type="button" className="mb-btn mb-btn--sair" onClick={() => moves.correrDez()}>Correr (2 ao rival)</button>}
          {G.etapa === 'fim' && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.continuar()}>Próxima mão</button>}
        </>
      )} />
  );
}
