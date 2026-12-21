import type { ComponentType } from 'react';
import { CoupClient } from './coup/Cliente';
import { XadrezClient } from './xadrez/Cliente';
import { DamaClient } from './dama/Cliente';
import { DixitClient } from './dixit/Cliente';
import { SkullClient } from './skull/Cliente';
import { SaboteurClient } from './saboteur/Cliente';
import { UnstableClient } from './unstable/Cliente';
import { UnstableSoloClient } from './unstable-solo/Cliente';
import { UnstableOficialClient } from './unstable-oficial/Cliente';
import { ExplodingKittensClient } from './exploding-kittens/Cliente';
import { ItoClient } from './ito/Cliente';

type ClienteProps = { matchID?: string; playerID?: string | null; credentials?: string };
/** Cliente React por id de jogo (separado de games/index.ts, que o servidor tambem importa). */
export const clientes: Record<string, ComponentType<ClienteProps>> = {
  coup: CoupClient as ComponentType<ClienteProps>,
  xadrez: XadrezClient as ComponentType<ClienteProps>,
  dama: DamaClient as ComponentType<ClienteProps>,
  dixit: DixitClient as ComponentType<ClienteProps>,
  skull: SkullClient as ComponentType<ClienteProps>,
  saboteur: SaboteurClient as ComponentType<ClienteProps>,
  unstable: UnstableClient as ComponentType<ClienteProps>,
  'unstable-solo': UnstableSoloClient as ComponentType<ClienteProps>,
  'unstable-oficial': UnstableOficialClient as ComponentType<ClienteProps>,
  'exploding-kittens': ExplodingKittensClient as ComponentType<ClienteProps>,
  ito: ItoClient as ComponentType<ClienteProps>,
};
