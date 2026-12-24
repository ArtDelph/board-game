import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Copas (Hearts): 4 jogadores individuais, 52 cartas. Carta = 'naipe_valor'; 'x' = oculta.
export type Etapa = 'passe' | 'jogando' | 'fim';
export interface CopasState {
  maos: Record<string, string[]>;
  /** Cartas escolhidas para passar (ocultas dos outros) ate todos escolherem. */
  passe: Record<string, string[]>;
  /** Cartas recebidas no passe da mao (so o dono as ve). */
  recebidas: Record<string, string[]>;
  /** Vaza atual (ou a ultima, fechada, ate o vencedor jogar). */
  vaza: { p: string; c: string }[];
  fechada: boolean;
  vencedorVaza: string | null;
  quebrada: boolean;
  /** Pontos de cartas levadas na mao, por jogador. */
  mao: Record<string, number>;
  /** Pontos somados ao total na ultima mao (ja com a lua). */
  ganho: Record<string, number>;
  total: Record<string, number>;
  lua: string | null;
  vazas: number;
  rodada: number;
  lider: string;
  etapa: Etapa;
  alvo: number;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const ORDEM = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king', '1'];
export const forca = (c: string) => ORDEM.indexOf(c.split('_')[1]);
export const naipeDe = (c: string) => c.split('_')[0];
export const valorCarta = (c: string) => (c === 'spade_queen' ? 13 : naipeDe(c) === 'heart' ? 1 : 0);
export const DIRECOES = ['esquerda', 'direita', 'frente', 'sem passar'];
const OFFSET = [1, 3, 2, 0];
export const direcao = (rodada: number) => rodada % 4;

type Ctxt = { G: CopasState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] }; events: { endTurn: (a?: { next: string }) => void } };

const proximo = (ctx: Ctx, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.playOrder.length];
const donoDoDois = (G: CopasState) => Object.keys(G.maos).find((p) => G.maos[p].includes('club_2')) ?? '0';

/** Cartas que `p` pode jogar agora. */
export function jogaveis(G: CopasState, p: string): string[] {
  const mao = G.maos[p] ?? [];
  const abre = G.fechada || G.vaza.length === 0;
  if (abre) {
    if (G.vazas === 0) return mao.includes('club_2') ? ['club_2'] : mao;
    const sem = mao.filter((c) => naipeDe(c) !== 'heart');
    return !G.quebrada && sem.length ? sem : mao;
  }
  const n = naipeDe(G.vaza[0].c);
  const mesmo = mao.filter((c) => naipeDe(c) === n);
  if (mesmo.length) return mesmo;
  if (G.vazas === 0) { const livres = mao.filter((c) => valorCarta(c) === 0); if (livres.length) return livres; }
  return mao;
}

function vencedor(G: CopasState): string {
  const n = naipeDe(G.vaza[0].c);
  let m = G.vaza[0];
  for (const j of G.vaza.slice(1)) if (naipeDe(j.c) === n && forca(j.c) > forca(m.c)) m = j;
  return m.p;
}

function distribuir(G: CopasState, ctx: Ctx, random: Ctxt['random']) {
  const baralho = NAIPES.flatMap((n) => ORDEM.map((v) => `${n}_${v}`));
  const emb = random.Shuffle(baralho);
  ctx.playOrder.forEach((p, i) => { G.maos[p] = emb.slice(i * 13, i * 13 + 13); G.passe[p] = []; G.recebidas[p] = []; G.mao[p] = 0; G.ganho[p] = 0; });
  G.vaza = [];
  G.fechada = false;
  G.vencedorVaza = null;
  G.quebrada = false;
  G.lua = null;
  G.vazas = 0;
  if (direcao(G.rodada) === 3) { G.etapa = 'jogando'; G.lider = donoDoDois(G); } else { G.etapa = 'passe'; G.lider = ctx.playOrder[0]; }
}

