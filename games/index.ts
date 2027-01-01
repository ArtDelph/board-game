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
import { meta as trucoMeta } from './truco/meta';
import { TrucoGame } from './truco/game';
import { meta as buracoMeta } from './buraco/meta';
import { BuracoGame } from './buraco/game';
import { meta as suecaMeta } from './sueca/meta';
import { SuecaGame } from './sueca/game';
import { meta as cachetaMeta } from './cacheta/meta';
import { CachetaGame } from './cacheta/game';
import { meta as poquerMeta } from './poquer/meta';
import { PoquerGame } from './poquer/game';
import { meta as copasMeta } from './copas/meta';
import { CopasGame } from './copas/game';
import { meta as maumauMeta } from './maumau/meta';
import { MauMauGame } from './maumau/game';
import { meta as blackjackMeta } from './blackjack/meta';
import { BlackjackGame } from './blackjack/game';
import { meta as escopaMeta } from './escopa/meta';
import { EscopaGame } from './escopa/game';
import { meta as fodinhaMeta } from './fodinha/meta';
import { FodinhaGame } from './fodinha/game';
import { meta as pifeMeta } from './pife/meta';
import { PifeGame } from './pife/game';
import { meta as trucomineiroMeta } from './trucomineiro/meta';
import { TrucoMineiroGame } from './trucomineiro/game';
import { meta as loveletterMeta } from './loveletter/meta';
import { LoveLetterGame } from './loveletter/game';
import { meta as mochilaoMeta } from './mochilao/meta';
import { MochilaoGame } from './mochilao/game';
import { meta as impostorMeta } from './impostor/meta';
import { ImpostorGame } from './impostor/game';
import { meta as resistanceMeta } from './resistance/meta';
import { ResistanceGame } from './resistance/game';
import { meta as meioMeta } from './meio/meta';
import { MeioGame } from './meio/game';
import { meta as ziquiziraMeta } from './ziquizira/meta';
import { ZiquiziraGame } from './ziquizira/game';
import { meta as tierupMeta } from './tierup/meta';
import { TierUpGame } from './tierup/game';
import { meta as cruzamentoMeta } from './cruzamento/meta';
import { CruzamentoGame } from './cruzamento/game';
import { meta as passoMeta } from './passo/meta';
import { PassoGame } from './passo/game';
import { meta as pavioMeta } from './pavio/meta';
import { PavioGame } from './pavio/game';
import { meta as fileiraMeta } from './fileira/meta';
import { FileiraGame } from './fileira/game';
import { meta as quemseraMeta } from './quemsera/meta';
import { QuemSeraGame } from './quemsera/game';
import { meta as grampoMeta } from './grampo/meta';
import { GrampoGame } from './grampo/game';
import { meta as termometroMeta } from './termometro/meta';
import { TermometroGame } from './termometro/game';
import { meta as letreiroMeta } from './letreiro/meta';
import { LetreiroGame } from './letreiro/game';
import { meta as namedidaMeta } from './namedida/meta';
import { NaMedidaGame } from './namedida/game';
import { meta as xepaMeta } from './xepa/meta';
import { XepaGame } from './xepa/game';
import { meta as beirarioMeta } from './beirario/meta';
import { BeiraRioGame } from './beirario/game';
import { meta as varalMeta } from './varal/meta';
import { VaralGame } from './varal/game';
import { meta as pistaunicaMeta } from './pistaunica/meta';
import { PistaUnicaGame } from './pistaunica/game';
import { meta as ultimaMeta } from './ultima/meta';
import { UltimaGame } from './ultima/game';
import { meta as quintalMeta } from './quintal/meta';
import { QuintalGame } from './quintal/game';
import { meta as duvidoMeta } from './duvido/meta';
import { DuvidoGame } from './duvido/game';
import { meta as quatroMeta } from './quatro/meta';
import { QuatroGame } from './quatro/game';
import { meta as balaioMeta } from './balaio/meta';
import { BalaioGame } from './balaio/game';
import { meta as flip7Meta } from './flip7/meta';
import { Flip7Game } from './flip7/game';
import { meta as nimmtMeta } from './nimmt/meta';
import { NimmtGame } from './nimmt/game';
import { meta as dizaiMeta } from './dizai/meta';
import { DizAiGame } from './dizai/game';
import { meta as masmorraMeta } from './masmorra/meta';
import { MasmorraGame } from './masmorra/game';
import { meta as stopMeta } from './stop/meta';
import { StopGame } from './stop/game';
import { meta as eloMeta } from './elo/meta';
import { EloGame } from './elo/game';
import { meta as rabiscoMeta } from './rabisco/meta';
import { RabiscoGame } from './rabisco/game';
import { meta as livreMeta } from './livre/meta';
import { LivreGame } from './livre/game';

