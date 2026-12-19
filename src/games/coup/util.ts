import type { BoardProps } from 'boardgame.io/react';
import type { CoupState, Jogador } from '../../../games/coup/game';
import { temaClassico } from '../../../games/coup/themes/classico';
import { temaFunbox } from '../../../games/coup/themes/funbox';
import { arteDoTema } from '../../../assets/coup';

export type Props = BoardProps<CoupState>;
export const tema = new URLSearchParams(location.search).get('tema') === 'classico' ? temaClassico : temaFunbox;
export const arte = arteDoTema(tema.id);
export const vivo = (j: Jogador) => j.cartas.some((c) => !c.revelada);

export function nomeDe(p: BoardProps<CoupState>['matchData'], id: string): string {
  return p?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
}
