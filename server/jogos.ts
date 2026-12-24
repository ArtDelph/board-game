import type { Game } from 'boardgame.io';
import { games } from '../games/index';
import { cabe, faixa } from '../games/types';

/** Jogos como o servidor os registra: o boardgame.io recusa sala com quantidade de pessoas que o jogo não aceita. */
export const jogosServidor: Game[] = games.map(({ game, meta }) => ({
  ...game,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  validateSetupData: (dados: unknown, n: number) => (cabe(meta, n) ? game.validateSetupData?.(dados, n) : `numPlayers: ${meta.nome} aceita ${faixa(meta)}`),
}));
