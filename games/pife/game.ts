import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Pife: 2-4 jogadores, 9 cartas, 3 jogos de 3. Carta = 'naipe_valor' ou 'joker_red'/'joker_black'; 'x' = oculta.
export type Curinga = 'nenhum' | 'joker' | 'joker2';
export type Fase = 'comprar' | 'descartar' | 'fimMao';
export interface PifeState {
  maos: Record<string, string[]>;
  monte: string[];
  descarte: string[];
  fase: Fase;
  curinga: Curinga;
  dealer: string;
  batedor: string | null;
  /** Pontos acumulados por jogador (menos e melhor). */
  pontos: Record<string, number>;
  /** Pontos feitos na ultima mao. */
  ultima: Record<string, number>;
  maoNum: number;
  alvo: number;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const VALORES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
export const rank = (c: string) => VALORES.indexOf(c.split('_')[1]) + 1;
export const naipeDe = (c: string) => c.split('_')[0];
export const valorDe = (c: string) => c.split('_')[1];
export const ehCoringa = (c: string, curinga: Curinga) =>
  curinga !== 'nenhum' && (c.startsWith('joker') || (curinga === 'joker2' && valorDe(c) === '2'));
export const pontosCarta = (c: string, curinga: Curinga) => (ehCoringa(c, curinga) ? 20 : Math.min(10, rank(c)) === 1 ? 10 : Math.min(10, rank(c)));

/** Trio valido: trinca ou sequencia de 3, com no maximo 1 curinga. */
export function trioValido(cs: string[], curinga: Curinga): boolean {
  if (cs.length !== 3) return false;
  const nat = cs.filter((c) => !ehCoringa(c, curinga));
  if (nat.length < 2) return false;
  if (nat.every((c) => valorDe(c) === valorDe(nat[0])) && new Set(nat.map(naipeDe)).size === nat.length) return true;
  if (new Set(nat.map(naipeDe)).size !== 1 || new Set(nat.map(rank)).size !== nat.length) return false;
  for (let s = 1; s <= 12; s++) {
    if (nat.every((c) => { const r = rank(c); return (r >= s && r <= s + 2) || (r === 1 && s + 2 >= 14); })) return true;
  }
  return false;
}

/** Menor soma de pontos que sobra apos formar o maximo de trios disjuntos. */
export function sobra(mao: string[], curinga: Curinga): number {
  const n = mao.length;
  const trios: number[][] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) if (trioValido([mao[a], mao[b], mao[c]], curinga)) trios.push([a, b, c]);
  const total = mao.reduce((s, c) => s + pontosCarta(c, curinga), 0);
  let melhor = total;
  const dfs = (ini: number, usado: number, cobre: number) => {
    melhor = Math.min(melhor, total - cobre);
    for (let t = ini; t < trios.length && melhor > 0; t++) {
      const m = trios[t].reduce((x, i) => x | (1 << i), 0);
      if (usado & m) continue;
      dfs(t + 1, usado | m, cobre + trios[t].reduce((s, i) => s + pontosCarta(mao[i], curinga), 0));
    }
  };
  dfs(0, 0, 0);
  return melhor;
}

/** Com 10 cartas, descartando `descartada`, as 9 restantes formam 3 jogos? */
export function podeBater(mao: string[], descartada: string, curinga: Curinga): boolean {
  const i = mao.indexOf(descartada);
  if (i < 0 || mao.length !== 10) return false;
  return sobra(mao.filter((_, k) => k !== i), curinga) === 0;
}

type Ctxt = { G: PifeState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] }; events: { endTurn: (a?: { next: string }) => void } };
const proximo = (ctx: Ctx, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.playOrder.length];

function distribuir(G: PifeState, ctx: Ctx, random: Ctxt['random'], dealer: string) {
  const base = NAIPES.flatMap((n) => VALORES.map((v) => `${n}_${v}`));
  if (G.curinga !== 'nenhum') base.push('joker_red', 'joker_black');
  const emb = random.Shuffle(base);
  ctx.playOrder.forEach((p, i) => { G.maos[p] = emb.slice(i * 9, i * 9 + 9); });
  const k = ctx.playOrder.length * 9;
  G.descarte = [emb[k]];
  G.monte = emb.slice(k + 1);
  G.dealer = dealer;
  G.fase = 'comprar';
  G.batedor = null;
}