import { meta as vitrineMeta } from './vitrine/meta';
import { VitrineGame } from './vitrine/game';
import { meta as viraviraMeta } from './viravira/meta';
import { ViraViraGame } from './viravira/game';
import { meta as imobiliariaMeta } from './imobiliaria/meta';
import { ImobiliariaGame } from './imobiliaria/game';
import { meta as monumentosMeta } from './monumentos/meta';
import { MonumentosGame } from './monumentos/game';
import { meta as detetiveMeta } from './detetive/meta';
import { DetetiveGame } from './detetive/game';
import { meta as igarapeMeta } from './igarape/meta';
import { IgarapeGame } from './igarape/game';
import { meta as viacaoMeta } from './viacao/meta';
import { ViacaoGame } from './viacao/game';
import { meta as arraialMeta } from './arraial/meta';
import { ArraialGame } from './arraial/game';
import { meta as quitutesMeta } from './quitutes/meta';
import { QuitutesGame } from './quitutes/game';
import { meta as encantadosMeta } from './encantados/meta';
import { EncantadosGame } from './encantados/game';
import { meta as barracaoMeta } from './barracao/meta';
import { BarracaoGame } from './barracao/game';
import { meta as abissalMeta } from './abissal/meta';
import { AbissalGame } from './abissal/game';
import { meta as aceiroMeta } from './aceiro/meta';
import { AceiroGame } from './aceiro/game';
import { meta as ladrilheiroMeta } from './ladrilheiro/meta';
import { LadrilheiroGame } from './ladrilheiro/game';
import { meta as azulDueloMeta } from './azulduelo/meta';
import { AzulDueloGame } from './azulduelo/game';
import { meta as novecaudasMeta } from './novecaudas/meta';
import { NoveCaudasGame } from './novecaudas/game';
import { meta as dueloMeta } from './duelo/meta';
import { DueloGame } from './duelo/game';
import { meta as draculaMeta } from './dracula/meta';
import { DraculaGame } from './dracula/game';
import { meta as jaipurMeta } from './jaipur/meta';
import { meta as bangduelMeta } from './bangduel/meta';
import { meta as criptaMeta } from './cripta/meta';
import { meta as skyteamMeta } from './skyteam/meta';
import { SkyTeamGame } from './skyteam/game';
import { meta as harmoniesMeta } from './harmonies/meta';
import { HarmoniesGame } from './harmonies/game';
import { JaipurGame } from './jaipur/game';
import { BangDuelGame } from './bangduel/game';
import { meta as olimpiadaMeta } from './olimpiada/meta';
import { OlimpiadaGame } from './olimpiada/game';
import { CriptaGame } from './cripta/game';
import { meta as coroaSalMeta } from './coroasal/meta';
import { CoroaSalGame } from './coroasal/game';
import { meta as wildMeta } from './wildventure/meta';
import { WildVentureGame } from './wildventure/game';
import { meta as bangMeta } from './bang/meta';
import { BangGame } from './bang/game';
import { meta as catanMeta } from './catan/meta';
import { CatanGame } from './catan/game';
import { meta as wingspanMeta } from './wingspan/meta';
import { WingspanGame } from './wingspan/game';
import { meta as flamecraftMeta } from './flamecraft/meta';
import { FcGame as FlamecraftGame } from './flamecraft/game';
import { meta as bombbustersMeta } from './bombbusters/meta';
import { FioGame } from './bombbusters/game';
import { meta as rootMeta } from './root/meta';
import { RootGame } from './root/game';
import { meta as flamecraftdualsMeta } from './flamecraftduals/meta';
import { FcGame } from './flamecraftduals/game';
import { meta as lobisomemMeta } from './lobisomem/meta';
import { LobisomemGame } from './lobisomem/game';

export type { GameMeta };
export interface GameEntry { meta: GameMeta; game: Game }

