import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Mau-Mau: 2 a 6 jogadores, 52 cartas, 5 na mão. Carta = 'naipe_valor'; 'x' = oculta.
// 7 = +2 (acumula), As = pula, Dama = inverte (2 jogadores: joga de novo), Valete = escolhe naipe.
export interface MauMauState {
  maos: Record<string, string[]>;
  monte: string[];
  descarte: string[];
  /** Naipe exigido agora (muda com o Valete). */
  naipe: string;
  /** Cartas acumuladas por 7 que o jogador da vez deve comprar. */
  pend: number;
  dir: 1 | -1;
  /** Ja comprou nesta vez (pode jogar a comprada ou passar). */
  comprou: boolean;
  /** Opcao: exige gritar Mau-Mau na penultima carta. */
  maumau: boolean;
  aviso: string;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const VALORES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
export const naipeDe = (c: string) => c.split('_')[0];
export const valorDe = (c: string) => c.split('_')[1];

type Rnd = { Shuffle: <T>(a: T[]) => T[] };
type Ctxt = { G: MauMauState; ctx: Ctx; playerID: string; random: Rnd; events: { endTurn: (a?: { next: string }) => void } };

const andar = (ctx: Ctx, p: string, dir: number, n: number) => {
  const t = ctx.playOrder.length;
  return ctx.playOrder[(((ctx.playOrder.indexOf(p) + dir * n) % t) + t) % t];
};

export function jogavel(G: MauMauState, c: string): boolean {
  const v = valorDe(c);
  if (G.pend > 0) return v === '7';
  if (v === 'jack') return true;
  const topo = G.descarte[G.descarte.length - 1];
  return naipeDe(c) === G.naipe || v === valorDe(topo);
}

function comprarN(G: MauMauState, p: string, n: number, random: Rnd): string[] {
  const novas: string[] = [];
  for (let i = 0; i < n; i++) {
    if (G.monte.length === 0) {
      if (G.descarte.length <= 1) break;
      const topo = G.descarte.pop() as string;
      G.monte = random.Shuffle(G.descarte);
      G.descarte = [topo];
    }
    const c = G.monte.pop() as string;
    G.maos[p].push(c);
    novas.push(c);
  }
  return novas;
}

const jogar = ({ G, ctx, playerID, random, events }: Ctxt, carta: string, naipe?: string, mm?: boolean) => {
  if (!G.maos[playerID]?.includes(carta) || !jogavel(G, carta)) return INVALID_MOVE;
  const v = valorDe(carta);
  if (v === 'jack' && !NAIPES.includes(naipe ?? '')) return INVALID_MOVE;
  const mao = G.maos[playerID];
  mao.splice(mao.indexOf(carta), 1);
  G.descarte.push(carta);
  G.naipe = v === 'jack' ? (naipe as string) : naipeDe(carta);
  G.comprou = false;
  G.aviso = '';
  if (mao.length === 0) return; // endIf encerra
  if (mao.length === 1 && G.maumau && !mm) {
    comprarN(G, playerID, 2, random);
    G.aviso = `${playerID}|esqueceu o Mau-Mau e comprou 2`;
  }
  let passos = 1;
  if (v === '7') G.pend += 2;
  else if (v === '1') passos = 2;
  else if (v === 'queen') {
    if (ctx.playOrder.length === 2) passos = 2;
    else G.dir = G.dir === 1 ? -1 : 1;
  }
  events.endTurn({ next: andar(ctx, playerID, G.dir, passos) });
};

const comprar = ({ G, ctx, playerID, random, events }: Ctxt) => {
  if (G.comprou) return INVALID_MOVE;
  if (G.pend > 0) {
    comprarN(G, playerID, G.pend, random);
    G.pend = 0;
    G.aviso = '';
    events.endTurn({ next: andar(ctx, playerID, G.dir, 1) });
    return;
  }
  const novas = comprarN(G, playerID, 1, random);
  G.aviso = '';
  if (novas.length && jogavel(G, novas[0])) { G.comprou = true; return; }
  events.endTurn({ next: andar(ctx, playerID, G.dir, 1) });
};

const passar = ({ G, ctx, playerID, events }: Ctxt) => {
  if (!G.comprou) return INVALID_MOVE;
  G.comprou = false;
  events.endTurn({ next: andar(ctx, playerID, G.dir, 1) });
};

export const MauMauGame: Game<MauMauState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { maumau?: boolean }) => {
    const baralho = random.Shuffle(NAIPES.flatMap((n) => VALORES.map((v) => `${n}_${v}`)));
    const i = baralho.findIndex((c) => !['7', '1', 'jack', 'queen'].includes(valorDe(c)));
    const inicial = baralho.splice(i, 1)[0];
    const maos: Record<string, string[]> = {};
    ctx.playOrder.forEach((p) => { maos[p] = baralho.splice(0, 5); });
    return {
      maos, monte: baralho, descarte: [inicial], naipe: naipeDe(inicial), pend: 0, dir: 1, comprou: false,
      maumau: setupData?.maumau !== false, aviso: '',
    };
  },

  moves: { jogar: jogar as any, comprar: comprar as any, passar: passar as any },

  turn: { order: { first: () => 0, next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers } },

  endIf: ({ G }) => {
    const w = Object.keys(G.maos).find((p) => G.maos[p].length === 0);
    if (w !== undefined) return { winner: w };
  },

  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) maos[p] = p === playerID ? G.maos[p] : G.maos[p].map(() => 'x');
    return { ...G, maos, monte: G.monte.map(() => 'x') };
  },
};
