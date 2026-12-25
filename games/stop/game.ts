import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, lideres, limpo, livre, norm, opcao, type ComRelogio } from '../festa';
import { LETRAS, PACOTES } from './categorias';
import { meta } from './meta';

export type Fase = 'espera' | 'escrever' | 'parando' | 'votar' | 'placar' | 'fim';
export interface StopState extends ComRelogio {
  fase: Fase;
  rodada: number;
  rodadas: number;
  segundos: number;
  categorias: string[];
  letra: string;
  sorteio: string[];
  /** Durante a escrita, cada um só vê as próprias respostas. */
  respostas: Record<string, string[]>;
  /** Quantas categorias cada um já preencheu. */
  feitas: Record<string, number>;
  quemParou: string | null;
  /** Categoria em conferência. */
  cat: number;
  /** Quem recusou a resposta de cada pessoa na categoria em conferência. */
  contra: Record<string, string[]>;
  pronto: string[];
  /** Pontos por pessoa e categoria nesta rodada. */
  notas: Record<string, number[]>;
  pontos: Record<string, number>;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: StopState; ctx: Ctx; playerID: string; random: Random };
export const T_PARAR = 5, T_VOTAR = 30, T_PLACAR = 25;

export const comecaCom = (t: string, letra: string) => norm(t).startsWith(letra.toLowerCase());
/** Recusada quando mais da metade dos outros jogadores não aceita. */
export const recusada = (G: Pick<StopState, 'contra' | 'respostas'>, p: string) => (G.contra[p]?.length ?? 0) * 2 > Object.keys(G.respostas).length - 1;

/** 15 = só você respondeu; 10 = resposta única; 5 = repetida; 0 = vazia, letra errada ou recusada. */
export function notasDaCategoria(G: Pick<StopState, 'contra' | 'respostas' | 'letra' | 'cat'>): Record<string, number> {
  const ps = Object.keys(G.respostas);
  const vale = ps.filter((p) => comecaCom(G.respostas[p][G.cat], G.letra) && !recusada(G, p));
  return Object.fromEntries(ps.map((p) => {
    if (!vale.includes(p)) return [p, 0];
    if (vale.length === 1) return [p, 15];
    const igual = vale.some((q) => q !== p && chave(G.respostas[q][G.cat]) === chave(G.respostas[p][G.cat]));
    return [p, igual ? 5 : 10];
  }));
}
function novaRodada(G: StopState, ctx: Ctx) {
  G.rodada += 1;
  G.letra = G.sorteio.pop()!;
  G.respostas = Object.fromEntries(ctx.playOrder.map((p) => [p, G.categorias.map(() => '')]));
  G.feitas = Object.fromEntries(ctx.playOrder.map((p) => [p, 0]));
  G.notas = Object.fromEntries(ctx.playOrder.map((p) => [p, []]));
  G.quemParou = null;
  G.cat = 0;
  G.contra = {};
  G.pronto = [];
  G.fase = 'escrever';
  G.fim = em(G.segundos);
}
function conferir(G: StopState) { G.fase = 'votar'; G.fim = em(T_VOTAR); }
function fecharCategoria(G: StopState) {
  for (const [p, v] of Object.entries(notasDaCategoria(G))) { G.notas[p].push(v); G.pontos[p] += v; }
  G.contra = {};
  G.pronto = [];
  if (G.cat + 1 < G.categorias.length) { G.cat += 1; G.fim = em(T_VOTAR); } else { G.fase = 'placar'; G.fim = em(T_PLACAR); }
}
function seguir(G: StopState, ctx: Ctx) {
  if (G.rodada >= G.rodadas) { G.fase = 'fim'; G.fim = null; } else novaRodada(G, ctx);
}

export const StopGame: Game<StopState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }, d?: unknown) => {
    const pac = (d as { categorias?: unknown } | null | undefined)?.categorias;
    return {
      fase: 'espera', rodada: 0, rodadas: opcao(d, 'rodadas', 5, 1, 15), segundos: opcao(d, 'segundos', 90, 30, 300),
      categorias: PACOTES[typeof pac === 'string' && Object.hasOwn(PACOTES, pac) ? pac : 'classico'].itens,
      letra: '', sorteio: [], respostas: Object.fromEntries(ctx.playOrder.map((p) => [p, []])), feitas: {}, quemParou: null, cat: 0, contra: {}, pronto: [], notas: {},
      pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), fim: null,
    };
  },
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => {
    const oculto = G.fase === 'escrever' || G.fase === 'parando';
    // Na conferência, só aparecem as categorias já abertas.
    const ver = (p: string, i: number) => p === playerID || (!oculto && (G.fase !== 'votar' || i <= G.cat));
    return { ...G, agora: hora(G), sorteio: [], respostas: Object.fromEntries(Object.entries(G.respostas).map(([p, l]) => [p, l.map((t, i) => (ver(p, i) ? t : ''))])) };
  },
  moves: {
    comecar: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      G.sorteio = random.Shuffle([...LETRAS]); // no setup, o estado inicial entregaria a ordem
      novaRodada(G, ctx);
    }),
    escrever: livre(({ G, playerID }: C, i: unknown, t: unknown) => {
      if ((G.fase !== 'escrever' && G.fase !== 'parando') || typeof t !== 'string' || !Number.isInteger(i) || (i as number) < 0 || (i as number) >= G.categorias.length) return INVALID_MOVE;
      G.respostas[playerID][i as number] = limpo(t, 40);
      G.feitas[playerID] = G.respostas[playerID].filter((x) => chave(x)).length;
    }, true),
    /** "Stop!": só com tudo preenchido e na letra certa. Os outros têm poucos segundos para terminar. */
    parar: livre(({ G, playerID }: C) => {
      if (G.fase !== 'escrever' || !G.respostas[playerID].every((t) => comecaCom(t, G.letra))) return INVALID_MOVE;
      G.quemParou = playerID;
      G.fase = 'parando';
      G.fim = Math.min(G.fim ?? Infinity, em(T_PARAR));
    }),
    /** Recusa (ou volta a aceitar) a resposta de outra pessoa. */
    contestar: livre(({ G, playerID }: C, alvo: unknown) => {
      if (G.fase !== 'votar' || typeof alvo !== 'string' || !Object.hasOwn(G.respostas, alvo) || alvo === playerID || !comecaCom(G.respostas[alvo][G.cat], G.letra)) return INVALID_MOVE;
      const l = G.contra[alvo] ?? [];
      G.contra[alvo] = l.includes(playerID) ? l.filter((p) => p !== playerID) : [...l, playerID];
    }),
    /** `cat` evita que um toque atrasado pule a categoria seguinte. */
    pronto: livre(({ G, ctx, playerID }: C, cat: unknown) => {
      if (G.fase !== 'votar' || cat !== G.cat || G.pronto.includes(playerID)) return INVALID_MOVE;
      G.pronto.push(playerID);
      if (G.pronto.length === ctx.numPlayers) fecharCategoria(G);
    }),
    proxima: livre(({ G, ctx }: C) => { if (G.fase !== 'placar') return INVALID_MOVE; seguir(G, ctx); }),
    tempo: livre(({ G, ctx }: C) => {
      if (!acabou(G)) return INVALID_MOVE;
      if (G.fase === 'escrever' || G.fase === 'parando') conferir(G);
      else if (G.fase === 'votar') fecharCategoria(G);
      else if (G.fase === 'placar') seguir(G, ctx);
      else return INVALID_MOVE;
    }),
  },
  endIf: ({ G }) => (G.fase === 'fim' ? { vencedores: lideres(G.pontos) } : undefined),
};