function garantirMonte(G: PifeState, random: Ctxt['random']) {
  if (G.monte.length > 0 || G.descarte.length < 2) return;
  const topo = G.descarte[G.descarte.length - 1];
  G.monte = random.Shuffle(G.descarte.slice(0, -1));
  G.descarte = [topo];
}

const comprarMonte = ({ G, playerID, random }: Ctxt) => {
  if (G.fase !== 'comprar') return INVALID_MOVE;
  garantirMonte(G, random);
  const c = G.monte.pop();
  if (!c) return INVALID_MOVE;
  G.maos[playerID].push(c);
  G.fase = 'descartar';
};

const comprarDescarte = ({ G, playerID }: Ctxt) => {
  if (G.fase !== 'comprar' || G.descarte.length === 0) return INVALID_MOVE;
  G.maos[playerID].push(G.descarte.pop() as string);
  G.fase = 'descartar';
};

const descartar = ({ G, playerID, events }: Ctxt, carta: string) => {
  if (G.fase !== 'descartar') return INVALID_MOVE;
  const i = G.maos[playerID]?.indexOf(carta);
  if (i === undefined || i < 0) return INVALID_MOVE;
  G.maos[playerID].splice(i, 1);
  G.descarte.push(carta);
  G.fase = 'comprar';
  events.endTurn();
};

const bater = ({ G, ctx, playerID }: Ctxt, carta: string) => {
  if (G.fase !== 'descartar' || !podeBater(G.maos[playerID], carta, G.curinga)) return INVALID_MOVE;
  G.maos[playerID].splice(G.maos[playerID].indexOf(carta), 1);
  G.descarte.push(carta);
  G.batedor = playerID;
  G.fase = 'fimMao';
  for (const p of ctx.playOrder) {
    G.ultima[p] = p === playerID ? 0 : sobra(G.maos[p], G.curinga);
    G.pontos[p] += G.ultima[p];
  }
};

const continuar = ({ G, ctx, playerID, random, events }: Ctxt) => {
  if (G.fase !== 'fimMao' || playerID !== ctx.currentPlayer) return INVALID_MOVE;
  const dealer = proximo(ctx, G.dealer);
  G.maoNum += 1;
  G.ultima = {};
  distribuir(G, ctx, random, dealer);
  events.endTurn({ next: proximo(ctx, dealer) });
};

export const PifeGame: Game<PifeState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { curinga?: string; alvo?: number }) => {
    const curinga: Curinga = setupData?.curinga === 'nenhum' || setupData?.curinga === 'joker2' ? setupData.curinga : 'joker';
    const pontos: Record<string, number> = {};
    ctx.playOrder.forEach((p) => { pontos[p] = 0; });
    const G: PifeState = {
      maos: {}, monte: [], descarte: [], fase: 'comprar', curinga, dealer: ctx.playOrder[0], batedor: null, pontos, ultima: {}, maoNum: 1,
      alvo: Math.min(500, Math.max(20, Math.floor(Number(setupData?.alvo)) || 100)),
    };
    distribuir(G, ctx, random as Ctxt['random'], ctx.playOrder[0]);
    return G;
  },

  moves: { comprarMonte: comprarMonte as any, comprarDescarte: comprarDescarte as any, descartar: descartar as any, bater: bater as any, continuar: continuar as any },

  turn: { order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(proximo(ctx, G.dealer)), next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers } },

  endIf: ({ G, ctx }) => {
    if (G.fase !== 'fimMao' || Math.max(...Object.values(G.pontos)) < G.alvo) return;
    const min = Math.min(...Object.values(G.pontos));
    const venc = ctx.playOrder.filter((p) => G.pontos[p] === min);
    return { winner: venc[0], vencedores: venc, pontos: G.pontos };
  },

  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) maos[p] = p === playerID || G.fase === 'fimMao' ? G.maos[p] : G.maos[p].map(() => 'x');
    return { ...G, maos, monte: G.monte.map(() => 'x') };
  },
};
