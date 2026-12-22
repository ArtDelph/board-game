import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Escopa (Scopa): 2 jogadores (1x1) ou 4 (duplas 0&2 x 1&3), 40 cartas (sem 8, 9 e 10). Carta = 'naipe_valor'; 'x' = oculta.
// Valores: 1..7 = numero; valete 8, dama 9, rei 10. Ouros = diamond.
export type Etapa = 'jogando' | 'fim';
export interface Resumo { cartas: number[]; ouros: number[]; setebello: number; primiera: number[]; escopas: [number, number]; vencCartas: number; vencOuros: number; vencPrim: number }
export interface EscopaState {
  maos: Record<string, string[]>;
  mesa: string[];
  monte: string[];
  /** Cartas capturadas por time (0 = jogadores 0 e 2; 1 = jogadores 1 e 3). */
  capt: [string[], string[]];
  escopas: [number, number];
  /** Time que capturou por ultimo (leva o resto da mesa). */
  ultimo: number | null;
  dealer: string;
  etapa: Etapa;
  /** Ultima jogada, para destaque. */
  ultima: { p: string; c: string; captura: string[]; escopa: boolean } | null;
  resumo: Resumo | null;
  /** Pontos ganhos na ultima mao e placar de partida por time. */
  ganho: [number, number];
  placar: [number, number];
  alvo: number;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const VALS = ['1', '2', '3', '4', '5', '6', '7', 'jack', 'queen', 'king'];
const NUM: Record<string, number> = { jack: 8, queen: 9, king: 10 };
const PRIM: Record<string, number> = { '7': 21, '6': 18, '1': 16, '5': 15, '4': 14, '3': 13, '2': 12, jack: 10, queen: 10, king: 10 };
export const valorDe = (c: string) => { const v = c.split('_')[1]; return NUM[v] ?? Number(v); };
export const naipeDe = (c: string) => c.split('_')[0];
export const time = (p: string) => Number(p) % 2;

type Ctxt = { G: EscopaState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] }; events: { endTurn: (a?: { next: string }) => void } };
const proximo = (ctx: Ctx, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.playOrder.length];

/** Capturas validas ao jogar `carta` sobre `mesa`: mesmo valor (obrigatorio, uma carta) ou soma. Vazio = largar na mesa. */
export function opcoes(mesa: string[], carta: string): string[][] {
  const v = valorDe(carta);
  const iguais = mesa.filter((m) => valorDe(m) === v);
  if (iguais.length) return iguais.map((m) => [m]);
  const res: string[][] = [];
  for (let mask = 1; mask < 1 << mesa.length; mask++) {
    const sub = mesa.filter((_, i) => mask & (1 << i));
    if (sub.reduce((s, m) => s + valorDe(m), 0) === v) res.push(sub);
  }
  return res;
}

function primiera(cartas: string[]): number {
  let total = 0;
  for (const n of NAIPES) {
    const cs = cartas.filter((c) => naipeDe(c) === n);
    if (!cs.length) return 0; // sem os 4 naipes nao ha primiera
    total += Math.max(...cs.map((c) => PRIM[c.split('_')[1]]));
  }
  return total;
}

const maior = (a: number, b: number) => (a === b ? -1 : a > b ? 0 : 1);

function pontuar(G: EscopaState): { ganho: [number, number]; resumo: Resumo } {
  const [a, b] = G.capt;
  const cartas = [a.length, b.length];
  const ouros = [a.filter((c) => naipeDe(c) === 'diamond').length, b.filter((c) => naipeDe(c) === 'diamond').length];
  const setebello = a.includes('diamond_7') ? 0 : b.includes('diamond_7') ? 1 : -1;
  const prim = [primiera(a), primiera(b)];
  const vencCartas = maior(cartas[0], cartas[1]);
  const vencOuros = maior(ouros[0], ouros[1]);
  const vencPrim = prim[0] === 0 && prim[1] === 0 ? -1 : maior(prim[0], prim[1]);
  const ganho: [number, number] = [G.escopas[0], G.escopas[1]];
  for (const w of [vencCartas, vencOuros, vencPrim, setebello]) if (w >= 0) ganho[w] += 1;
  return { ganho, resumo: { cartas, ouros, setebello, primiera: prim, escopas: [...G.escopas] as [number, number], vencCartas, vencOuros, vencPrim } };
}

