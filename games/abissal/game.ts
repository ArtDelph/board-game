import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { ROTAS, TOTAL, rotaDe, valorDe } from './cartas';
import { meta } from './meta';

export const MAO = 7, CUSTO = 17, BONUS = 15, PARA_BONUS = 7, RODADAS = 3;

export interface AbissalState {
  /** No navegador, a mão alheia e o monte viram -1 (só o tamanho). */
  maos: Record<string, number[]>;
  monte: number[];
  rotas: Record<string, number[][]>;
  descartes: number[][];
  fase: 'jogar' | 'comprar';
  /** Rota do descarte desta vez: não pode ser recomprado agora. */
  bloqueada: number | null;
  rodada: number;
  inicio: string;
  /** Pontos por rota de cada rodada encerrada. */
  historico: Record<string, number[]>[];
  total: Record<string, number>;
  aviso: { p: string; texto: string; n: number };
  fim?: boolean;
}
type C = { G: AbissalState; ctx: Ctx; random: { Shuffle: <T>(a: T[]) => T[] }; events: { endTurn: (o?: { next: string }) => void } };

export function pontosDaRota(cartas: number[]) {
  if (!cartas.length) return 0;
  const soma = cartas.reduce((s, id) => s + valorDe(id), 0);
  const mult = 1 + cartas.filter((id) => valorDe(id) === 0).length;
  return (soma - CUSTO) * mult + (cartas.length >= PARA_BONUS ? BONUS : 0);
}
/** Números sobem sempre; patrocínio só antes do primeiro número. */
export function podeJogar(rota: number[], id: number) {
  const topo = rota.length ? valorDe(rota[rota.length - 1]) : 0;
  const v = valorDe(id);
  return v ? v > topo : topo === 0;
}

function distribuir(G: AbissalState, ids: string[], shuffle: C['random']['Shuffle']) {
  const monte = shuffle(Array.from({ length: TOTAL }, (_, i) => i));
  G.maos = Object.fromEntries(ids.map((p) => [p, monte.splice(-MAO)]));
  G.monte = monte;
  G.rotas = Object.fromEntries(ids.map((p) => [p, ROTAS.map((): number[] => [])]));
  G.descartes = ROTAS.map(() => []);
  G.fase = 'jogar';
  G.bloqueada = null;
}
const avisar = (G: AbissalState, p: string, texto: string) => { G.aviso = { p, texto, n: G.aviso.n + 1 }; };
const inteiro = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;

function fecharRodada({ G, ctx, random, events }: C) {
  const placar = Object.fromEntries(ctx.playOrder.map((p) => [p, G.rotas[p].map(pontosDaRota)]));
  G.historico.push(placar);
  for (const p of ctx.playOrder) G.total[p] += placar[p].reduce((s, v) => s + v, 0);
  // Na última rodada a mesa fica como está.
  if (G.rodada >= RODADAS) { G.fim = true; return; }
  G.rodada += 1;
  G.inicio = ctx.playOrder.find((p) => p !== G.inicio)!;
  distribuir(G, ctx.playOrder, random.Shuffle);
  avisar(G, G.inicio, 'começa a nova rodada');
  // Quem comprou a última carta pode ser quem começa a próxima.
  events.endTurn({ next: G.inicio });
}

const jogada = (fase: AbissalState['fase'], move: (c: C, a: unknown) => typeof INVALID_MOVE | void) =>
  ({ client: false as const, move: (c: any, a: unknown) => (c.G.fim || c.G.fase !== fase ? INVALID_MOVE : move(c, a)) });

function tirarDaMao(G: AbissalState, p: string, id: unknown) {
  const k = typeof id === 'number' ? G.maos[p].indexOf(id) : -1;
  if (k >= 0) G.maos[p].splice(k, 1);
  return k >= 0;
}

/** Mais pontos vence; empate é empate. */
export function vencedores(G: AbissalState) {
  const max = Math.max(...Object.values(G.total));
  return Object.keys(G.total).filter((p) => G.total[p] === max);
}

export const AbissalGame: Game<AbissalState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const G = { rodada: 1, inicio: ctx.playOrder[0], historico: [], total: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), aviso: { p: '0', texto: '', n: 0 } } as unknown as AbissalState;
    distribuir(G, ctx.playOrder, random.Shuffle);
    return G;
  },
  moves: {
    jogar: jogada('jogar', (c, id) => {
      const { G } = c, p = c.ctx.currentPlayer;
      if (!G.maos[p].includes(id as number) || !podeJogar(G.rotas[p][rotaDe(id as number)], id as number)) return INVALID_MOVE;
      tirarDaMao(G, p, id);
      G.rotas[p][rotaDe(id as number)].push(id as number);
      G.fase = 'comprar';
      avisar(G, p, `avançou na rota ${ROTAS[rotaDe(id as number)]}`);
    }),
    descartar: jogada('jogar', (c, id) => {
      const { G } = c, p = c.ctx.currentPlayer;
      if (!tirarDaMao(G, p, id)) return INVALID_MOVE;
      const r = rotaDe(id as number);
      G.descartes[r].push(id as number);
      G.bloqueada = r;
      G.fase = 'comprar';
      avisar(G, p, `descartou em ${ROTAS[r]}`);
    }),
    /** -1 = monte; 0 a 4 = descarte da rota. */
    comprar: jogada('comprar', (c, de) => {
      const { G, events } = c, p = c.ctx.currentPlayer;
      if (de === -1) {
        G.maos[p].push(G.monte.pop()!);
        avisar(G, p, 'comprou do monte');
      } else {
        if (!inteiro(de, ROTAS.length) || de === G.bloqueada || !G.descartes[de].length) return INVALID_MOVE;
        G.maos[p].push(G.descartes[de].pop()!);
        avisar(G, p, `recolheu o descarte de ${ROTAS[de]}`);
      }
      G.fase = 'jogar';
      G.bloqueada = null;
      if (!G.monte.length) fecharRodada(c);
      else events.endTurn();
    }),
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    monte: G.monte.map(() => -1),
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : m.map(() => -1)])),
  }),
  endIf: ({ G }) => (G.fim ? { vencedores: vencedores(G) } : undefined),
};
