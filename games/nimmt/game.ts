import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { opcao } from '../festa';
import { meta } from './meta';

// Todos escolhem uma carta ao mesmo tempo; elas entram nas quatro filas em ordem crescente.
// Quem colocar a sexta carta recolhe as cinco. Menos bois vence. Regras em docs/nimmt.md.

export const MAO = 10, FILAS = 4, CABEM = 5;

export function bois(c: number): number {
  if (c === 55) return 7;
  if (c % 11 === 0) return 5;
  if (c % 10 === 0) return 3;
  if (c % 5 === 0) return 2;
  return 1;
}
export const soma = (l: number[]) => l.reduce((a, c) => a + bois(c), 0);
export const novoBaralho = () => Array.from({ length: 104 }, (_, i) => i + 1);

/** Fila onde a carta entra (maior final abaixo dela), ou -1 se for menor que todas. */
export function destino(filas: number[][], c: number): number {
  let melhor = -1;
  filas.forEach((f, i) => {
    const u = f[f.length - 1];
    if (u < c && (melhor < 0 || u > filas[melhor][filas[melhor].length - 1])) melhor = i;
  });
  return melhor;
}

export interface Passo {
  p: string;
  c: number;
  fila: number;
  /** Cartas recolhidas (vazio se só entrou na fila). */
  levou: number[];
  /** Mesa depois deste passo. */
  filas: number[][];
}
export interface NimmtState {
  limite: number;
  pontos: Record<string, number>;
  /** Só a própria mão aparece no playerView. */
  maos: Record<string, number[]>;
  /** Carta escolhida; para os outros aparece como 0. */
  escolhidas: Record<string, number | null>;
  filas: number[][];
  /** Cartas reveladas que ainda não entraram. */
  pendentes: { p: string; c: number }[];
  /** Quem precisa escolher uma fila para recolher. */
  escolhendo: string | null;
  /** Mesa antes da última revelação e o que aconteceu depois, para a tela mostrar carta por carta. */
  antes: number[][];
  passos: Passo[];
  jogada: number;
  rodada: number;
  acabou: boolean;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
const copia = (f: number[][]) => f.map((l) => [...l]);

function distribuir(G: NimmtState, ctx: Ctx, random: Random) {
  const b = random.Shuffle(novoBaralho());
  for (const p of ctx.playOrder) G.maos[p] = b.splice(0, MAO).sort((x, y) => x - y);
  G.filas = b.splice(0, FILAS).sort((x, y) => x - y).map((c) => [c]);
  G.rodada += 1;
}

function colocar(G: NimmtState, p: string, c: number, fila: number, recolhe: boolean) {
  const levou = recolhe ? G.filas[fila] : [];
  if (recolhe) { G.pontos[p] += soma(levou); G.filas[fila] = [c]; }
  else G.filas[fila].push(c);
  G.passos.push({ p, c, fila, levou: [...levou], filas: copia(G.filas) });
}

function resolver(G: NimmtState, ctx: Ctx, random: Random) {
  while (G.pendentes.length) {
    const { p, c } = G.pendentes[0];
    const i = destino(G.filas, c);
    if (i < 0) { G.escolhendo = p; return; }
    G.pendentes.shift();
    colocar(G, p, c, i, G.filas[i].length >= CABEM);
  }
  for (const p of ctx.playOrder) G.escolhidas[p] = null;
  if (ctx.playOrder.some((p) => G.maos[p].length)) return;
  if (ctx.playOrder.some((p) => G.pontos[p] > G.limite)) G.acabou = true;
  else distribuir(G, ctx, random);
}

export const vencedores = (pontos: Record<string, number>) => {
  const min = Math.min(...Object.values(pontos));
  return Object.keys(pontos).filter((p) => pontos[p] === min);
};

type C = { G: NimmtState; ctx: Ctx; random: Random; playerID?: string };

export const NimmtGame: Game<NimmtState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, d?: unknown) => {
    const G: NimmtState = {
      limite: opcao(d, 'limite', 66, 20, 200),
      pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
      maos: {}, escolhidas: Object.fromEntries(ctx.playOrder.map((p) => [p, null])),
      filas: [], pendentes: [], escolhendo: null, antes: [], passos: [], jogada: 0, rodada: 0, acabou: false,
    };
    distribuir(G, ctx, random);
    return G;
  },
  turn: { activePlayers: { all: Stage.NULL } },
  moves: {
    escolher: {
      client: false,
      // Todos clicam ao mesmo tempo: aceita estado velho; `jogada` barra o clique atrasado da vez anterior.
      ignoreStaleStateID: true,
      move: ({ G, ctx, random, playerID: p }: C, c: unknown, jogada?: unknown) => {
        if (jogada !== undefined && jogada !== G.jogada) return INVALID_MOVE;
        if (G.acabou || G.escolhendo !== null || !p || typeof c !== 'number' || !G.maos[p]?.includes(c)) return INVALID_MOVE;
        G.escolhidas[p] = c;
        if (ctx.playOrder.some((q) => G.escolhidas[q] === null)) return;
        G.pendentes = ctx.playOrder.map((q) => ({ p: q, c: G.escolhidas[q]! })).sort((a, b) => a.c - b.c);
        for (const q of ctx.playOrder) G.maos[q] = G.maos[q].filter((x) => x !== G.escolhidas[q]);
        G.antes = copia(G.filas);
        G.passos = [];
        G.jogada += 1;
        resolver(G, ctx, random);
      },
    },
    pegar: {
      client: false,
      move: ({ G, ctx, random, playerID: p }: C, i: unknown) => {
        if (G.acabou || !p || G.escolhendo !== p || typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= FILAS) return INVALID_MOVE;
        const { c } = G.pendentes.shift()!;
        G.escolhendo = null;
        colocar(G, p, c, i, true);
        resolver(G, ctx, random);
      },
    },
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : []])),
    // Depois da revelação (pendentes) as cartas são públicas.
    escolhidas: Object.fromEntries(Object.entries(G.escolhidas).map(([p, c]) => [p, c === null ? null : p === playerID || G.escolhendo !== null ? c : 0])),
  }),
  endIf: ({ G }) => (G.acabou ? { vencedores: vencedores(G.pontos) } : undefined),
};
