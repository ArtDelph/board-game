import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Fodinha: 2 a 8 jogadores, 40 cartas (sem 8, 9 e 10). Carta = 'naipe_valor'; 'x' = oculta.
export type Etapa = 'apostando' | 'jogando' | 'fimRodada';
export interface FodinhaState {
  maos: Record<string, string[]>;
  vidas: Record<string, number>;
  /** Jogadores vivos da rodada, na ordem de aposta/abertura (o ultimo e o distribuidor). */
  jogam: string[];
  dealer: string;
  /** Cartas por mao na rodada. */
  n: number;
  sobe: boolean;
  vira: string;
  manilha: string;
  apostas: Record<string, number>;
  feitas: Record<string, number>;
  vaza: { p: string; c: string }[];
  fechada: boolean;
  vencedorVaza: string | null;
  vazaNum: number;
  etapa: Etapa;
  /** Vidas perdidas na ultima rodada. */
  perdas: Record<string, number>;
  rodada: number;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const VALORES = ['1', '2', '3', '4', '5', '6', '7', 'jack', 'queen', 'king'];
/** Fraca -> forte. */
export const ORDEM = ['4', '5', '6', '7', 'queen', 'jack', 'king', '1', '2', '3'];
/** Naipes da manilha, fraco -> forte. */
export const NAIPE_MANILHA = ['diamond', 'spade', 'heart', 'club'];
export const MAX_MAO = 10;
export const naipeDe = (c: string) => c.split('_')[0];
export const valorDe = (c: string) => c.split('_')[1];
export const manilhaDe = (vira: string) => ORDEM[(ORDEM.indexOf(valorDe(vira)) + 1) % ORDEM.length];
export const forca = (c: string, manilha: string) =>
  valorDe(c) === manilha ? 100 + NAIPE_MANILHA.indexOf(naipeDe(c)) : ORDEM.indexOf(valorDe(c));

type Ctxt = { G: FodinhaState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] }; events: { endTurn: (a?: { next: string }) => void } };

/** Vencedor da vaza: cartas iguais (nao manilha) se anulam; null se todas se anularem. */
export function vencedor(G: FodinhaState): string | null {
  const grupos = new Map<number, string[]>();
  for (const j of G.vaza) { const f = forca(j.c, G.manilha); grupos.set(f, [...(grupos.get(f) ?? []), j.p]); }
  for (const f of [...grupos.keys()].sort((a, b) => b - a)) if (grupos.get(f)!.length === 1) return grupos.get(f)![0];
  return null;
}

function iniciarRodada(G: FodinhaState, ctx: Ctx, random: Ctxt['random']) {
  const vivos = ctx.playOrder.filter((p) => G.vidas[p] > 0);
  // distribuidor: proximo vivo depois do anterior
  const i0 = ctx.playOrder.indexOf(G.dealer);
  let dealer = vivos[0];
  for (let k = 1; k <= ctx.playOrder.length; k++) {
    const p = ctx.playOrder[(i0 + k) % ctx.playOrder.length];
    if (G.vidas[p] > 0) { dealer = p; break; }
  }
  const cap = Math.min(MAX_MAO, Math.floor(39 / vivos.length));
  if (G.rodada === 0) G.n = 1;
  else if (G.sobe) { if (G.n + 1 > cap) { G.sobe = false; G.n = Math.max(1, G.n - 1); } else G.n += 1; }
  else if (G.n - 1 < 1) { G.sobe = true; G.n = Math.min(2, cap); }
  else G.n -= 1;
  G.n = Math.min(G.n, cap);
  G.rodada += 1;
  const emb = random.Shuffle(NAIPES.flatMap((n) => VALORES.map((v) => `${n}_${v}`)));
  G.maos = {};
  ctx.playOrder.forEach((p) => { G.maos[p] = []; });
  vivos.forEach((p, i) => { G.maos[p] = emb.slice(i * G.n, (i + 1) * G.n); });
  G.vira = emb[vivos.length * G.n];
  G.manilha = manilhaDe(G.vira);
  G.dealer = dealer;
  const k = vivos.indexOf(dealer);
  G.jogam = [...vivos.slice(k + 1), ...vivos.slice(0, k + 1)];
  G.apostas = {};
  G.feitas = {};
  G.jogam.forEach((p) => { G.feitas[p] = 0; });
  G.perdas = {};
  G.vaza = [];
  G.fechada = false;
  G.vencedorVaza = null;
  G.vazaNum = 0;
  G.etapa = 'apostando';
}

