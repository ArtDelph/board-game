import type { Game } from 'boardgame.io';
import type { GameMeta } from './types';
import { meta as coupMeta } from './coup/meta';
import { CoupGame } from './coup/game';
import { meta as xadrezMeta } from './xadrez/meta';
import { XadrezGame } from './xadrez/game';
import { meta as damaMeta } from './dama/meta';
import { DamaGame } from './dama/game';
import { meta as dixitMeta } from './dixit/meta';
import { DixitGame } from './dixit/game';
import { meta as skullMeta } from './skull/meta';
import { SkullGame } from './skull/game';
import { meta as saboteurMeta } from './saboteur/meta';
import { SaboteurGame } from './saboteur/game';

export type { GameMeta };
export interface GameEntry { meta: GameMeta; game: Game }

export const games: GameEntry[] = [
  { meta: coupMeta, game: CoupGame },
  { meta: xadrezMeta, game: XadrezGame },
  { meta: damaMeta, game: DamaGame },
  { meta: dixitMeta, game: DixitGame },
  { meta: skullMeta, game: SkullGame },
  { meta: saboteurMeta, game: SaboteurGame },
];
