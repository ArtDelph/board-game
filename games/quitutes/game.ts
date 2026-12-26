import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { lideres, livre } from '../festa';
import { BARALHO, pontuar } from './cartas';
import { meta } from './meta';

export const RODADAS = 3;
export const NA_MAO: Record<number, number> = { 2: 9, 3: 8, 4: 8, 5: 7 };

export interface Resumo { rodada: number; mesas: Record<string, number[]>; ganho: Record<string, number> }
export interface QuitutesState {
  rodada: number;
  /** No navegador, as mãos alheias viram -1 (só o tamanho). */
  maos: Record<string, number[]>;
  mesas: Record<string, number[]>;
  /** Carta escolhida nesta vez; as alheias viram -1. */
  escolhas: Record<string, number>;
  pontos: Record<string, number>;
  resumo: Resumo | null;
  fim?: boolean;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };

/** Mesas ao lado de `p` na roda. */
export const vizinhos = (mesas: Record<string, number[]>, ordem: string[], p: string) => {
  const i = ordem.indexOf(p), n = ordem.length;
  return [...new Set([ordem[(i + 1) % n], ordem[(i + n - 1) % n]])].map((q) => mesas[q]);
};
/** Rodadas ímpares passam para o próximo; a segunda, para o anterior. */
export const sentido = (rodada: number) => (rodada % 2 ? 1 : -1);

function distribuir(G: QuitutesState, ordem: string[], random: Random) {
  const monte = random.Shuffle(BARALHO.map((_, i) => i));
  for (const p of ordem) { G.maos[p] = monte.splice(0, NA_MAO[ordem.length]); G.mesas[p] = []; }
  G.escolhas = {};
}

function revelar(G: QuitutesState, ordem: string[], random: Random) {
  const n = ordem.length;
  for (const p of ordem) {
    G.mesas[p].push(G.escolhas[p]);
    G.maos[p] = G.maos[p].filter((c) => c !== G.escolhas[p]);
  }
  G.escolhas = {};
  const antes = ordem.map((p) => G.maos[p]);
  ordem.forEach((p, i) => { G.maos[p] = antes[(i - sentido(G.rodada) + n) % n]; });
  if (antes[0].length > 1) return;
  // A última carta não tem escolha: desce sozinha e a rodada fecha.
  for (const p of ordem) G.mesas[p].push(...G.maos[p].splice(0));
  const ganho = Object.fromEntries(ordem.map((p) => [p, pontuar(G.mesas[p], vizinhos(G.mesas, ordem, p)).total]));
  for (const p of ordem) G.pontos[p] += ganho[p];
  G.resumo = { rodada: G.rodada, mesas: Object.fromEntries(ordem.map((p) => [p, [...G.mesas[p]]])), ganho };
  if (G.rodada === RODADAS) { G.fim = true; return; }
  G.rodada += 1;
  distribuir(G, ordem, random);
}

export const QuitutesGame: Game<QuitutesState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const zero = () => Object.fromEntries(ctx.playOrder.map((p) => [p, 0]));
    const G: QuitutesState = { rodada: 1, maos: {}, mesas: {}, escolhas: {}, pontos: zero(), resumo: null };
    distribuir(G, ctx.playOrder, random as unknown as Random);
    return G;
  },
  turn: { activePlayers: ActivePlayers.ALL },
  moves: {
    /** Pode trocar enquanto alguém ainda não escolheu. */
    escolher: livre(({ G, ctx, playerID, random }: { G: QuitutesState; ctx: Ctx; playerID: string; random: Random }, carta: unknown) => {
      if (G.fim || !G.maos[playerID]?.includes(carta as number)) return INVALID_MOVE;
      G.escolhas[playerID] = carta as number;
      if (Object.keys(G.escolhas).length === ctx.numPlayers) revelar(G, ctx.playOrder, random);
    }, true),
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : m.map(() => -1)])),
    escolhas: Object.fromEntries(Object.entries(G.escolhas).map(([p, c]) => [p, p === playerID ? c : -1])),
  }),
  endIf: ({ G }) => (G.fim ? { vencedores: lideres(G.pontos) } : undefined),
};
