import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { jogadasTruco, sinaisDe, type Sinais } from '../truco/sinais';

// Truco Mineiro: 40 cartas (sem 8, 9, 10), manilhas fixas, mao vale 2, escala 2 > 4 > 6 > 10 > 12.
export type Naipe = 'club' | 'diamond' | 'heart' | 'spade';
export type Valor = '1' | '2' | '3' | '4' | '5' | '6' | '7' | 'jack' | 'queen' | 'king';
export interface CartaTruco { naipe: Naipe; valor: Valor }
export type Etapa = 'dez' | 'jogo' | 'fim';
export interface Jogada { p: string; carta: CartaTruco | null; coberta: boolean }
export interface Pedido { de: number; valor: number; por: string }
export interface Resultado { time: number; valor: number; motivo: 'cartas' | 'correu' | 'dez' }

export interface TrucoMineiroState {
  n: number;
  /** Mao de dez ligada. */
  dez: boolean;
  /** Maos (null = carta oculta no playerView). */
  maos: Record<string, (CartaTruco | null)[]>;
  mesa: Jogada[];
  /** Vencedor de cada rodada (indice do time; -1 = cangou/empate). */
  rodadas: number[];
  vez: string;
  inicioRodada: string;
  maoDe: string;
  valor: number;
  pedido: Pedido | null;
  /** Time que pode pedir o proximo aumento (null = qualquer um). */
  donoAumento: number | null;
  etapa: Etapa;
  dezTime: number | null;
  semTruco: boolean;
  pontos: number[];
  resultado: Resultado | null;
  /** Sinais da mao atual (playerView: so os da propria dupla). */
  sinais?: Sinais;
}

export const ORDEM: Valor[] = ['4', '5', '6', '7', 'queen', 'jack', 'king', '1', '2', '3'];
const NAIPES: Naipe[] = ['club', 'heart', 'spade', 'diamond'];
/** Manilhas fixas: zap (4 paus), 7 copas, espadilha (A espadas), 7 ouros. */
export const FIXAS: CartaTruco[] = [
  { naipe: 'club', valor: '4' }, { naipe: 'heart', valor: '7' }, { naipe: 'spade', valor: '1' }, { naipe: 'diamond', valor: '7' },
];
export const NOME_FIXA = ['Zap', 'Sete de copas', 'Espadilha', 'Sete de ouros'];
export const VALOR_INICIAL = 2;
export const PROXIMO_VALOR: Record<number, number> = { 2: 4, 4: 6, 6: 10, 10: 12 };

