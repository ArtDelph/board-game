import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { livre } from '../festa';
import { meta } from './meta';
import { CANTOS, LADO, TABULEIRO } from './tabuleiro';

export interface Linha { time: number; casas: number[] }
export interface FileiraState {
  /** 'times' = cada um escolhe o time, antes das cartas. */
  fase: 'times' | 'jogo';
  times: number;
  /** Time de cada assento. */
  equipe: Record<string, number>;
  /** Ordem dos turnos, alternando os times; [] até começar. */
  ordem: string[];
  /** Time dono da ficha em cada casa; null = vazia. */
  fichas: (number | null)[];
  linhas: Linha[];
  maos: Record<string, string[]>;
  monte: string[];
  descarte: string[];
  /** Já trocou carta morta nesta vez. */
  trocou: boolean;
  ultima: { casa: number; tirou: boolean; carta: string } | null;
  /** Passes seguidos, sem ninguém jogar. */
  passes: number;
  turnos: number;
  fim: { time: number | null } | null;
}

export const MAO: Record<number, number> = { 2: 7, 3: 6, 4: 6, 6: 5, 8: 4, 9: 4, 10: 3, 12: 3 };
export const TETO_TURNOS = 1500;

/** Times possíveis para `n` pessoas; o primeiro é o padrão. */
export const timesPossiveis = (n: number): number[] => [2, 3].filter((t) => n % t === 0);
export const timeDe = (G: Pick<FileiraState, 'equipe'>, p: string) => G.equipe[p];
export const membros = (G: Pick<FileiraState, 'equipe'>, t: number) => Object.keys(G.equipe).filter((p) => G.equipe[p] === t).sort((a, b) => Number(a) - Number(b));
export const timesIguais = (G: Pick<FileiraState, 'equipe' | 'times'>) => Array.from({ length: G.times }, (_, t) => membros(G, t).length).every((n) => n === Object.keys(G.equipe).length / G.times);
export const linhasParaVencer = (times: number) => (times === 2 ? 2 : 1);
export const ehCoringa = (c: string) => c === 'club_jack' || c === 'diamond_jack';
export const ehTira = (c: string) => c === 'heart_jack' || c === 'spade_jack';
export const protegida = (G: Pick<FileiraState, 'linhas'>, i: number) => G.linhas.some((l) => l.casas.includes(i));

/** Casas onde `carta` pode agir para o `time`. Vazio = carta morta. */
export function alvos(G: Pick<FileiraState, 'fichas' | 'linhas'>, carta: string, time: number): number[] {
  return TABULEIRO.flatMap((face, i) => {
    if (CANTOS.includes(i)) return [];
    const f = G.fichas[i];
    const ok = ehTira(carta) ? f !== null && f !== time && !protegida(G, i) : f === null && (ehCoringa(carta) || face === carta);
    return ok ? [i] : [];
  });
}

/**
 * Fecha as linhas novas que passam por `i`. Uma linha nova divide no máximo 1 ficha
 * com cada linha já fechada do mesmo time (cantos não contam).
 */
export function fecharLinhas(G: Pick<FileiraState, 'fichas' | 'linhas'>, i: number) {
  const time = G.fichas[i];
  if (time === null) return;
  const l0 = Math.floor(i / LADO), c0 = i % LADO;
  for (const [dl, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    for (let ini = -4; ini <= 0; ini++) {
      const casas: number[] = [];
      for (let k = ini; k < ini + 5; k++) {
        const l = l0 + dl * k, c = c0 + dc * k;
        if (l < 0 || l >= LADO || c < 0 || c >= LADO) break;
        const j = l * LADO + c;
        if (!CANTOS.includes(j) && G.fichas[j] !== time) break;
        casas.push(j);
      }
      if (casas.length < 5) continue;
      const repete = G.linhas.some((x) => x.time === time && casas.filter((j) => !CANTOS.includes(j) && x.casas.includes(j)).length > 1);
      if (!repete) G.linhas.push({ time, casas });
    }
  }
}

function comprar(G: FileiraState, p: string, embaralhar: (a: string[]) => string[]) {
  if (!G.monte.length && G.descarte.length) {
    G.monte = embaralhar(G.descarte);
    G.descarte = [];
  }
  const c = G.monte.pop();
  if (c) G.maos[p].push(c);
}

function largar(G: FileiraState, p: string, carta: string) {
  G.maos[p].splice(G.maos[p].indexOf(carta), 1);
  G.descarte.push(carta);
}

/** Time com mais linhas fechadas; null se empatar. */
function lider(G: FileiraState): number | null {
  const n = Array.from({ length: G.times }, (_, t) => G.linhas.filter((l) => l.time === t).length);
  const max = Math.max(...n);
  return n.filter((x) => x === max).length === 1 ? n.indexOf(max) : null;
}

function encerrarVez(G: FileiraState, endTurn?: () => void) {
  G.trocou = false;
  G.turnos++;
  // Trava de segurança: remover e recolocar poderia se repetir para sempre.
  if (!G.fim && (G.turnos >= TETO_TURNOS || G.passes >= Object.keys(G.maos).length * 3)) G.fim = { time: lider(G) };
  endTurn?.();
}

type C = { G: FileiraState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] } };
/** Ajustes da etapa de times que só quem abriu a sala (assento 0) faz. */
const dono = ({ G, playerID }: C) => G.fase === 'times' && playerID === '0';
const distribuirTimes = (G: FileiraState, ids: string[]) => { G.equipe = Object.fromEntries(ids.map((p, i) => [p, i % G.times])); };

