import type { BoardProps } from 'boardgame.io/react';
import { podeBater, ehCoringa, type CachetaState } from '../../../games/cacheta/game';
import { faceDe, letra } from '../baralho/Carta';
import { Mini } from '../baralho/CartaMesa';
import { nomeDe } from '../baralho/Mesa';
import { MesaCompra } from '../baralho/MesaCompra';

export function CachetaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<CachetaState>) {
  const nome = nomeDe(matchData);
  const eu = playerID ?? '0';
  const minha = !!playerID && ctx.currentPlayer === playerID && !G.vencedor;
  const status = G.vencedor ? `${nome(G.vencedor)} bateu!` : minha ? (G.fase === 'comprar' ? 'Sua vez: compre uma carta' : 'Descarte uma carta (ou bata)') : `Vez de ${nome(ctx.currentPlayer)}`;
  return (
    <MesaCompra classe="cacheta" titulo="Cacheta" G={G} ordem={ctx.playOrder} eu={eu} vez={G.vencedor ?? ctx.currentPlayer} nome={nome} status={status} minha={minha} fim={!!G.vencedor} assistindo={!playerID}
      info={G.curinga === 'joker' ? <span>Curinga: os coringas</span>
        : G.curinga === 'vira' && G.vira ? <span>Vira <Mini face={faceDe(G.vira)} /> Curinga: <b>{G.coringaValor === '1' ? 'Ás' : letra(G.coringaValor ?? '')}</b></span> : <span>Sem curinga</span>}
      coringa={(c) => ehCoringa(c, G.curinga, G.coringaValor)} podeBater={(c) => podeBater(G.maos[eu], c, G.curinga, G.coringaValor)} dicaBater="As 9 cartas restantes devem formar só jogos"
      comprar={() => moves.comprarMonte()} pegar={() => moves.comprarDescarte()} descartar={(c) => moves.descartar(c)} bater={(c) => moves.bater(c)} />
  );
}