export function forca(c: CartaTruco): number {
  const i = FIXAS.findIndex((f) => f.naipe === c.naipe && f.valor === c.valor);
  return i >= 0 ? 110 - i : ORDEM.indexOf(c.valor);
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Ctxt = { G: TrucoMineiroState; ctx: Ctx; playerID: string; random: Random };

const nTimes = (G: TrucoMineiroState) => (G.n === 4 ? 2 : G.n);
export const timeDe = (G: TrucoMineiroState, p: string) => (G.n === 4 ? Number(p) % 2 : Number(p));
const seguinte = (G: TrucoMineiroState, p: string) => String((Number(p) + 1) % G.n);

function baralho(): CartaTruco[] {
  const d: CartaTruco[] = [];
  for (const naipe of NAIPES) for (const valor of ORDEM) d.push({ naipe, valor });
  return d;
}

function finalizar(G: TrucoMineiroState, time: number, valor: number, motivo: Resultado['motivo']) {
  G.pontos[time] += valor;
  G.resultado = { time, valor, motivo };
  G.etapa = 'fim';
  G.pedido = null;
}

function novaMao(G: TrucoMineiroState, random: Random, maoDe: string) {
  const d = random.Shuffle(baralho());
  for (let i = 0; i < G.n; i++) G.maos[String(i)] = [d.pop()!, d.pop()!, d.pop()!];
  G.sinais = {};
  G.maoDe = maoDe;
  G.vez = maoDe;
  G.inicioRodada = maoDe;
  G.mesa = [];
  G.rodadas = [];
  G.valor = VALOR_INICIAL;
  G.pedido = null;
  G.donoAumento = null;
  G.semTruco = false;
  G.dezTime = null;
  G.resultado = null;
  G.etapa = 'jogo';
  if (G.dez && nTimes(G) === 2) {
    const a = G.pontos[0] === 10, b = G.pontos[1] === 10;
    if (a && b) G.semTruco = true; // mao de ferro: vale 2, sem truco
    else if (a || b) { G.etapa = 'dez'; G.dezTime = a ? 0 : 1; G.semTruco = true; }
  }
}

/** Decide a mao pelas rodadas ja jogadas (null = continua). */
function resolverMao(r: number[], maoTime: number): number | null {
  const vit: Record<number, number> = {};
  for (const x of r) if (x >= 0) vit[x] = (vit[x] ?? 0) + 1;
  for (const t of Object.keys(vit)) if (vit[Number(t)] >= 2) return Number(t);
  if (r.length === 2) {
    if (r[0] === -1 && r[1] !== -1) return r[1];
    if (r[0] !== -1 && r[1] === -1) return r[0];
    return null;
  }
  if (r.length === 3) return r[2] !== -1 ? r[2] : r[0] !== -1 ? r[0] : maoTime;
  return null;
}

function fecharRodada(G: TrucoMineiroState) {
  const jog = G.mesa.map((j) => ({ p: j.p, t: timeDe(G, j.p), f: j.coberta ? -1 : forca(j.carta!) }));
  const max = Math.max(...jog.map((j) => j.f));
  const top = jog.filter((j) => j.f === max);
  const venc = new Set(top.map((j) => j.t)).size === 1 ? top[0].t : -1;
  G.rodadas.push(venc);
  const r = resolverMao(G.rodadas, timeDe(G, G.maoDe));
  if (r !== null) { finalizar(G, r, G.valor, 'cartas'); return; }
  G.vez = venc >= 0 ? top[0].p : G.inicioRodada;
  G.inicioRodada = G.vez;
}

const jogar = ({ G, playerID }: Ctxt, idx: number, coberta?: boolean) => {
  if (G.etapa !== 'jogo' || G.pedido || G.vez !== playerID) return INVALID_MOVE;
  const mao = G.maos[playerID];
  if (!Number.isInteger(idx) || idx < 0 || idx >= mao.length) return INVALID_MOVE;
  if (coberta && G.rodadas.length < 1) return INVALID_MOVE;
  if (G.mesa.length === G.n) G.mesa = []; // limpa a rodada anterior
  const [carta] = mao.splice(idx, 1);
  G.mesa.push({ p: playerID, carta, coberta: !!coberta });
  if (G.mesa.length === G.n) fecharRodada(G);
  else G.vez = seguinte(G, playerID);
};

const truco = ({ G, playerID }: Ctxt) => {
  if (G.etapa !== 'jogo' || G.pedido || G.semTruco || G.vez !== playerID || G.valor >= 12) return INVALID_MOVE;
  const t = timeDe(G, playerID);
  if (G.donoAumento !== null && G.donoAumento !== t) return INVALID_MOVE;
  G.pedido = { de: t, valor: PROXIMO_VALOR[G.valor], por: playerID };
};

const aceitar = ({ G, playerID }: Ctxt) => {
  if (G.etapa !== 'jogo' || !G.pedido || timeDe(G, playerID) === G.pedido.de) return INVALID_MOVE;
  G.valor = G.pedido.valor;
  G.donoAumento = timeDe(G, playerID);
  G.pedido = null;
};

const aumentar = ({ G, playerID }: Ctxt) => {
  if (G.etapa !== 'jogo' || !G.pedido || timeDe(G, playerID) === G.pedido.de || G.pedido.valor >= 12) return INVALID_MOVE;
  G.valor = G.pedido.valor;
  G.pedido = { de: timeDe(G, playerID), valor: PROXIMO_VALOR[G.valor], por: playerID };
};

const correr = ({ G, playerID }: Ctxt) => {
  if (G.etapa !== 'jogo' || !G.pedido || timeDe(G, playerID) === G.pedido.de) return INVALID_MOVE;
  finalizar(G, G.pedido.de, G.valor, 'correu');
};

const aceitarDez = ({ G, playerID }: Ctxt) => {
  if (G.etapa !== 'dez' || timeDe(G, playerID) !== G.dezTime) return INVALID_MOVE;
  G.valor = 4;
  G.etapa = 'jogo';
};

const correrDez = ({ G, playerID }: Ctxt) => {
  if (G.etapa !== 'dez' || timeDe(G, playerID) !== G.dezTime) return INVALID_MOVE;
  finalizar(G, 1 - G.dezTime!, 2, 'dez');
};

const continuar = ({ G, random }: Ctxt) => {
  if (G.etapa !== 'fim') return INVALID_MOVE;
  novaMao(G, random, seguinte(G, G.maoDe));
};

export const TrucoMineiroGame: Game<TrucoMineiroState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { dez?: boolean }) => {
    const G: TrucoMineiroState = {
      n: ctx.numPlayers, dez: setupData?.dez !== false,
      maos: {}, mesa: [], rodadas: [], vez: '0', inicioRodada: '0', maoDe: '0', valor: VALOR_INICIAL, pedido: null,
      donoAumento: null, etapa: 'jogo', dezTime: null, semTruco: false, pontos: [], resultado: null,
    };
    G.pontos = Array.from({ length: nTimes(G) }, () => 0);
    novaMao(G, random, '0');
    return G;
  },

  // Todos podem jogar a qualquer momento (a vez e controlada pelo estado, para responder pedidos de truco).
  turn: { activePlayers: ActivePlayers.ALL },

  moves: jogadasTruco({
    jogar, truco, aceitar, aumentar, correr,
    aceitarDez, correrDez, continuar,
  }),

  endIf: ({ G, ctx }) => {
    const t = G.pontos.findIndex((p) => p >= 12);
    if (t < 0) return;
    const vencedores = ctx.playOrder.filter((p) => timeDe(G, p) === t);
    return { winner: vencedores[0], vencedores, pontos: G.pontos };
  },

  // Informacao oculta: maos alheias (exceto o parceiro na mao de dez) e cartas cobertas alheias.
  playerView: ({ G, playerID }) => {
    const maos: TrucoMineiroState['maos'] = {};
    const vePar = G.etapa === 'dez' && playerID !== null && G.dezTime === timeDe(G, playerID);
    for (const p of Object.keys(G.maos)) {
      const visivel = p === playerID || (vePar && timeDe(G, p) === G.dezTime);
      maos[p] = visivel ? G.maos[p] : G.maos[p].map(() => null);
    }
    const mesa = G.mesa.map((j) => (j.coberta && j.p !== playerID ? { ...j, carta: null } : j));
    return { ...G, maos, mesa, sinais: sinaisDe(G, playerID) };
  },
};
