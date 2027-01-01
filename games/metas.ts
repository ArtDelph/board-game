import type { GameMeta } from './types';
import { meta as coupMeta } from './coup/meta';
import { meta as xadrezMeta } from './xadrez/meta';
import { meta as damaMeta } from './dama/meta';
import { meta as dixitMeta } from './dixit/meta';
import { meta as skullMeta } from './skull/meta';
import { meta as saboteurMeta } from './saboteur/meta';
import { meta as unstableMeta } from './unstable/meta';
import { meta as unstableOficialMeta } from './unstable-oficial/meta';
import { meta as unstableSoloMeta } from './unstable-solo/meta';
import { meta as ekMeta } from './exploding-kittens/meta';
import { meta as itoMeta } from './ito/meta';
import { meta as trucoMeta } from './truco/meta';
import { meta as buracoMeta } from './buraco/meta';
import { meta as suecaMeta } from './sueca/meta';
import { meta as cachetaMeta } from './cacheta/meta';
import { meta as poquerMeta } from './poquer/meta';
import { meta as copasMeta } from './copas/meta';
import { meta as maumauMeta } from './maumau/meta';
import { meta as blackjackMeta } from './blackjack/meta';
import { meta as escopaMeta } from './escopa/meta';
import { meta as fodinhaMeta } from './fodinha/meta';
import { meta as pifeMeta } from './pife/meta';
import { meta as trucomineiroMeta } from './trucomineiro/meta';
import { meta as loveletterMeta } from './loveletter/meta';
import { meta as mochilaoMeta } from './mochilao/meta';
import { meta as impostorMeta } from './impostor/meta';
import { meta as resistanceMeta } from './resistance/meta';
import { meta as meioMeta } from './meio/meta';
import { meta as ziquiziraMeta } from './ziquizira/meta';
import { meta as tierupMeta } from './tierup/meta';
import { meta as cruzamentoMeta } from './cruzamento/meta';
import { meta as passoMeta } from './passo/meta';
import { meta as pavioMeta } from './pavio/meta';
import { meta as fileiraMeta } from './fileira/meta';
import { meta as quemseraMeta } from './quemsera/meta';
import { meta as grampoMeta } from './grampo/meta';
import { meta as termometroMeta } from './termometro/meta';
import { meta as letreiroMeta } from './letreiro/meta';
import { meta as namedidaMeta } from './namedida/meta';
import { meta as xepaMeta } from './xepa/meta';
import { meta as beirarioMeta } from './beirario/meta';
import { meta as varalMeta } from './varal/meta';
import { meta as pistaunicaMeta } from './pistaunica/meta';
import { meta as ultimaMeta } from './ultima/meta';
import { meta as quintalMeta } from './quintal/meta';
import { meta as duvidoMeta } from './duvido/meta';
import { meta as quatroMeta } from './quatro/meta';
import { meta as balaioMeta } from './balaio/meta';
import { meta as flip7Meta } from './flip7/meta';
import { meta as nimmtMeta } from './nimmt/meta';
import { meta as dizaiMeta } from './dizai/meta';
import { meta as masmorraMeta } from './masmorra/meta';
import { meta as stopMeta } from './stop/meta';
import { meta as eloMeta } from './elo/meta';
import { meta as rabiscoMeta } from './rabisco/meta';
import { meta as livreMeta } from './livre/meta';
import { meta as vitrineMeta } from './vitrine/meta';
import { meta as viraviraMeta } from './viravira/meta';
import { meta as imobiliariaMeta } from './imobiliaria/meta';
import { meta as monumentosMeta } from './monumentos/meta';
import { meta as detetiveMeta } from './detetive/meta';
import { meta as igarapeMeta } from './igarape/meta';
import { meta as viacaoMeta } from './viacao/meta';
import { meta as arraialMeta } from './arraial/meta';
import { meta as quitutesMeta } from './quitutes/meta';
import { meta as encantadosMeta } from './encantados/meta';
import { meta as barracaoMeta } from './barracao/meta';
import { meta as abissalMeta } from './abissal/meta';
import { meta as aceiroMeta } from './aceiro/meta';
import { meta as ladrilheiroMeta } from './ladrilheiro/meta';
import { meta as azulDueloMeta } from './azulduelo/meta';
import { meta as novecaudasMeta } from './novecaudas/meta';
import { meta as dueloMeta } from './duelo/meta';
import { meta as draculaMeta } from './dracula/meta';
import { meta as jaipurMeta } from './jaipur/meta';
import { meta as bangduelMeta } from './bangduel/meta';
import { meta as olimpiadaMeta } from './olimpiada/meta';
import { meta as criptaMeta } from './cripta/meta';
import { meta as skyteamMeta } from './skyteam/meta';
import { meta as harmoniesMeta } from './harmonies/meta';
import { meta as coroaSalMeta } from './coroasal/meta';
import { meta as wildMeta } from './wildventure/meta';
import { meta as bangMeta } from './bang/meta';
import { meta as catanMeta } from './catan/meta';
import { meta as wingspanMeta } from './wingspan/meta';
import { meta as flamecraftMeta } from './flamecraft/meta';
import { meta as bombbustersMeta } from './bombbusters/meta';
import { meta as rootMeta } from './root/meta';
import { meta as flamecraftdualsMeta } from './flamecraftduals/meta';
import { meta as lobisomemMeta } from './lobisomem/meta';

