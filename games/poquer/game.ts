import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Pôquer Texas Hold'em, 2 a 8 jogadores, fichas virtuais. Carta = 'naipe_valor'; 'x' = oculta.
export interface PoquerState {
  fichas: Record<string, number>;
  maos: Record<string, string[]>;
  baralho: string[];
  comunitarias: string[];
  /** Aposta de cada jogador na rodada atual e total na mão. */
  ap: Record<string, number>;
  total: Record<string, number>;
  fold: Record<string, boolean>;
  agiu: Record<string, boolean>;
  naMao: string[];
  /** Maior aposta da rodada e o menor aumento permitido. */
  atual: number;
  minRaise: number;
  rua: 0 | 1 | 2 | 3;
  etapa: 'apostas' | 'fim';
  dealer: string;
  sb: string;
  bb: string;
  vez: string;
  numMao: number;
  /** Valor da big blind da mão. */
  blind: number;
  porNivel: number;
  revelar: string[];
  resultado: { ganhos: Record<string, number>; showdown: boolean } | null;
  acoes: { p: string; t: string }[];
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Ctxt = { G: PoquerState; ctx: Ctx; playerID: string; random: Random; events: { endTurn: (a?: { next: string }) => void } };

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const VALORES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
const VAL: Record<string, number> = { '1': 14, jack: 11, queen: 12, king: 13 };
const val = (c: string) => { const v = c.split('_')[1]; return VAL[v] ?? Number(v); };
const naipeDe = (c: string) => c.split('_')[0];

const NOMES = ['Carta alta', 'Par', 'Dois pares', 'Trinca', 'Sequência', 'Flush', 'Full house', 'Quadra', 'Straight flush'];
const B5 = 15 ** 5;

function score5(cs: string[]): number {
  const v = cs.map(val).sort((a, b) => b - a);
  const flush = cs.every((c) => naipeDe(c) === naipeDe(cs[0]));
  const cnt = new Map<number, number>();
  v.forEach((x) => cnt.set(x, (cnt.get(x) ?? 0) + 1));
  const g = [...cnt.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  let top = 0;
  if (cnt.size === 5) { if (v[0] - v[4] === 4) top = v[0]; else if (v[0] === 14 && v[1] === 5) top = 5; }
  let cat = 0, ks = v;
  if (top && flush) { cat = 8; ks = [top]; }
  else if (g[0][1] === 4) { cat = 7; ks = g.map((x) => x[0]); }
  else if (g[0][1] === 3 && g[1]?.[1] === 2) { cat = 6; ks = g.map((x) => x[0]); }
  else if (flush) cat = 5;
  else if (top) { cat = 4; ks = [top]; }
  else if (g[0][1] === 3) { cat = 3; ks = g.map((x) => x[0]); }
  else if (g[0][1] === 2 && g[1]?.[1] === 2) { cat = 2; ks = g.map((x) => x[0]); }
  else if (g[0][1] === 2) { cat = 1; ks = g.map((x) => x[0]); }
  let s = cat;
  for (let i = 0; i < 5; i++) s = s * 15 + (ks[i] ?? 0);
  return s;
}

/** Melhor mão de 5 entre as cartas dadas (5 a 7). `score` maior vence. */
export function avaliar(cartas: string[]): { score: number; nome: string } {
  let best = -1;
  const n = cartas.length;
  const rec = (i: number, esc: string[]) => {
    if (esc.length === 5) { best = Math.max(best, score5(esc)); return; }
    if (n - i < 5 - esc.length) return;
    rec(i + 1, [...esc, cartas[i]]);
    rec(i + 1, esc);
  };
  rec(0, []);
  const cat = Math.floor(best / B5);
  const royal = cat === 8 && Math.floor(best / 15 ** 4) % 15 === 14;
  return { score: best, nome: royal ? 'Royal flush' : NOMES[cat] };
}

export const potTotal = (G: PoquerState) => G.naMao.reduce((s, p) => s + G.total[p], 0);
export const bigBlind = (numMao: number, porNivel: number) => 20 * 2 ** Math.min(10, Math.floor((numMao - 1) / porNivel));

const idxOrdem = (ctx: Ctx, p: string) => ctx.playOrder.indexOf(p);

function podeAgir(G: PoquerState, p: string) {
  return G.naMao.includes(p) && !G.fold[p] && G.fichas[p] > 0 && (!G.agiu[p] || G.ap[p] < G.atual);
}

function proximoAtor(G: PoquerState, ctx: Ctx, desde: string): string | null {
  const n = ctx.playOrder.length, i0 = idxOrdem(ctx, desde);
  for (let k = 1; k <= n; k++) {
    const p = ctx.playOrder[(i0 + k) % n];
    if (podeAgir(G, p)) return p;
  }
  return null;
}

function colocar(G: PoquerState, p: string, ate: number) {
  const q = Math.max(0, Math.min(ate - G.ap[p], G.fichas[p]));
  G.fichas[p] -= q; G.ap[p] += q; G.total[p] += q;
}

function compra(G: PoquerState, n: number) { G.baralho.pop(); G.comunitarias.push(...G.baralho.splice(-n, n)); }

function finalizar(G: PoquerState, ctx: Ctx) {
  G.etapa = 'fim';
  const rest = G.naMao.filter((p) => !G.fold[p]);
  // devolve a parte da maior aposta que ninguem cobriu
  const ord = [...G.naMao].sort((a, b) => G.total[b] - G.total[a]);
  if (ord.length > 1 && G.total[ord[0]] > G.total[ord[1]]) {
    const d = G.total[ord[0]] - G.total[ord[1]];
    G.total[ord[0]] -= d; G.fichas[ord[0]] += d;
  }
  const showdown = rest.length > 1;
  G.revelar = showdown ? rest : [];
  const ganhos: Record<string, number> = {};
  const score: Record<string, number> = {};
  if (showdown) rest.forEach((p) => { score[p] = avaliar([...G.maos[p], ...G.comunitarias]).score; });
  const niveis = [...new Set(G.naMao.map((p) => G.total[p]).filter((x) => x > 0))].sort((a, b) => a - b);
  const n = ctx.playOrder.length, dI = idxOrdem(ctx, G.dealer);
  const desdeDealer = (ps: string[]) => [...ps].sort((a, b) => ((idxOrdem(ctx, a) - dI + n - 1) % n) - ((idxOrdem(ctx, b) - dI + n - 1) % n));
  let prev = 0, carry = 0;
  niveis.forEach((nv, li) => {
    let fatia = carry; carry = 0;
    G.naMao.forEach((p) => { fatia += Math.min(G.total[p], nv) - Math.min(G.total[p], prev); });
    prev = nv;
    const elig = rest.filter((p) => G.total[p] >= nv);
    if (!elig.length) { if (li === niveis.length - 1) elig.push(...rest); else { carry = fatia; return; } }
    const melhor = showdown ? Math.max(...elig.map((p) => score[p])) : 0;
    const gan = desdeDealer(elig.filter((p) => !showdown || score[p] === melhor));
    const parte = Math.floor(fatia / gan.length);
    let sobra = fatia - parte * gan.length;
    gan.forEach((p) => { const x = parte + (sobra-- > 0 ? 1 : 0); ganhos[p] = (ganhos[p] ?? 0) + x; G.fichas[p] += x; });
  });
  G.resultado = { ganhos, showdown };
  const vivos = ctx.playOrder.filter((p) => G.fichas[p] > 0);
  G.vez = desdeDealer(vivos)[0] ?? G.dealer;
}

/** Define quem age agora; avanca a rodada ou encerra a mao quando preciso. */
function seguir(G: PoquerState, ctx: Ctx, desde: string) {
  for (;;) {
    const rest = G.naMao.filter((p) => !G.fold[p]);
    if (rest.length === 1) return finalizar(G, ctx);
    const prox = proximoAtor(G, ctx, desde);
    if (prox) { G.vez = prox; return; }
    if (G.rua === 3) return finalizar(G, ctx);
    G.rua = (G.rua + 1) as 1 | 2 | 3;
    compra(G, G.rua === 1 ? 3 : 1);
    G.naMao.forEach((p) => { G.ap[p] = 0; G.agiu[p] = false; });
    G.atual = 0; G.minRaise = G.blind;
    if (rest.filter((p) => G.fichas[p] > 0).length < 2) {
      while (G.rua < 3) { G.rua = (G.rua + 1) as 2 | 3; compra(G, 1); }
      return finalizar(G, ctx);
    }
    desde = G.dealer;
  }
}

function iniciarMao(G: PoquerState, ctx: Ctx, random: Random, dealer: string) {
  const vivos = ctx.playOrder.filter((p) => G.fichas[p] > 0);
  const n = vivos.length;
  G.numMao += 1;
  G.blind = bigBlind(G.numMao, G.porNivel);
  G.baralho = random.Shuffle(NAIPES.flatMap((s) => VALORES.map((v) => `${s}_${v}`)));
  G.comunitarias = [];
  G.maos = {}; G.ap = {}; G.total = {}; G.fold = {}; G.agiu = {};
  ctx.playOrder.forEach((p) => { G.ap[p] = 0; G.total[p] = 0; G.fold[p] = false; G.agiu[p] = false; });
  vivos.forEach((p) => { G.maos[p] = [G.baralho.pop()!, G.baralho.pop()!]; });
  G.naMao = vivos;
  G.rua = 0; G.etapa = 'apostas'; G.revelar = []; G.resultado = null; G.acoes = [];
  G.dealer = dealer;
  const d = vivos.indexOf(dealer), at = (i: number) => vivos[(((i % n) + n) % n)];
  const hu = n === 2;
  G.sb = hu ? at(d) : at(d + 1);
  G.bb = hu ? at(d + 1) : at(d + 2);
  colocar(G, G.sb, Math.floor(G.blind / 2));
  colocar(G, G.bb, G.blind);
  G.atual = G.blind; G.minRaise = G.blind;
  seguir(G, ctx, hu ? at(d - 1) : at(d + 2));
}

const log = (G: PoquerState, p: string, t: string) => { G.acoes.push({ p, t }); if (G.acoes.length > 12) G.acoes.shift(); };
const fim = ({ G, ctx, playerID, events }: Ctxt) => { seguir(G, ctx, playerID); events.endTurn({ next: G.vez }); };

function subir(c: Ctxt, total: number, livre: boolean) {
  const { G, playerID: p } = c;
  total = Math.floor(total);
  const q = total - G.ap[p];
  if (!(q > 0) || q > G.fichas[p] || total <= G.atual) return INVALID_MOVE;
  if (!livre && total < G.atual + G.minRaise && q < G.fichas[p]) return INVALID_MOVE;
  const inc = total - G.atual;
  const abrir = G.atual === 0;
  colocar(G, p, total);
  if (inc >= G.minRaise) G.minRaise = inc;
  G.atual = total; G.agiu[p] = true;
  log(G, p, `${abrir ? 'apostou' : 'aumentou para'} ${total}${G.fichas[p] === 0 ? ' (all-in)' : ''}`);
  fim(c);
}

const ativo = (G: PoquerState, p: string) => G.etapa === 'apostas' && G.naMao.includes(p) && !G.fold[p] && G.fichas[p] > 0;

const desistir = (c: Ctxt) => {
  const { G, playerID: p } = c;
  if (!ativo(G, p)) return INVALID_MOVE;
  G.fold[p] = true; log(G, p, 'desistiu'); fim(c);
};
const passar = (c: Ctxt) => {
  const { G, playerID: p } = c;
  if (!ativo(G, p) || G.ap[p] !== G.atual) return INVALID_MOVE;
  G.agiu[p] = true; log(G, p, 'passou'); fim(c);
};
const pagar = (c: Ctxt) => {
  const { G, playerID: p } = c;
  if (!ativo(G, p) || G.ap[p] >= G.atual) return INVALID_MOVE;
  colocar(G, p, G.atual); G.agiu[p] = true;
  log(G, p, `pagou ${G.ap[p]}${G.fichas[p] === 0 ? ' (all-in)' : ''}`); fim(c);
};
const apostar = (c: Ctxt, total: number) => (ativo(c.G, c.playerID) ? subir(c, Number(total), false) : INVALID_MOVE);
const allin = (c: Ctxt) => {
  const { G, playerID: p } = c;
  if (!ativo(G, p)) return INVALID_MOVE;
  const total = G.ap[p] + G.fichas[p];
  if (total <= G.atual) return pagar(c);
  return subir(c, total, true);
};
const continuar = (c: Ctxt) => {
  const { G, ctx, random, events } = c;
  if (G.etapa !== 'fim') return INVALID_MOVE;
  const vivos = ctx.playOrder.filter((p) => G.fichas[p] > 0);
  if (vivos.length < 2) return INVALID_MOVE;
  const dI = idxOrdem(ctx, G.dealer), n = ctx.playOrder.length;
  let dealer = G.dealer;
  for (let k = 1; k <= n; k++) { const p = ctx.playOrder[(dI + k) % n]; if (G.fichas[p] > 0) { dealer = p; break; } }
  iniciarMao(G, ctx, random, dealer);
  events.endTurn({ next: G.vez });
};

export const PoquerGame: Game<PoquerState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { fichas?: number; maosPorNivel?: number }) => {
    const ini = Math.min(100000, Math.max(200, Math.floor(Number(setupData?.fichas)) || 1000));
    const G: PoquerState = {
      fichas: {}, maos: {}, baralho: [], comunitarias: [], ap: {}, total: {}, fold: {}, agiu: {}, naMao: [],
      atual: 0, minRaise: 20, rua: 0, etapa: 'apostas', dealer: ctx.playOrder[0], sb: '', bb: '', vez: ctx.playOrder[0],
      numMao: 0, blind: 20, porNivel: Math.min(20, Math.max(1, Math.floor(Number(setupData?.maosPorNivel)) || 5)),
      revelar: [], resultado: null, acoes: [],
    };
    ctx.playOrder.forEach((p) => { G.fichas[p] = ini; });
    iniciarMao(G, ctx, random as Random, ctx.playOrder[0]);
    return G;
  },

  moves: { desistir: desistir as any, passar: passar as any, pagar: pagar as any, apostar: apostar as any, allin: allin as any, continuar: continuar as any },

  turn: { order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(G.vez), next: ({ G, ctx }) => ctx.playOrder.indexOf(G.vez) } },

  endIf: ({ G, ctx }) => {
    if (G.etapa !== 'fim') return;
    const vivos = ctx.playOrder.filter((p) => G.fichas[p] > 0);
    if (vivos.length === 1) return { winner: vivos[0], fichas: G.fichas };
  },

  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) maos[p] = p === playerID || G.revelar.includes(p) ? G.maos[p] : G.maos[p].map(() => 'x');
    return { ...G, maos, baralho: [] };
  },
};
