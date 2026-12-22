import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Cacheta: 9 cartas por jogador. Carta = 'naipe_valor' ou 'joker_red'/'joker_black'; 'x' = oculta.
// 5+ jogadores usam 2 baralhos (cartas repetidas possiveis; jogos exigem naipes/valores distintos).
export type Curinga = 'nenhum' | 'joker' | 'vira';
export type Fase = 'comprar' | 'descartar' | 'fim';
export interface CachetaState {
  maos: Record<string, string[]>;
  monte: string[];
  descarte: string[];
  fase: Fase;
  curinga: Curinga;
  /** Carta virada que define o curinga (modo vira). */
  vira: string | null;
  /** Valor curinga (modo vira): o seguinte ao da vira. */
  coringaValor: string | null;
  vencedor: string | null;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const VALORES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
export const rank = (c: string) => VALORES.indexOf(c.split('_')[1]) + 1;
export const naipeDe = (c: string) => c.split('_')[0];
export const valorDe = (c: string) => c.split('_')[1];
const proxValor = (v: string) => VALORES[(VALORES.indexOf(v) + 1) % 13];

export const ehCoringa = (c: string, curinga: Curinga, coringaValor: string | null) =>
  (curinga === 'joker' && c.startsWith('joker')) || (curinga === 'vira' && !!coringaValor && valorDe(c) === coringaValor);

/** Trinca (3-4 valores iguais de naipes distintos) ou sequencia (3+ do mesmo naipe, A baixo ou alto). */
function jogoValido(cs: string[], wild: (c: string) => boolean): boolean {
  const L = cs.length;
  if (L < 3) return false;
  const nat = cs.filter((c) => !wild(c));
  if (L <= 4 && (nat.length === 0 || (nat.every((c) => rank(c) === rank(nat[0])) && new Set(nat.map(naipeDe)).size === nat.length))) return true;
  if (L > 13 || nat.length === 0) return nat.length === 0 && L <= 4;
  if (new Set(nat.map(naipeDe)).size !== 1 || new Set(nat.map(rank)).size !== nat.length) return false;
  for (let s = 1; s + L - 1 <= 14; s++) {
    const ok = nat.every((c) => { const r = rank(c); return (r >= s && r <= s + L - 1) || (r === 1 && 14 >= s && 14 <= s + L - 1); });
    if (ok) return true;
  }
  return false;
}

function particiona(cs: string[], wild: (c: string) => boolean): boolean {
  if (cs.length === 0) return true;
  if (cs.length < 3) return false;
  const [a, ...resto] = cs;
  const n = resto.length;
  for (let m = 1; m < 1 << n; m++) {
    const sel = [a], sobra: string[] = [];
    for (let i = 0; i < n; i++) (m >> i) & 1 ? sel.push(resto[i]) : sobra.push(resto[i]);
    if (sel.length >= 3 && jogoValido(sel, wild) && particiona(sobra, wild)) return true;
  }
  return false;
}

/** Com 10 cartas na mao, descartando `descartada`, as 9 restantes formam so jogos? */
export function podeBater(mao: string[], descartada: string, curinga: Curinga, coringaValor: string | null): boolean {
  const i = mao.indexOf(descartada);
  if (i < 0 || mao.length !== 10) return false;
  const resto = mao.filter((_, k) => k !== i);
  return particiona(resto, (c) => ehCoringa(c, curinga, coringaValor));
}

type Ctxt = { G: CachetaState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] }; events: { endTurn: () => void } };

function garantirMonte(G: CachetaState, random: Ctxt['random']) {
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
  const i = G.maos[playerID].indexOf(carta);
  if (i < 0) return INVALID_MOVE;
  G.maos[playerID].splice(i, 1);
  G.descarte.push(carta);
  G.fase = 'comprar';
  events.endTurn();
};

const bater = ({ G, playerID }: Ctxt, carta: string) => {
  if (G.fase !== 'descartar' || !podeBater(G.maos[playerID], carta, G.curinga, G.coringaValor)) return INVALID_MOVE;
  G.maos[playerID].splice(G.maos[playerID].indexOf(carta), 1);
  G.descarte.push(carta);
  G.fase = 'fim';
  G.vencedor = playerID;
};

export const CachetaGame: Game<CachetaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { curinga?: string }) => {
    const curinga: Curinga = setupData?.curinga === 'joker' || setupData?.curinga === 'vira' ? setupData.curinga : 'nenhum';
    const base = NAIPES.flatMap((n) => VALORES.map((v) => `${n}_${v}`));
    if (curinga === 'joker') base.push('joker_red', 'joker_black');
    const baralho = ctx.numPlayers >= 5 ? [...base, ...base] : base;
    const emb = random.Shuffle(baralho);
    const maos: Record<string, string[]> = {};
    ctx.playOrder.forEach((p, i) => { maos[p] = emb.slice(i * 9, i * 9 + 9); });
    let k = ctx.playOrder.length * 9;
    const vira = curinga === 'vira' ? emb[k++] : null;
    const descarte = [emb[k++]];
    return { maos, monte: emb.slice(k), descarte, fase: 'comprar', curinga, vira, coringaValor: vira ? proxValor(valorDe(vira)) : null, vencedor: null };
  },

  moves: { comprarMonte: comprarMonte as any, comprarDescarte: comprarDescarte as any, descartar: descartar as any, bater: bater as any },

  endIf: ({ G }) => (G.vencedor ? { winner: G.vencedor } : undefined),

  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) maos[p] = p === playerID || G.vencedor ? G.maos[p] : G.maos[p].map(() => 'x');
    return { ...G, maos, monte: G.monte.map(() => 'x') };
  },
};