const naMao = (G: FileiraState, p: string, carta: unknown): carta is string => typeof carta === 'string' && G.maos[p].includes(carta);

export const FileiraGame: Game<FileiraState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, setupData?: { times?: number }) => {
    const possiveis = timesPossiveis(ctx.numPlayers);
    const times = possiveis.includes(Number(setupData?.times)) ? Number(setupData!.times) : possiveis[0] ?? 2;
    const equipe = Object.fromEntries(ctx.playOrder.map((p, i) => [p, i % times]));
    const maos: Record<string, string[]> = Object.fromEntries(ctx.playOrder.map((p) => [p, []]));
    return { fase: 'times', times, equipe, ordem: [], fichas: Array(LADO * LADO).fill(null), linhas: [], maos, monte: [], descarte: [], trocou: false, ultima: null, passes: 0, turnos: 0, fim: null };
  },
  // As jogadas ficam todas no nível do jogo; cada uma confere a etapa.
  phases: {
    times: { start: true, next: 'jogo', turn: { activePlayers: ActivePlayers.ALL }, endIf: ({ G }) => G.fase === 'jogo' },
    jogo: {
      turn: {
        order: { first: () => 0, next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers, playOrder: ({ G }) => G.ordem },
      },
    },
  },
  moves: {
    entrar: livre(({ G, playerID }: C, time: unknown) => {
      if (G.fase !== 'times' || !Number.isInteger(time) || (time as number) < 0 || (time as number) >= G.times || G.equipe[playerID] === time) return INVALID_MOVE;
      G.equipe[playerID] = time as number;
    }),
    numTimes: livre((c: C, t: unknown) => {
      if (!dono(c) || t === c.G.times || !timesPossiveis(c.ctx.numPlayers).includes(t as number)) return INVALID_MOVE;
      c.G.times = t as number;
      distribuirTimes(c.G, c.ctx.playOrder);
    }),
    sortear: livre((c: C) => {
      if (!dono(c)) return INVALID_MOVE;
      distribuirTimes(c.G, c.random.Shuffle([...c.ctx.playOrder]));
    }),
    comecar: livre((c: C) => {
      const { G, ctx, random } = c;
      if (!dono(c) || !timesIguais(G)) return INVALID_MOVE;
      const um = ['spade', 'heart', 'club', 'diamond'].flatMap((n) => ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'].map((v) => `${n}_${v}`));
      G.monte = random.Shuffle([...um, ...um]);
      for (const p of ctx.playOrder) G.maos[p] = G.monte.splice(0, MAO[ctx.numPlayers] ?? 3);
      const t = Array.from({ length: G.times }, (_, i) => membros(G, i));
      G.ordem = t[0].flatMap((_, i) => t.map((m) => m[i]));
      G.fase = 'jogo';
    }),
    // client: false porque a compra depende do monte, que o navegador não vê.
    jogar: {
      client: false,
      move: ({ G, ctx, random, events }, carta: unknown, casa: unknown) => {
        if (G.fase !== 'jogo') return INVALID_MOVE;
        const p = ctx.currentPlayer, time = timeDe(G, p);
        if (!naMao(G, p, carta) || !Number.isInteger(casa) || !alvos(G, carta, time).includes(casa as number)) return INVALID_MOVE;
        const i = casa as number, tirou = ehTira(carta);
        G.fichas[i] = tirou ? null : time;
        if (!tirou) fecharLinhas(G, i);
        G.ultima = { casa: i, tirou, carta };
        G.passes = 0;
        largar(G, p, carta);
        comprar(G, p, (a) => random.Shuffle(a));
        if (G.linhas.filter((l) => l.time === time).length >= linhasParaVencer(G.times)) G.fim = { time };
        encerrarVez(G, events.endTurn);
      },
    },
    trocar: {
      client: false,
      move: ({ G, ctx, random }, carta: unknown) => {
        const p = ctx.currentPlayer;
        if (G.fase !== 'jogo' || G.trocou || !naMao(G, p, carta) || alvos(G, carta, timeDe(G, p)).length) return INVALID_MOVE;
        largar(G, p, carta);
        comprar(G, p, (a) => random.Shuffle(a));
        G.trocou = true;
      },
    },
    passar: {
      client: false,
      move: ({ G, ctx, events }) => {
        const p = ctx.currentPlayer, mao = G.maos[p];
        if (G.fase !== 'jogo' || mao.some((c) => alvos(G, c, timeDe(G, p)).length) || (!G.trocou && mao.length)) return INVALID_MOVE;
        G.passes++;
        encerrarVez(G, events.endTurn);
      },
    },
  },
  endIf: ({ G, ctx }) => {
    if (!G.fim) return;
    const { time } = G.fim;
    if (time === null) return { draw: true };
    const vencedores = ctx.playOrder.filter((p) => timeDe(G, p) === time);
    return { winner: vencedores[0], vencedores, time };
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    monte: G.monte.map(() => 'x'),
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, cs]) => [p, p === playerID ? cs : cs.map(() => 'x')])),
  }),
};
