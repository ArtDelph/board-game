import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { COLUNAS, LINHAS, type QuatroState } from '../../../games/quatro/game';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import '../festa/novos.css';
import './quatro.css';

export function QuatroBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<QuatroState>) {
  const nome = nomeDe(matchData);
  const fim = ctx.gameover as { winner?: string; draw?: boolean } | undefined;
  const faltam = !!matchData?.some((m) => !m.name);
  const minha = !fim && !faltam && eu === ctx.currentPlayer;
  useSomAoMudar(G.ultima ?? -1, fim?.winner ? 'skVitoria' : 'virar');
  const status = fim ? (fim.draw ? 'Empate!' : fim.winner === eu ? 'Você venceu!' : `${nome(fim.winner!)} venceu`) : faltam ? 'Esperando o outro jogador' : minha ? 'Sua vez: escolha uma coluna' : `Vez de ${nome(ctx.currentPlayer)}`;

  /** Casa onde a bolinha cairia na coluna `c`. */
  const queda = (c: number) => Array.from({ length: LINHAS }, (_, l) => l * COLUNAS + c).filter((i) => !G.casas[i]).pop();

  return (
    <Mesa titulo="Quatro em Linha" status={status}>
      <Assentos ids={['0', '1']} nome={nome} eu={eu} vez={fim ? null : ctx.currentPlayer} marca={(p) => (p === '0' ? 'vermelho' : 'amarelo')} />
      <div className="qt-tabuleiro" data-eu={eu ?? undefined} data-fim={fim?.winner ? true : undefined}>
        {Array.from({ length: COLUNAS }, (_, c) => (
          <button key={c} type="button" className="qt-coluna" disabled={!minha || !!G.casas[c]} onClick={() => moves.soltar(c)} aria-label={`Coluna ${c + 1}`}>
            {Array.from({ length: LINHAS }, (_, l) => {
              const i = l * COLUNAS + c, dono = G.casas[i];
              return (
                <span key={l} className="qt-casa" data-queda={(minha && i === queda(c)) || undefined}>
                  {dono && <motion.i data-dono={dono} data-linha={G.linha.includes(i) || undefined} data-ultima={G.ultima === i || undefined} initial={G.ultima === i ? { y: `-${(l + 1) * 100}%` } : false} animate={{ y: 0 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }} />}
                </span>
              );
            })}
          </button>
        ))}
      </div>
    </Mesa>
  );
}