function darMaos(G: EscopaState, ctx: Ctx) {
  for (const p of ctx.playOrder) G.maos[p] = G.monte.splice(0, 3);
}

function distribuir(G: EscopaState, ctx: Ctx, random: Ctxt['random'], dealer: string) {
  G.monte = random.Shuffle(NAIPES.flatMap((n) => VALS.map((v) => `${n}_${v}`)));
  G.mesa = G.monte.splice(0, 4);
  G.capt = [[], []];
  G.escopas = [0, 0];
  G.ultimo = null;
  G.ultima = null;
  G.dealer = dealer;
  G.etapa = 'jogando';
  darMaos(G, ctx);
}

const jogar = ({ G, ctx, playerID, events }: Ctxt, carta: string, captura: string[] = []) => {
  if (G.etapa !== 'jogando' || !G.maos[playerID]?.includes(carta)) return INVALID_MOVE;
  const ops = opcoes(G.mesa, carta);
  if (ops.length === 0 ? captura.length !== 0 : !ops.some((o) => o.length === captura.length && o.every((m) => captura.includes(m)))) return INVALID_MOVE;
  G.maos[playerID].splice(G.maos[playerID].indexOf(carta), 1);
  let escopa = false;
  if (captura.length) {
    G.mesa = G.mesa.filter((m) => !captura.includes(m));
    G.capt[time(playerID)].push(carta, ...captura);
    G.ultimo = time(playerID);
    const ultimaJogada = G.monte.length === 0 && ctx.playOrder.every((p) => G.maos[p].length === 0);
    if (G.mesa.length === 0 && !ultimaJogada) { escopa = true; G.escopas[time(playerID)] += 1; }
  } else G.mesa.push(carta);
  G.ultima = { p: playerID, c: carta, captura, escopa };

  if (ctx.playOrder.every((p) => G.maos[p].length === 0)) {
    if (G.monte.length) darMaos(G, ctx);
    else {
      if (G.mesa.length && G.ultimo !== null) { G.capt[G.ultimo].push(...G.mesa); G.mesa = []; }
      const { ganho, resumo } = pontuar(G);
      G.ganho = ganho;
      G.resumo = resumo;
      G.placar = [G.placar[0] + ganho[0], G.placar[1] + ganho[1]];
      G.etapa = 'fim';
    }
  }
  events.endTurn({ next: proximo(ctx, playerID) });
};

const continuar = ({ G, ctx, random, events }: Ctxt) => {
  if (G.etapa !== 'fim') return INVALID_MOVE;
  const dealer = proximo(ctx, G.dealer);
  distribuir(G, ctx, random, dealer);
  events.endTurn({ next: proximo(ctx, dealer) });
};

export const EscopaGame: Game<EscopaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { alvo?: number }) => {
    const G: EscopaState = {
      maos: {}, mesa: [], monte: [], capt: [[], []], escopas: [0, 0], ultimo: null, dealer: ctx.playOrder[0], etapa: 'jogando',
      ultima: null, resumo: null, ganho: [0, 0], placar: [0, 0],
      alvo: Math.min(21, Math.max(1, Math.floor(Number(setupData?.alvo)) || 11)),
    };
    distribuir(G, ctx, random as Ctxt['random'], ctx.playOrder[0]);
    return G;
  },

  moves: { jogar: jogar as any, continuar: continuar as any },

  turn: { order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(proximo(ctx, G.dealer)), next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers } },

  endIf: ({ G, ctx }) => {
    if (G.etapa !== 'fim') return;
    const [a, b] = G.placar;
    if ((a < G.alvo && b < G.alvo) || a === b) return;
    const d = a > b ? 0 : 1;
    return { winner: String(d), vencedores: ctx.playOrder.filter((p) => time(p) === d), placar: G.placar };
  },

  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) maos[p] = p === playerID ? G.maos[p] : G.maos[p].map(() => 'x');
    return { ...G, maos, monte: G.monte.map(() => 'x') };
  },
};
