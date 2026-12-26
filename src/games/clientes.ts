import { lazy, type ComponentType } from 'react';
import { importar } from '../importar';

type ClienteProps = { matchID?: string; playerID?: string | null; credentials?: string };
type Cliente = ComponentType<ClienteProps>;
const partes: Record<string, () => Promise<unknown>> = {
  'coup': () => import('./coup/Cliente').then((m) => m.CoupClient),
  'xadrez': () => import('./xadrez/Cliente').then((m) => m.XadrezClient),
  'dama': () => import('./dama/Cliente').then((m) => m.DamaClient),
  'dixit': () => import('./dixit/Cliente').then((m) => m.DixitClient),
  'skull': () => import('./skull/Cliente').then((m) => m.SkullClient),
  'loveletter': () => import('./loveletter/Cliente').then((m) => m.LoveLetterClient),
  'vitrine': () => import('./vitrine/Cliente').then((m) => m.VitrineClient),
  'viravira': () => import('./viravira/Cliente').then((m) => m.ViraViraClient),
  'monumentos': () => import('./monumentos/Cliente').then((m) => m.MonumentosClient),
  'imobiliaria': () => import('./imobiliaria/Cliente').then((m) => m.ImobiliariaClient),
  'detetive': () => import('./detetive/Cliente').then((m) => m.DetetiveClient),
  'saboteur': () => import('./saboteur/Cliente').then((m) => m.SaboteurClient),
  'unstable': () => import('./unstable/Cliente').then((m) => m.UnstableClient),
  'unstable-solo': () => import('./unstable-solo/Cliente').then((m) => m.UnstableSoloClient),
  'unstable-oficial': () => import('./unstable-oficial/Cliente').then((m) => m.UnstableOficialClient),
  'exploding-kittens': () => import('./exploding-kittens/Cliente').then((m) => m.ExplodingKittensClient),
  'ito': () => import('./ito/Cliente').then((m) => m.ItoClient),
  'impostor': () => import('./impostor/Cliente').then((m) => m.ImpostorClient),
  'meio': () => import('./meio/Cliente').then((m) => m.MeioClient),
  'ziquizira': () => import('./ziquizira/Cliente').then((m) => m.ZiquiziraClient),
  'cruzamento': () => import('./cruzamento/Cliente').then((m) => m.CruzamentoClient),
  'passo': () => import('./passo/Cliente').then((m) => m.PassoClient),
  'pavio': () => import('./pavio/Cliente').then((m) => m.PavioClient),
  'fileira': () => import('./fileira/Cliente').then((m) => m.FileiraClient),
  'quemsera': () => import('./quemsera/Cliente').then((m) => m.QuemSeraClient),
  'grampo': () => import('./grampo/Cliente').then((m) => m.GrampoClient),
  'termometro': () => import('./termometro/Cliente').then((m) => m.TermometroClient),
  'xepa': () => import('./xepa/Cliente').then((m) => m.XepaClient),
  'beirario': () => import('./beirario/Cliente').then((m) => m.BeiraRioClient),
  'varal': () => import('./varal/Cliente').then((m) => m.VaralClient),
  'pistaunica': () => import('./pistaunica/Cliente').then((m) => m.PistaUnicaClient),
  'ultima': () => import('./ultima/Cliente').then((m) => m.UltimaClient),
  'quintal': () => import('./quintal/Cliente').then((m) => m.QuintalClient),
  'duvido': () => import('./duvido/Cliente').then((m) => m.DuvidoClient),
  'quatro': () => import('./quatro/Cliente').then((m) => m.QuatroClient),
  'balaio': () => import('./balaio/Cliente').then((m) => m.BalaioClient),
  'dizai': () => import('./dizai/Cliente').then((m) => m.DizAiClient),
  'stop': () => import('./stop/Cliente').then((m) => m.StopClient),
  'elo': () => import('./elo/Cliente').then((m) => m.EloClient),
  'rabisco': () => import('./rabisco/Cliente').then((m) => m.RabiscoClient),
  'truco': () => import('./truco/Cliente').then((m) => m.TrucoClient),
  'buraco': () => import('./buraco/Cliente').then((m) => m.BuracoClient),
  'sueca': () => import('./sueca/Cliente').then((m) => m.SuecaClient),
  'poquer': () => import('./poquer/Cliente').then((m) => m.PoquerClient),
  'copas': () => import('./copas/Cliente').then((m) => m.CopasClient),
  'maumau': () => import('./maumau/Cliente').then((m) => m.MauMauClient),
  'mochilao': () => import('./mochilao/Cliente').then((m) => m.MochilaoClient),
  'livre': () => import('./livre/Cliente').then((m) => m.LivreClient),
  'escopa': () => import('./escopa/Cliente').then((m) => m.EscopaClient),
  'fodinha': () => import('./fodinha/Cliente').then((m) => m.FodinhaClient),
  'pife': () => import('./pife/Cliente').then((m) => m.PifeClient),
  'trucomineiro': () => import('./trucomineiro/Cliente').then((m) => m.TrucoMineiroClient),
  'blackjack': () => import('./blackjack/Cliente').then((m) => m.BlackjackClient),
  'cacheta': () => import('./cacheta/Cliente').then((m) => m.CachetaClient),
  'igarape': () => import('./igarape/Cliente').then((m) => m.IgarapeClient),
};

/** Cliente React por id de jogo. Cada um vira um arquivo próprio, baixado só ao abrir a sala. */
export const clientes: Record<string, Cliente> = Object.fromEntries(
  Object.entries(partes).map(([id, f]) => [id, lazy(() => importar(f).then((c) => ({ default: c as Cliente })))]),
);
/** Baixa o jogo antes de precisar (ao abrir a ficha dele). */
export const precarregar = (id: string) => { partes[id]?.().catch(() => {}); };
