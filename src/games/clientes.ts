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
import { TrucoClient } from './truco/Cliente';
import { BuracoClient } from './buraco/Cliente';
import { SuecaClient } from './sueca/Cliente';
import { CachetaClient } from './cacheta/Cliente';
import { PoquerClient } from './poquer/Cliente';
import { CopasClient } from './copas/Cliente';
import { MauMauClient } from './maumau/Cliente';
import { LivreClient } from './livre/Cliente';
import { BlackjackClient } from './blackjack/Cliente';
import { EscopaClient } from './escopa/Cliente';
import { FodinhaClient } from './fodinha/Cliente';
import { PifeClient } from './pife/Cliente';
import { TrucoMineiroClient } from './trucomineiro/Cliente';
import { LoveLetterClient } from './loveletter/Cliente';
import { VitrineClient } from './vitrine/Cliente';
import { ViraViraClient } from './viravira/Cliente';

type ClienteProps = { matchID?: string; playerID?: string | null; credentials?: string };
/** Cliente React por id de jogo (separado de games/index.ts, que o servidor tambem importa). */
export const clientes: Record<string, ComponentType<ClienteProps>> = {
  coup: CoupClient as ComponentType<ClienteProps>,
  xadrez: XadrezClient as ComponentType<ClienteProps>,
  dama: DamaClient as ComponentType<ClienteProps>,
  dixit: DixitClient as ComponentType<ClienteProps>,
  skull: SkullClient as ComponentType<ClienteProps>,
  loveletter: LoveLetterClient as ComponentType<ClienteProps>,
  vitrine: VitrineClient as ComponentType<ClienteProps>,
  viravira: ViraViraClient as ComponentType<ClienteProps>,
  saboteur: SaboteurClient as ComponentType<ClienteProps>,
  unstable: UnstableClient as ComponentType<ClienteProps>,
  'unstable-solo': UnstableSoloClient as ComponentType<ClienteProps>,
  'unstable-oficial': UnstableOficialClient as ComponentType<ClienteProps>,
  'exploding-kittens': ExplodingKittensClient as ComponentType<ClienteProps>,
  ito: ItoClient as ComponentType<ClienteProps>,
  truco: TrucoClient as ComponentType<ClienteProps>,
  buraco: BuracoClient as ComponentType<ClienteProps>,
  sueca: SuecaClient as ComponentType<ClienteProps>,
  poquer: PoquerClient as ComponentType<ClienteProps>,
  copas: CopasClient as ComponentType<ClienteProps>,
  maumau: MauMauClient as ComponentType<ClienteProps>,
  livre: LivreClient as ComponentType<ClienteProps>,
  escopa: EscopaClient as ComponentType<ClienteProps>,
  fodinha: FodinhaClient as ComponentType<ClienteProps>,
  pife: PifeClient as ComponentType<ClienteProps>,
  trucomineiro: TrucoMineiroClient as ComponentType<ClienteProps>,
  blackjack: BlackjackClient as ComponentType<ClienteProps>,
  cacheta: CachetaClient as ComponentType<ClienteProps>,
};
