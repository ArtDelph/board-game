import type { Game } from 'boardgame.io';
import { games } from '../games/index';
import { cabe, faixa } from '../games/types';

/** O histórico de jogadas chega ao navegador de todos: marca toda jogada para só o autor ver os argumentos (a tela não usa o histórico). */
type Jogadas = NonNullable<Game['moves']>;
const discretas = (m?: Jogadas): Jogadas | undefined => m && Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'function' ? { move: v, redact: true } : { ...v, redact: true }]));
type Turno = Game['turn'];
const turnoDiscreto = (t: Turno): Turno => t && { ...t, ...(t.stages ? { stages: Object.fromEntries(Object.entries(t.stages).map(([k, s]) => [k, s.moves ? { ...s, moves: discretas(s.moves) } : s])) } : {}) };
const discreto = (g: Game): Game => ({
  ...g,
  ...(g.moves ? { moves: discretas(g.moves) } : {}),
  ...(g.turn ? { turn: turnoDiscreto(g.turn) } : {}),
  ...(g.phases ? { phases: Object.fromEntries(Object.entries(g.phases).map(([k, f]) => [k, { ...f, ...(f.moves ? { moves: discretas(f.moves) } : {}), ...(f.turn ? { turn: turnoDiscreto(f.turn) } : {}) }])) } : {}),
});

/** Jogos como o servidor os registra: o boardgame.io recusa sala com quantidade de pessoas que o jogo não aceita. */
export const jogosServidor: Game[] = games.map(({ game, meta }) => ({
  ...discreto(game),
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  validateSetupData: (dados: unknown, n: number) => (cabe(meta, n) ? game.validateSetupData?.(dados, n) : `numPlayers: ${meta.nome} aceita ${faixa(meta)}`),
}));
