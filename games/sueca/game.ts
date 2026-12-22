import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Sueca: 4 jogadores em duplas (0&2 x 1&3), 40 cartas (sem 8, 9 e 10). Carta = 'naipe_valor'; 'x' = oculta.
export type Etapa = 'jogando' | 'fim';
export interface SuecaState {
  maos: Record<string, string[]>;
  /** Vaza atual (ou a ultima, fechada, ate o vencedor jogar). */
  vaza: { p: string; c: string }[];
  fechada: boolean;
  vencedorVaza: string | null;
  /** Carta do trunfo (a ultima do distribuidor, publica). */
  trunfoCarta: string;
  trunfo: string;
  dealer: string;
  /** Pontos de cartas da mao por dupla (0 = jogadores 0&2, 1 = 1&3). */
  pontos: [number, number];
  vazas: number;
  etapa: Etapa;
  /** Resultado da ultima mao: pontos de partida ganhos por dupla. */
  ganho: [number, number];
  /** Placar de partida por dupla. */
  placar: [number, number];
  alvo: number;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const ORDEM = ['1', '7', 'king', 'jack', 'queen', '6', '5', '4', '3', '2'];
const PTS: Record<string, number> = { '1': 11, '7': 10, king: 4, jack: 3, queen: 2 };
export const forca = (c: string) => ORDEM.length - ORDEM.indexOf(c.split('_')[1]);
export const valorCarta = (c: string) => PTS[c.split('_')[1]] ?? 0;
export const naipeDe = (c: string) => c.split('_')[0];
export const dupla = (p: string) => Number(p) % 2;

type Ctxt = { G: SuecaState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] }; events: { endTurn: (a?: { next: string }) => void } };

const proximo = (ctx: Ctx, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.playOrder.length];

/** Cartas que `p` pode jogar agora. */
export function jogaveis(G: SuecaState, p: string): string[] {
  const mao = G.maos[p] ?? [];
  if (G.fechada || G.vaza.length === 0) return mao;
  const n = naipeDe(G.vaza[0].c);
  const mesmo = mao.filter((c) => naipeDe(c) === n);
  return mesmo.length ? mesmo : mao;
}

function vencedor(G: SuecaState): string {
  let m = G.vaza[0];
  for (const j of G.vaza.slice(1)) {
    const a = naipeDe(j.c), b = naipeDe(m.c);
    if ((a === G.trunfo && b !== G.trunfo) || (a === b && forca(j.c) > forca(m.c))) m = j;
  }
  return m.p;
}

function distribuir(G: SuecaState, ctx: Ctx, random: Ctxt['random'], dealer: string) {
  const baralho = NAIPES.flatMap((n) => ['1', '2', '3', '4', '5', '6', '7', 'jack', 'queen', 'king'].map((v) => `${n}_${v}`));
  const emb = random.Shuffle(baralho);
  ctx.playOrder.forEach((p, i) => { G.maos[p] = emb.slice(i * 10, i * 10 + 10); });
  G.dealer = dealer;
  G.trunfoCarta = G.maos[dealer][9];
  G.trunfo = naipeDe(G.trunfoCarta);
  G.vaza = [];
  G.fechada = false;
  G.vencedorVaza = null;
  G.pontos = [0, 0];
  G.vazas = 0;
  G.etapa = 'jogando';
}

const jogar = ({ G, ctx, playerID, events }: Ctxt, carta: string) => {
  if (G.etapa !== 'jogando' || !G.maos[playerID]?.includes(carta) || !jogaveis(G, playerID).includes(carta)) return INVALID_MOVE;
  if (G.fechada) { G.vaza = []; G.fechada = false; G.vencedorVaza = null; }
  G.maos[playerID].splice(G.maos[playerID].indexOf(carta), 1);
  G.vaza.push({ p: playerID, c: carta });
  if (G.vaza.length < 4) { events.endTurn({ next: proximo(ctx, playerID) }); return; }
  const v = vencedor(G);
  G.pontos[dupla(v)] += G.vaza.reduce((s, j) => s + valorCarta(j.c), 0);
  G.vazas += 1;
  G.fechada = true;
  G.vencedorVaza = v;
  if (G.vazas === 10) {
    const [a, b] = G.pontos;
    const pt = (x: number) => (x === 120 ? 4 : x >= 91 ? 2 : x >= 61 ? 1 : 0);
    G.ganho = [pt(a), pt(b)];
    G.placar = [G.placar[0] + G.ganho[0], G.placar[1] + G.ganho[1]];
    G.etapa = 'fim';
  }
  events.endTurn({ next: v });
};

const continuar = ({ G, ctx, random, events }: Ctxt) => {
  if (G.etapa !== 'fim') return INVALID_MOVE;
  const dealer = proximo(ctx, G.dealer);
  distribuir(G, ctx, random, dealer);
  events.endTurn({ next: proximo(ctx, dealer) });
};

export const SuecaGame: Game<SuecaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { vitorias?: number }) => {
    const G: SuecaState = {
      maos: {}, vaza: [], fechada: false, vencedorVaza: null, trunfoCarta: '', trunfo: '', dealer: ctx.playOrder[0],
      pontos: [0, 0], vazas: 0, etapa: 'jogando', ganho: [0, 0], placar: [0, 0],
      alvo: Math.min(10, Math.max(1, Math.floor(Number(setupData?.vitorias)) || 4)),
    };
    distribuir(G, ctx, random as Ctxt['random'], ctx.playOrder[0]);
    return G;
  },

  moves: { jogar: jogar as any, continuar: continuar as any },

  turn: { order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(proximo(ctx, G.dealer)), next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers } },

  endIf: ({ G }) => {
    if (G.placar[0] < G.alvo && G.placar[1] < G.alvo) return;
    const d = G.placar[0] >= G.alvo && G.placar[0] >= G.placar[1] ? 0 : 1;
    return { winner: String(d), vencedores: [String(d), String(d + 2)], placar: G.placar };
  },

  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) maos[p] = p === playerID ? G.maos[p] : G.maos[p].map(() => 'x');
    return { ...G, maos };
  },
};
