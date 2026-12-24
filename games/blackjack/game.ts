import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, ActivePlayers } from 'boardgame.io/core';
import { meta } from './meta';

// Blackjack: 1 a 6 jogadores contra a banca automatica. Carta = 'naipe_valor'; 'x' = oculta.
export type Fase = 'apostas' | 'jogando' | 'fim';
export type Res = 'blackjack' | 'ganha' | 'perde' | 'empate' | 'estourou';
export interface Mao { c: string[]; b: number; fim: boolean; dob?: boolean; split?: boolean; res?: Res; delta?: number }
export interface BlackjackState {
  /** Sapato (oculto ao cliente: vem vazio; ver `sapatoN`). */
  sapato: string[];
  sapatoN: number;
  banca: string[];
  maos: Record<string, Mao[]>;
  fichas: Record<string, number>;
  /** Aposta da rodada por jogador (0 = ainda nao apostou). */
  aposta: Record<string, number>;
  ativos: string[];
  fase: Fase;
  vez: string;
  vezMao: number;
  rodada: number;
  rodadasMax: number;
  minAposta: number;
  fichasIni: number;
  encerrado: boolean;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const VALORES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
export const pontosCarta = (c: string) => { const v = c.split('_')[1]; return v === '1' ? 11 : ['jack', 'queen', 'king'].includes(v) ? 10 : Number(v); };
export function total(cs: string[]): number {
  let t = 0, a = 0;
  for (const c of cs) { if (c === 'x') continue; const p = pontosCarta(c); t += p; if (p === 11) a++; }
  while (t > 21 && a > 0) { t -= 10; a--; }
  return t;
}
const naturalBanca = (cs: string[]) => cs.length === 2 && total(cs) === 21;
export const natural = (h: Mao) => !h.split && naturalBanca(h.c);
export const podeDobrar = (G: BlackjackState, p: string, h: Mao) => h.c.length === 2 && !h.dob && (G.fichas[p] ?? 0) >= h.b;
export const podeDividir = (G: BlackjackState, p: string) => {
  const hs = G.maos[p] ?? [];
  return hs.length === 1 && hs[0].c.length === 2 && pontosCarta(hs[0].c[0]) === pontosCarta(hs[0].c[1]) && (G.fichas[p] ?? 0) >= hs[0].b;
};

type Rnd = { Shuffle: <T>(a: T[]) => T[] };
type Ctxt = { G: BlackjackState; ctx: Ctx; playerID: string; random: Rnd };

const novoSapato = (random: Rnd) => random.Shuffle(Array.from({ length: 6 }, () => NAIPES.flatMap((n) => VALORES.map((v) => `${n}_${v}`))).flat());
const compra = (G: BlackjackState) => {
  if (!G.sapato.length) G.sapato = Array.from({ length: 6 }, () => NAIPES.flatMap((n) => VALORES.map((v) => `${n}_${v}`))).flat();
  return G.sapato.pop() as string;
};
const calcAtivos = (G: BlackjackState, ctx: Ctx) => ctx.playOrder.filter((p) => (G.fichas[p] ?? 0) >= G.minAposta);

function liquidar(G: BlackjackState) {
  G.fase = 'fim';
  const bt = total(G.banca), bn = naturalBanca(G.banca);
  for (const p of G.ativos) for (const h of G.maos[p]) {
    const t = total(h.c);
    let ret = 0; let res: Res;
    if (t > 21) res = 'estourou';
    else if (natural(h)) { if (bn) { res = 'empate'; ret = h.b; } else { res = 'blackjack'; ret = h.b + Math.floor(h.b * 1.5); } }
    else if (bn) res = 'perde';
    else if (bt > 21 || t > bt) { res = 'ganha'; ret = 2 * h.b; }
    else if (t === bt) { res = 'empate'; ret = h.b; }
    else res = 'perde';
    G.fichas[p] += ret; h.res = res; h.delta = ret - h.b; h.fim = true;
  }
  G.vez = '';
}

function bancaJoga(G: BlackjackState) {
  const vivas = G.ativos.some((p) => G.maos[p].some((h) => total(h.c) <= 21 && !natural(h)));
  if (vivas) while (total(G.banca) < 17) G.banca.push(compra(G));
  liquidar(G);
}

/** Passa para a proxima mao ainda aberta; sem nenhuma, a banca joga. */
function avancar(G: BlackjackState) {
  let ai = G.ativos.indexOf(G.vez), i = G.vezMao + 1;
  while (ai < G.ativos.length) {
    const hs = G.maos[G.ativos[ai]];
    while (i < hs.length) { if (!hs[i].fim) { G.vez = G.ativos[ai]; G.vezMao = i; return; } i++; }
    ai++; i = 0;
  }
  bancaJoga(G);
}

function distribuir(G: BlackjackState) {
  G.fase = 'jogando';
  G.banca = [compra(G)];
  for (const p of G.ativos) G.maos[p] = [{ c: [compra(G)], b: G.aposta[p], fim: false }];
  for (const p of G.ativos) G.maos[p][0].c.push(compra(G));
  G.banca.push(compra(G));
  for (const p of G.ativos) if (total(G.maos[p][0].c) === 21) G.maos[p][0].fim = true;
  if (naturalBanca(G.banca)) { liquidar(G); return; }
  G.vez = G.ativos[0]; G.vezMao = -1;
  // avancar parte da mao (-1)+1 do jogador `vez`
  avancar(G);
}

const apostar = ({ G, playerID }: Ctxt, valor: number) => {
  const v = Math.floor(Number(valor));
  if (G.fase !== 'apostas' || !G.ativos.includes(playerID) || G.aposta[playerID] > 0) return INVALID_MOVE;
  if (!(v >= G.minAposta) || v > G.fichas[playerID]) return INVALID_MOVE;
  G.aposta[playerID] = v;
  G.fichas[playerID] -= v;
  if (G.ativos.every((p) => G.aposta[p] > 0)) distribuir(G);
};

const minha = (G: BlackjackState, playerID: string) => G.fase === 'jogando' && G.vez === playerID ? G.maos[playerID][G.vezMao] : null;

const pedir = ({ G, playerID }: Ctxt) => {
  const h = minha(G, playerID); if (!h) return INVALID_MOVE;
  h.c.push(compra(G));
  if (total(h.c) >= 21) { h.fim = true; avancar(G); }
};
const parar = ({ G, playerID }: Ctxt) => {
  const h = minha(G, playerID); if (!h) return INVALID_MOVE;
  h.fim = true; avancar(G);
};
const dobrar = ({ G, playerID }: Ctxt) => {
  const h = minha(G, playerID); if (!h || !podeDobrar(G, playerID, h)) return INVALID_MOVE;
  G.fichas[playerID] -= h.b; h.b *= 2; h.dob = true;
  h.c.push(compra(G)); h.fim = true; avancar(G);
};
const dividir = ({ G, playerID }: Ctxt) => {
  const h = minha(G, playerID); if (!h || !podeDividir(G, playerID)) return INVALID_MOVE;
  const ases = pontosCarta(h.c[0]) === 11;
  G.fichas[playerID] -= h.b;
  const b2: Mao = { c: [h.c[1], compra(G)], b: h.b, fim: false, split: true };
  h.c = [h.c[0], compra(G)]; h.split = true;
  G.maos[playerID].push(b2);
  for (const m of [h, b2]) if (ases || total(m.c) === 21) m.fim = true;
  if (h.fim) avancar(G);
};

const proxima = ({ G, ctx, playerID, random }: Ctxt) => {
  if (G.fase !== 'fim' || !ctx.playOrder.includes(playerID)) return INVALID_MOVE;
  if (G.sapato.length < 104) G.sapato = novoSapato(random);
  G.rodada += 1;
  G.ativos = calcAtivos(G, ctx);
  G.aposta = {}; G.maos = {}; G.banca = [];
  for (const p of G.ativos) G.aposta[p] = 0;
  G.fase = 'apostas'; G.vez = ''; G.vezMao = 0;
};
const encerrar = ({ G, ctx, playerID }: Ctxt) => { if (!ctx.playOrder.includes(playerID)) return INVALID_MOVE; G.encerrado = true; };

const clamp = (x: unknown, d: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.floor(Number(x)) || d));