const passar = ({ G, ctx, playerID, events }: Ctxt, cartas: string[]) => {
  if (G.etapa !== 'passe' || !Array.isArray(cartas) || cartas.length !== 3 || new Set(cartas).size !== 3) return INVALID_MOVE;
  if (cartas.some((c) => !G.maos[playerID]?.includes(c))) return INVALID_MOVE;
  G.passe[playerID] = cartas;
  G.maos[playerID] = G.maos[playerID].filter((c) => !cartas.includes(c));
  if (ctx.playOrder.some((p) => G.passe[p].length !== 3)) { events.endTurn({ next: proximo(ctx, playerID) }); return; }
  const off = OFFSET[direcao(G.rodada)];
  ctx.playOrder.forEach((p, i) => {
    const dest = ctx.playOrder[(i + off) % ctx.playOrder.length];
    G.recebidas[dest] = G.passe[p];
  });
  ctx.playOrder.forEach((p) => { G.maos[p] = [...G.maos[p], ...G.recebidas[p]]; G.passe[p] = []; });
  G.etapa = 'jogando';
  G.lider = donoDoDois(G);
  events.endTurn({ next: G.lider });
};

const jogar = ({ G, ctx, playerID, events }: Ctxt, carta: string) => {
  if (G.etapa !== 'jogando' || !G.maos[playerID]?.includes(carta) || !jogaveis(G, playerID).includes(carta)) return INVALID_MOVE;
  if (G.fechada) { G.vaza = []; G.fechada = false; G.vencedorVaza = null; }
  G.maos[playerID].splice(G.maos[playerID].indexOf(carta), 1);
  G.vaza.push({ p: playerID, c: carta });
  if (naipeDe(carta) === 'heart') G.quebrada = true;
  if (G.vaza.length < 4) { events.endTurn({ next: proximo(ctx, playerID) }); return; }
  const v = vencedor(G);
  G.mao[v] += G.vaza.reduce((s, j) => s + valorCarta(j.c), 0);
  G.vazas += 1;
  G.fechada = true;
  G.vencedorVaza = v;
  if (G.vazas === 13) {
    const lua = ctx.playOrder.find((p) => G.mao[p] === 26) ?? null;
    G.lua = lua;
    for (const p of ctx.playOrder) {
      G.ganho[p] = lua ? (p === lua ? 0 : 26) : G.mao[p];
      G.total[p] += G.ganho[p];
    }
    G.etapa = 'fim';
  }
  events.endTurn({ next: v });
};

const continuar = ({ G, ctx, random, events }: Ctxt) => {
  if (G.etapa !== 'fim') return INVALID_MOVE;
  G.rodada += 1;
  distribuir(G, ctx, random);
  events.endTurn({ next: G.lider });
};

export const CopasGame: Game<CopasState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { pontos?: number }) => {
    const zero = Object.fromEntries(ctx.playOrder.map((p) => [p, 0]));
    const G: CopasState = {
      maos: {}, passe: {}, recebidas: {}, vaza: [], fechada: false, vencedorVaza: null, quebrada: false,
      mao: { ...zero }, ganho: { ...zero }, total: { ...zero }, lua: null, vazas: 0, rodada: 0, lider: ctx.playOrder[0], etapa: 'passe',
      alvo: Math.min(200, Math.max(20, Math.floor(Number(setupData?.pontos)) || 100)),
    };
    distribuir(G, ctx, random as Ctxt['random']);
    return G;
  },

  // redact: as cartas do passe nao vao no historico que os outros recebem.
  moves: { passar: { move: passar as any, redact: true }, jogar: jogar as any, continuar: continuar as any },

  turn: { order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(G.lider), next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers } },

  endIf: ({ G, ctx }) => {
    if (G.etapa !== 'fim' || !ctx.playOrder.some((p) => G.total[p] >= G.alvo)) return;
    const min = Math.min(...ctx.playOrder.map((p) => G.total[p]));
    const venc = ctx.playOrder.filter((p) => G.total[p] === min);
    if (venc.length > 1) return; // empate no menor: continua
    return { winner: venc[0], vencedores: venc, total: G.total };
  },

  playerView: ({ G, playerID }) => {
    const oculta = (r: Record<string, string[]>) => Object.fromEntries(Object.entries(r).map(([p, cs]) => [p, p === playerID ? cs : cs.map(() => 'x')]));
    return { ...G, maos: oculta(G.maos), passe: oculta(G.passe), recebidas: oculta(G.recebidas) };
  },
};