const proximoJ = (G: FodinhaState, p: string) => G.jogam[(G.jogam.indexOf(p) + 1) % G.jogam.length];

const apostar = ({ G, playerID, events }: Ctxt, valor: number) => {
  if (G.etapa !== 'apostando' || !G.jogam.includes(playerID) || playerID in G.apostas) return INVALID_MOVE;
  const v = Math.floor(Number(valor));
  if (!(v >= 0 && v <= G.n)) return INVALID_MOVE;
  const ultimo = G.jogam[G.jogam.length - 1] === playerID;
  const soma = Object.values(G.apostas).reduce((s, a) => s + a, 0);
  if (ultimo && soma + v === G.n) return INVALID_MOVE;
  G.apostas[playerID] = v;
  if (ultimo) { G.etapa = 'jogando'; events.endTurn({ next: G.jogam[0] }); return; }
  events.endTurn({ next: proximoJ(G, playerID) });
};

const jogar = ({ G, playerID, events }: Ctxt, carta: string) => {
  if (G.etapa !== 'jogando' || !G.jogam.includes(playerID)) return INVALID_MOVE;
  const mao = G.maos[playerID] ?? [];
  // com 1 carta ninguem a ve: o cliente manda 'x' e o servidor joga a unica carta
  const c = G.n === 1 && mao.length === 1 ? mao[0] : carta;
  if (!mao.includes(c)) return INVALID_MOVE;
  if (G.fechada) { G.vaza = []; G.fechada = false; G.vencedorVaza = null; }
  mao.splice(mao.indexOf(c), 1);
  G.vaza.push({ p: playerID, c });
  if (G.vaza.length < G.jogam.length) { events.endTurn({ next: proximoJ(G, playerID) }); return; }
  const v = vencedor(G);
  if (v) G.feitas[v] += 1;
  G.vazaNum += 1;
  G.fechada = true;
  G.vencedorVaza = v;
  const prox = v ?? G.vaza[0].p;
  if (G.vazaNum === G.n) {
    for (const p of G.jogam) {
      const perde = Math.abs(G.apostas[p] - G.feitas[p]);
      G.perdas[p] = perde;
      G.vidas[p] = Math.max(0, G.vidas[p] - perde);
    }
    G.etapa = 'fimRodada';
  }
  events.endTurn({ next: prox });
};

const continuar = ({ G, ctx, random, events }: Ctxt) => {
  if (G.etapa !== 'fimRodada') return INVALID_MOVE;
  iniciarRodada(G, ctx, random);
  events.endTurn({ next: G.jogam[0] });
};

export const FodinhaGame: Game<FodinhaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { vidas?: number }) => {
    const vidas = Math.min(20, Math.max(1, Math.floor(Number(setupData?.vidas)) || 5));
    const G: FodinhaState = {
      maos: {}, vidas: {}, jogam: [], dealer: ctx.playOrder[ctx.playOrder.length - 1], n: 0, sobe: true, vira: '', manilha: '',
      apostas: {}, feitas: {}, vaza: [], fechada: false, vencedorVaza: null, vazaNum: 0, etapa: 'apostando', perdas: {}, rodada: 0,
    };
    ctx.playOrder.forEach((p) => { G.vidas[p] = vidas; });
    iniciarRodada(G, ctx, random as Ctxt['random']);
    return G;
  },

  moves: {
    apostar: { move: apostar as any, client: false },
    jogar: { move: jogar as any, client: false },
    continuar: { move: continuar as any, client: false },
  },

  turn: { order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(G.jogam[0]), next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers } },

  endIf: ({ G, ctx }) => {
    if (G.etapa !== 'fimRodada') return;
    const vivos = ctx.playOrder.filter((p) => G.vidas[p] > 0);
    if (vivos.length > 1) return;
    if (vivos.length === 1) return { winner: vivos[0], vidas: G.vidas };
    return { draw: true, vidas: G.vidas };
  },

  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) {
      const oculta = p === playerID ? G.n === 1 : G.n !== 1 || playerID == null;
      maos[p] = oculta ? G.maos[p].map(() => 'x') : G.maos[p];
    }
    return { ...G, maos };
  },
};
