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
import { meta as unstableMeta } from './unstable/meta';
import { UnstableGame } from './unstable/game';
import { meta as unstableOficialMeta } from './unstable-oficial/meta';
import { UnstableOficialGame } from './unstable-oficial/game';
import { meta as unstableSoloMeta } from './unstable-solo/meta';
import { UnstableSoloGame } from './unstable-solo/game';
import { meta as ekMeta } from './exploding-kittens/meta';
import { ExplodingKittensGame } from './exploding-kittens/game';
import { meta as itoMeta } from './ito/meta';
import { ItoGame } from './ito/game';

export type { GameMeta };
export interface GameEntry { meta: GameMeta; game: Game }

export const games: GameEntry[] = [
  { meta: coupMeta, game: CoupGame },
  { meta: xadrezMeta, game: XadrezGame },
  { meta: damaMeta, game: DamaGame },
  { meta: dixitMeta, game: DixitGame },
  { meta: skullMeta, game: SkullGame },
  { meta: saboteurMeta, game: SaboteurGame },
  { meta: unstableMeta, game: UnstableGame },
  { meta: unstableOficialMeta, game: UnstableOficialGame },
  { meta: unstableSoloMeta, game: UnstableSoloGame },
  { meta: ekMeta, game: ExplodingKittensGame },
  { meta: itoMeta, game: ItoGame },
];
