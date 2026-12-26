import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { opcao } from '../festa';
import { meta } from './meta';

// Livre-se das ziquiziras: jogue uma carta por vez sobre a pilha e fique com poucos pontos.
/** B = benzedura (joga de novo), F = figa (passa sem comprar), C = chá (limpa a pilha). */
export type Especial = 'B' | 'F' | 'C';
export type Carta = number | Especial;
export const MAO = 8, RETA = 3, PONTOS_ESPECIAL = 10, ESPECIAIS: Especial[] = ['B', 'F', 'C'];
/** Valor v aparece v+3 vezes (85 cartas) e cada especial 5 vezes: 100 no total. */
export const baralho = (): Carta[] => [
  ...Array.from({ length: 10 }, (_, i) => Array<Carta>(i + 4).fill(i + 1)).flat(),
  ...ESPECIAIS.flatMap((e) => Array<Carta>(5).fill(e)),
];
export const pontosDe = (cartas: Carta[]) => cartas.reduce<number>((s, c) => s + (typeof c === 'number' ? c : PONTOS_ESPECIAL), 0);

export interface Jogada { p: string; carta: Carta; efeito: 'passou' | 'comprou' | 'denovo' | 'limpou' | 'figa' }
export interface Resumo { quem: string; amuleto: number; ganho: Record<string, number>; sobras: Record<string, Carta[]> }
export interface ZiquiziraState {
  limite: number;
  rodada: number;
  amuleto: number;
  /** null só na visão: carta que ninguém (ou só o dono) pode ver. */
  maos: Record<string, (Carta | null)[]>;
  /** Na reta final: cartas viradas na mesa, jogadas às cegas. */
  reta: Record<string, boolean>;
  monte: (Carta | null)[];
  pilha: Carta[];
  /** Número a bater; null = pilha limpa. */
  topo: number | null;
  pontos: Record<string, number>;
  ultimo: Jogada | null;
  resumo: Resumo | null;
  /** Conta jogadas (som e animação). */
  ev: number;
  fim: boolean;
}
type Random = { Shuffle: <T>(a: T[]) => T[]; Die: (faces: number) => number };

function comprar(G: ZiquiziraState, random: Random, p: string) {
  if (!G.monte.length && G.pilha.length > 1) G.monte = random.Shuffle(G.pilha.splice(0, G.pilha.length - 1));
  if (G.monte.length) G.maos[p].push(G.monte.pop()!);
}

function distribuir(G: ZiquiziraState, ids: string[], random: Random) {
  const monte = random.Shuffle(baralho());
  for (const p of ids) { G.maos[p] = monte.splice(0, MAO); G.reta[p] = false; }
  const i = monte.findIndex((c) => typeof c === 'number');
  G.pilha = monte.splice(i, 1) as Carta[];
  G.topo = G.pilha[0] as number;
  G.monte = monte;
  G.amuleto = random.Die(2) === 2 ? 10 : 0;
  G.rodada += 1;
}

export const ZiquiziraGame: Game<ZiquiziraState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, d?: unknown) => {
    const G: ZiquiziraState = {
      limite: opcao(d, 'limite', 50, 20, 200), rodada: 0, amuleto: 0, maos: {}, reta: {}, monte: [], pilha: [], topo: null,
      pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), ultimo: null, resumo: null, ev: 0, fim: false,
    };
    distribuir(G, ctx.playOrder, random);
    return G;
  },
  moves: {
    jogar: {
      client: false,
      move: ({ G, ctx, random, events }: { G: ZiquiziraState; ctx: Ctx; random: Random; events: { endTurn: (o?: { next: string }) => void } }, i: unknown) => {
        const p = ctx.currentPlayer;
        const mao = G.maos[p];
        if (G.fim || typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= mao.length) return INVALID_MOVE;
        const [carta] = mao.splice(i, 1) as Carta[];
        G.pilha.push(carta);
        let efeito: Jogada['efeito'] = 'passou';
        if (carta === 'B') efeito = 'denovo';
        else if (carta === 'F') efeito = 'figa';
        else if (carta === 'C') { efeito = 'limpou'; G.topo = null; }
        else {
          if (G.topo !== null && carta === G.topo) efeito = 'denovo';
          else if (G.topo !== null && carta > G.topo) efeito = 'comprou';
          G.topo = carta;
          if (efeito === 'comprou') comprar(G, random, p);
        }
        G.ultimo = { p, carta, efeito };
        G.ev += 1;

        if (!mao.length) {
          const ganho = Object.fromEntries(ctx.playOrder.map((q) => [q, q === p ? G.amuleto : pontosDe(G.maos[q] as Carta[])]));
          for (const q of ctx.playOrder) G.pontos[q] += ganho[q];
          G.resumo = { quem: p, amuleto: G.amuleto, ganho, sobras: Object.fromEntries(ctx.playOrder.map((q) => [q, [...G.maos[q]] as Carta[]])) };
          if (Object.values(G.pontos).some((v) => v >= G.limite)) { G.fim = true; return; }
          distribuir(G, ctx.playOrder, random);
          G.ultimo = null;
          // Quem abre a rodada gira pela mesa.
          events.endTurn({ next: ctx.playOrder[(G.rodada - 1) % ctx.numPlayers] });
          return;
        }
        if (!G.reta[p] && mao.length <= RETA) { G.reta[p] = true; G.maos[p] = random.Shuffle(mao); }
        if (efeito !== 'denovo') events.endTurn();
      },
    },
  },
  endIf: ({ G }) => {
    if (!G.fim) return;
    const menor = Math.min(...Object.values(G.pontos));
    return { vencedores: Object.keys(G.pontos).filter((p) => G.pontos[p] === menor) };
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    monte: G.monte.map(() => null),
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID && !G.reta[p] ? m : m.map(() => null)])),
  }),
};