/** Catálogo leve (só metadados) para o front: importar `games/index.ts` traria o motor de todos os jogos no primeiro carregamento. */
export const catalogo: { meta: GameMeta }[] = [
  { meta: coupMeta },
  { meta: detetiveMeta },
  { meta: xadrezMeta },
  { meta: damaMeta },
  { meta: monumentosMeta },
  { meta: imobiliariaMeta },
  { meta: dixitMeta },
  { meta: skullMeta },
  { meta: loveletterMeta },
  { meta: vitrineMeta },
  { meta: viraviraMeta },
  { meta: saboteurMeta },
  { meta: unstableMeta },
  { meta: unstableOficialMeta },
  { meta: unstableSoloMeta },
  { meta: ekMeta },
  { meta: itoMeta },
  { meta: impostorMeta },
  { meta: resistanceMeta },
  { meta: masmorraMeta },
  { meta: stopMeta },
  { meta: dizaiMeta },
  { meta: balaioMeta },
  { meta: flip7Meta },
  { meta: nimmtMeta },
  { meta: quatroMeta },
  { meta: duvidoMeta },
  { meta: quintalMeta },
  { meta: ultimaMeta },
  { meta: grampoMeta },
  { meta: termometroMeta },
  { meta: letreiroMeta },
  { meta: namedidaMeta },
  { meta: xepaMeta },
  { meta: beirarioMeta },
  { meta: varalMeta },
  { meta: pistaunicaMeta },
  { meta: quemseraMeta },
  { meta: fileiraMeta },
  { meta: pavioMeta },
  { meta: passoMeta },
  { meta: cruzamentoMeta },
  { meta: tierupMeta },
  { meta: ziquiziraMeta },
  { meta: meioMeta },
  { meta: eloMeta },
  { meta: rabiscoMeta },
  { meta: trucoMeta },
  { meta: buracoMeta },
  { meta: suecaMeta },
  { meta: poquerMeta },
  { meta: copasMeta },
  { meta: maumauMeta },
  { meta: escopaMeta },
  { meta: fodinhaMeta },
  { meta: pifeMeta },
  { meta: trucomineiroMeta },
  { meta: blackjackMeta },
  { meta: cachetaMeta },
  { meta: mochilaoMeta },
  { meta: livreMeta },
  { meta: igarapeMeta },
  { meta: viacaoMeta },
  { meta: arraialMeta },
  { meta: quitutesMeta },
  { meta: encantadosMeta },
  { meta: barracaoMeta },
  { meta: abissalMeta },
  { meta: aceiroMeta },
  { meta: ladrilheiroMeta },
  { meta: azulDueloMeta },
  { meta: novecaudasMeta },
  { meta: dueloMeta },
  { meta: draculaMeta },
  { meta: jaipurMeta },
  { meta: bangduelMeta },
  { meta: olimpiadaMeta },
  { meta: criptaMeta },
  { meta: skyteamMeta },
  { meta: harmoniesMeta },
  { meta: coroaSalMeta },
  { meta: wildMeta },
  { meta: bangMeta },
  { meta: catanMeta },
  { meta: wingspanMeta },
  { meta: flamecraftMeta },
  { meta: bombbustersMeta },
  { meta: rootMeta },
  { meta: flamecraftdualsMeta },
  { meta: lobisomemMeta },
];
