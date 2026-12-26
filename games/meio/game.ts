import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { lideres, livre } from '../festa';
import { BARALHO_MUDAS, BARALHO_PEDIDOS, ehPedido, muda, MUDAS_NA_MAO, NA_MAO, pedido, PEDIDOS_NA_MAO } from './cartas';
import { meta } from './meta';

// Entre cada par de vizinhos há um canteiro. Todos plantam uma carta em segredo, à esquerda ou à direita.
export type Lado = 'e' | 'd';
export interface Escolha { carta: string; lado: Lado }
export interface Plantada { carta: string; dono: string }
export interface Resultado { carta: string; canteiro: number; cumpriu: boolean }
export interface MeioState {
  maos: Record<string, string[]>;
  /** Canteiro i fica entre o jogador i (à direita dele) e o i+1 (à esquerda deste). */
  canteiros: Plantada[][];
  /** Escolhas pendentes. Na visão dos outros vira `true`. */
  escolhas: Record<string, Escolha | true>;
  /** Cartas reveladas no último turno. */
  ultimas: string[];
  turno: number;
  pontos: Record<string, number>;
  resultado: Resultado[] | null;
}

/** Índice do canteiro do lado `lado` do jogador da posição `i`. */
export const canteiroDe = (i: number, lado: Lado, n: number) => (lado === 'd' ? i : (i - 1 + n) % n);
export const donos = (k: number, ordem: string[]) => [ordem[k], ordem[(k + 1) % ordem.length]];

export function apurar(canteiros: Plantada[][], ordem: string[]) {
  const mudas = canteiros.map((z) => z.filter((x) => !ehPedido(x.carta)).map((x) => muda(x.carta)));
  const pontos: Record<string, number> = Object.fromEntries(ordem.map((p) => [p, 0]));
  const resultado: Resultado[] = [];
  canteiros.forEach((z, k) => {
    for (const { carta } of z) {
      if (!ehPedido(carta)) continue;
      const cumpriu = pedido(carta).vale(k, mudas);
      resultado.push({ carta, canteiro: k, cumpriu });
      if (cumpriu) for (const d of donos(k, ordem)) pontos[d] += pedido(carta).pontos;
    }
  });
  return { pontos, resultado };
}

type C = { G: MeioState; ctx: Ctx; playerID: string };

export const MeioGame: Game<MeioState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const mudas = random.Shuffle(BARALHO_MUDAS), pedidos = random.Shuffle(BARALHO_PEDIDOS);
    return {
      maos: Object.fromEntries(ctx.playOrder.map((p, i) => [p, [
        ...mudas.slice(i * MUDAS_NA_MAO, (i + 1) * MUDAS_NA_MAO),
        ...pedidos.slice(i * PEDIDOS_NA_MAO, (i + 1) * PEDIDOS_NA_MAO),
      ].sort()])),
      canteiros: ctx.playOrder.map(() => []),
      escolhas: {}, ultimas: [], turno: 1,
      pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
      resultado: null,
    };
  },
  turn: { activePlayers: ActivePlayers.ALL },
  moves: {
    plantar: livre(({ G, ctx, playerID }: C, carta: unknown, lado: unknown) => {
      if (G.resultado || Object.hasOwn(G.escolhas, playerID)) return INVALID_MOVE;
      if (typeof carta !== 'string' || !G.maos[playerID]?.includes(carta) || (lado !== 'e' && lado !== 'd')) return INVALID_MOVE;
      G.escolhas[playerID] = { carta, lado };
      if (Object.keys(G.escolhas).length < ctx.numPlayers) return;
      G.ultimas = [];
      ctx.playOrder.forEach((p, i) => {
        const e = G.escolhas[p] as Escolha;
        G.maos[p] = G.maos[p].filter((c) => c !== e.carta);
        G.canteiros[canteiroDe(i, e.lado, ctx.numPlayers)].push({ carta: e.carta, dono: p });
        G.ultimas.push(e.carta);
      });
      G.escolhas = {};
      if (G.turno < NA_MAO) G.turno += 1;
      else Object.assign(G, apurar(G.canteiros, ctx.playOrder));
    }, true),
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : m.map(() => '?')])),
    escolhas: Object.fromEntries(Object.entries(G.escolhas).map(([p, e]) => [p, p === playerID ? e : (true as const)])),
  }),
  endIf: ({ G }) => (G.resultado ? { vencedores: lideres(G.pontos) } : undefined),
};
