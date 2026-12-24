import type { BoardProps } from 'boardgame.io/react';
import { podeBater, ehCoringa, type PifeState } from '../../../games/pife/game';
import { nomeDe } from '../baralho/Mesa';
import { MesaCompra } from '../baralho/MesaCompra';

export function PifeBoard({ G, ctx, moves, playerID, matchData }: BoardProps<PifeState>) {
  const nome = nomeDe(matchData);
  const eu = playerID ?? '0';
  const fimMao = G.fase === 'fimMao';
  const fimJogo = !!ctx.gameover;
  const minha = !!playerID && ctx.currentPlayer === playerID && !fimMao;
  const venc = (ctx.gameover as { vencedores?: string[] } | undefined)?.vencedores ?? [];
  const status = fimMao
    ? (fimJogo ? `Fim da partida: ${venc.map(nome).join(' e ')} venceu!` : `${nome(G.batedor ?? '')} bateu!`)
    : minha ? (G.fase === 'comprar' ? 'Sua vez: compre uma carta' : 'Descarte uma carta (ou bata)') : `Vez de ${nome(ctx.currentPlayer)}`;
  const curTxt = G.curinga === 'nenhum' ? 'Sem curinga' : G.curinga === 'joker' ? 'Curinga: os coringas' : 'Curinga: coringas e 2';
  return (
    <MesaCompra classe="pife" titulo="Pife" G={G} ordem={ctx.playOrder} eu={eu} vez={ctx.currentPlayer} nome={nome} status={status} minha={minha} fim={fimMao} assistindo={!playerID}
      info={<><span>{curTxt}</span><span>Mão {G.maoNum}</span><span>Limite {G.alvo} pts (menos é melhor)</span></>}
      coringa={(c) => ehCoringa(c, G.curinga)} podeBater={(c) => podeBater(G.maos[eu], c, G.curinga)} dicaBater="As 9 cartas restantes devem formar 3 jogos de 3"
      pontos={(p) => `${G.pontos[p]} pts`}
      placar={fimMao && (
        <table className="mb-papel mb-tabela">
          <thead><tr><th /><th>Mão</th><th>Total</th></tr></thead>
          <tbody>{ctx.playOrder.map((p) => <tr key={p}><td>{nome(p)}{venc.includes(p) ? ' (venceu)' : ''}</td><td>+{G.ultima[p] ?? 0}</td><td><b>{G.pontos[p]}</b></td></tr>)}</tbody>
        </table>
      )}
      acoesFim={!fimJogo && (ctx.currentPlayer === playerID
        ? <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.continuar()}>Próxima mão</button>
        : <span className="mb-lance">Aguardando {nome(ctx.currentPlayer)} iniciar a próxima mão.</span>)}
      comprar={() => moves.comprarMonte()} pegar={() => moves.comprarDescarte()} descartar={(c) => moves.descartar(c)} bater={(c) => moves.bater(c)} />
  );
}