export const BlackjackGame: Game<BlackjackState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  // setupData: { fichas?: 100..100000 (1000), minAposta?: 1..1000 (10), rodadas?: 0..100 (0 = sem limite) }
  setup: ({ ctx, random }, setupData?: { fichas?: number; minAposta?: number; rodadas?: number }) => {
    const fichasIni = clamp(setupData?.fichas, 1000, 100, 100000);
    const minAposta = Math.min(clamp(setupData?.minAposta, 10, 1, 1000), fichasIni);
    const G: BlackjackState = {
      sapato: novoSapato(random as Rnd), sapatoN: 0, banca: [], maos: {}, fichas: {}, aposta: {}, ativos: [], fase: 'apostas', vez: '', vezMao: 0,
      rodada: 1, rodadasMax: clamp(setupData?.rodadas, 0, 0, 100), minAposta, fichasIni, encerrado: false,
    };
    for (const p of ctx.playOrder) { G.fichas[p] = fichasIni; G.aposta[p] = 0; }
    G.ativos = [...ctx.playOrder];
    return G;
  },

  // client: false -> o sapato e oculto, so o servidor sabe a proxima carta.
  moves: Object.fromEntries(Object.entries({ apostar, pedir, parar, dobrar, dividir, proxima, encerrar }).map(([k, move]) => [k, { move: move as any, client: false }])),

  turn: { activePlayers: ActivePlayers.ALL },

  endIf: ({ G, ctx }) => {
    const fim = G.encerrado
      || (G.fase === 'fim' && ((G.rodadasMax > 0 && G.rodada >= G.rodadasMax) || !ctx.playOrder.some((p) => G.fichas[p] >= G.minAposta)));
    if (!fim) return;
    const w = ctx.playOrder.reduce((a, p) => (G.fichas[p] > G.fichas[a] ? p : a), ctx.playOrder[0]);
    return { winner: w, fichas: G.fichas };
  },

  playerView: ({ G }) => ({
    ...G, sapato: [], sapatoN: G.sapato.length,
    banca: G.fase === 'jogando' ? G.banca.map((c, i) => (i === 1 ? 'x' : c)) : G.banca,
  }),
};