export const games: GameEntry[] = [
  { meta: coupMeta, game: CoupGame },
  { meta: detetiveMeta, game: DetetiveGame },
  { meta: xadrezMeta, game: XadrezGame },
  { meta: damaMeta, game: DamaGame },
  { meta: monumentosMeta, game: MonumentosGame },
  { meta: imobiliariaMeta, game: ImobiliariaGame },
  { meta: dixitMeta, game: DixitGame },
  { meta: skullMeta, game: SkullGame },
  { meta: loveletterMeta, game: LoveLetterGame },
  { meta: vitrineMeta, game: VitrineGame },
  { meta: viraviraMeta, game: ViraViraGame },
  { meta: saboteurMeta, game: SaboteurGame },
  { meta: unstableMeta, game: UnstableGame },
  { meta: unstableOficialMeta, game: UnstableOficialGame },
  { meta: unstableSoloMeta, game: UnstableSoloGame },
  { meta: ekMeta, game: ExplodingKittensGame },
  { meta: itoMeta, game: ItoGame },
  { meta: impostorMeta, game: ImpostorGame },
  { meta: resistanceMeta, game: ResistanceGame },
  { meta: masmorraMeta, game: MasmorraGame },
  { meta: stopMeta, game: StopGame },
  { meta: dizaiMeta, game: DizAiGame },
  { meta: balaioMeta, game: BalaioGame },
  { meta: flip7Meta, game: Flip7Game },
  { meta: nimmtMeta, game: NimmtGame },
  { meta: quatroMeta, game: QuatroGame },
  { meta: duvidoMeta, game: DuvidoGame },
  { meta: quintalMeta, game: QuintalGame },
  { meta: ultimaMeta, game: UltimaGame },
  { meta: grampoMeta, game: GrampoGame },
  { meta: termometroMeta, game: TermometroGame },
  { meta: letreiroMeta, game: LetreiroGame },
  { meta: namedidaMeta, game: NaMedidaGame },
  { meta: xepaMeta, game: XepaGame },
  { meta: beirarioMeta, game: BeiraRioGame },
  { meta: varalMeta, game: VaralGame },
  { meta: pistaunicaMeta, game: PistaUnicaGame },
  { meta: quemseraMeta, game: QuemSeraGame },
  { meta: fileiraMeta, game: FileiraGame },
  { meta: pavioMeta, game: PavioGame },
  { meta: passoMeta, game: PassoGame },
  { meta: cruzamentoMeta, game: CruzamentoGame },
  { meta: tierupMeta, game: TierUpGame },
  { meta: ziquiziraMeta, game: ZiquiziraGame },
  { meta: meioMeta, game: MeioGame },
  { meta: eloMeta, game: EloGame },
  { meta: rabiscoMeta, game: RabiscoGame },
  { meta: trucoMeta, game: TrucoGame },
  { meta: buracoMeta, game: BuracoGame },
  { meta: suecaMeta, game: SuecaGame },
  { meta: poquerMeta, game: PoquerGame },
  { meta: copasMeta, game: CopasGame },
  { meta: maumauMeta, game: MauMauGame },
  { meta: escopaMeta, game: EscopaGame },
  { meta: fodinhaMeta, game: FodinhaGame },
  { meta: pifeMeta, game: PifeGame },
  { meta: trucomineiroMeta, game: TrucoMineiroGame },
  { meta: blackjackMeta, game: BlackjackGame },
  { meta: cachetaMeta, game: CachetaGame },
  { meta: mochilaoMeta, game: MochilaoGame },
  { meta: livreMeta, game: LivreGame },
  { meta: igarapeMeta, game: IgarapeGame },
  { meta: viacaoMeta, game: ViacaoGame },
  { meta: arraialMeta, game: ArraialGame },
  { meta: quitutesMeta, game: QuitutesGame },
  { meta: encantadosMeta, game: EncantadosGame },
  { meta: barracaoMeta, game: BarracaoGame },
  { meta: abissalMeta, game: AbissalGame },
  { meta: aceiroMeta, game: AceiroGame },
  { meta: ladrilheiroMeta, game: LadrilheiroGame },
  { meta: azulDueloMeta, game: AzulDueloGame },
  { meta: novecaudasMeta, game: NoveCaudasGame },
  { meta: dueloMeta, game: DueloGame },
  { meta: draculaMeta, game: DraculaGame },
  { meta: jaipurMeta, game: JaipurGame },
  { meta: bangduelMeta, game: BangDuelGame },
  { meta: olimpiadaMeta, game: OlimpiadaGame },
  { meta: criptaMeta, game: CriptaGame },
  { meta: skyteamMeta, game: SkyTeamGame },
  { meta: harmoniesMeta, game: HarmoniesGame },
  { meta: coroaSalMeta, game: CoroaSalGame },
  { meta: wildMeta, game: WildVentureGame },
  { meta: bangMeta, game: BangGame },
  { meta: catanMeta, game: CatanGame },
  { meta: wingspanMeta, game: WingspanGame },
  { meta: flamecraftMeta, game: FlamecraftGame },
  { meta: bombbustersMeta, game: FioGame },
  { meta: rootMeta, game: RootGame },
  { meta: flamecraftdualsMeta, game: FcGame },
  { meta: lobisomemMeta, game: LobisomemGame },
];
