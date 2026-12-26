import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { limpo, livre, opcao } from '../festa';
import { meta } from './meta';
import { TEMAS } from './temas';

// Tier Up (cooperativo, Fel Barros). Regras e pontos em aberto: docs/tierup.md.
export const NIVEIS = ['S', 'A', 'B', 'C', 'F'] as const;
export type Nivel = (typeof NIVEIS)[number];
export const MAX_RESPOSTA = 40;

export interface TierUpState {
  fase: 'espera' | 'escrever' | 'montar' | 'ajustar' | 'revelado' | 'fim';
  rodadas: number;
  rodada: number;
  tema: string;
  /** SEGREDO. */
  baralho: string[];
  /** SEGREDO até revelar: cada um só vê o próprio. */
  niveis: Record<string, Nivel>;
  /** Durante a escrita, o texto dos outros chega vazio. */
  respostas: Record<string, string>;
  /** Onde a mesa pôs a resposta de cada um. */
  posicoes: Record<string, Nivel>;
  /** Quem já fechou o debate. Qualquer movimento zera. */
  pronto: Record<string, boolean>;
  ultimo: { p: string; alvo: string; para: Nivel } | null;
  acertos: number;
  jogadas: number;
}

type C = { G: TierUpState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] } };

/** Cada um faz a colocação inicial da resposta do próximo da mesa: a própria, ele já sabe o nível. */
export const alvoDe = (ordem: string[], p: string) => ordem[(ordem.indexOf(p) + 1) % ordem.length];

function nova({ G, ctx, random }: Pick<C, 'G' | 'ctx' | 'random'>) {
  G.rodada += 1;
  G.fase = 'escrever';
  G.tema = G.baralho.pop()!;
  // 10 quadros: 2 de cada nível.
  const quadros = random.Shuffle([...NIVEIS, ...NIVEIS]);
  G.niveis = Object.fromEntries(ctx.playOrder.map((p, i) => [p, quadros[i]]));
  G.respostas = {};
  G.posicoes = {};
  G.pronto = {};
  G.ultimo = null;
}

/** Avança a etapa quando ninguém mais precisa agir. */
function avancar(G: TierUpState, ctx: Ctx, forcar = false) {
  // Forçar vale só para a etapa em que se estava, nunca para a seguinte.
  const de = G.fase;
  const todos = (r: Record<string, unknown>) => ctx.playOrder.every((p) => r[p] !== undefined);
  if (G.fase === 'escrever' && ((forcar && de === 'escrever') || todos(G.respostas))) G.fase = 'montar';
  // Quem não respondeu fica fora da rodada.
  const emJogo = ctx.playOrder.filter((p) => G.respostas[p] !== undefined);
  if (G.fase === 'montar' && ((forcar && de === 'montar') || emJogo.every((p) => G.posicoes[p] !== undefined))) {
    // Resposta que ninguém pôs entra no meio, para aparecer e poder ser movida.
    for (const p of emJogo) G.posicoes[p] ??= 'B';
    G.fase = 'ajustar';
  } else if (G.fase === 'ajustar' && ((forcar && de === 'ajustar') || todos(G.pronto))) {
    G.fase = 'revelado';
    G.jogadas += emJogo.length;
    G.acertos += emJogo.filter((p) => G.posicoes[p] === G.niveis[p]).length;
  }
}

/** Resposta que `p` põe na tier list: a do próximo da mesa que respondeu (nunca a própria). */
export function paraColocar(G: Pick<TierUpState, 'respostas'>, ordem: string[], p: string): string | null {
  for (let q = alvoDe(ordem, p); q !== p; q = alvoDe(ordem, q)) if (G.respostas[q] !== undefined) return q;
  return null;
}

export const TierUpGame: Game<TierUpState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ random }, d?: unknown) => ({
    fase: 'espera', rodadas: opcao(d, 'rodadas', 5, 1, 10), rodada: 0, tema: '', baralho: random.Shuffle([...TEMAS]),
    niveis: {}, respostas: {}, posicoes: {}, pronto: {}, ultimo: null, acertos: 0, jogadas: 0,
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => {
    const aberto = G.fase === 'revelado' || G.fase === 'fim';
    const meus = <T,>(r: Record<string, T>, outro: (v: T) => T | null) =>
      Object.fromEntries(Object.entries(r).flatMap(([p, v]) => {
        const x = p === playerID ? v : outro(v);
        return x === null ? [] : [[p, x]];
      })) as Record<string, T>;
    return {
      ...G,
      baralho: [],
      niveis: aberto ? G.niveis : meus(G.niveis, () => null),
      respostas: G.fase === 'escrever' ? meus(G.respostas, () => '') : G.respostas,
    };
  },
  moves: {
    comecar: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      nova({ G, ctx, random });
    }),
    trocarTema: livre(({ G }: C, rodada: unknown) => {
      if (G.fase !== 'escrever' || rodada !== G.rodada || Object.keys(G.respostas).length || !G.baralho.length) return INVALID_MOVE;
      G.tema = G.baralho.pop()!;
    }),
    responder: livre(({ G, ctx, playerID }: C, texto: unknown) => {
      const t = limpo(texto, MAX_RESPOSTA);
      if (G.fase !== 'escrever' || !t) return INVALID_MOVE;
      G.respostas[playerID] = t;
      avancar(G, ctx);
    }, true),
    colocar: livre(({ G, ctx, playerID }: C, nivel: unknown) => {
      const alvo = paraColocar(G, ctx.playOrder, playerID);
      if (G.fase !== 'montar' || !alvo || !NIVEIS.includes(nivel as Nivel)) return INVALID_MOVE;
      G.posicoes[alvo] = nivel as Nivel;
      avancar(G, ctx);
    }),
    /** Depois de tudo colocado, todos sobem (-1) ou descem (+1) respostas dos outros à vontade. `de` recusa clique sobre posição velha. */
    ajustar: livre(({ G, ctx, playerID }: C, alvo: unknown, de: unknown, dir: unknown) => {
      if (G.fase !== 'ajustar' || typeof alvo !== 'string' || alvo === playerID || !ctx.playOrder.includes(alvo)) return INVALID_MOVE;
      const atual = G.posicoes[alvo];
      if (!atual || atual !== de || (dir !== 1 && dir !== -1)) return INVALID_MOVE;
      const para = NIVEIS[NIVEIS.indexOf(atual) + dir];
      if (!para) return INVALID_MOVE;
      G.posicoes[alvo] = para;
      G.pronto = {};
      G.ultimo = { p: playerID, alvo, para };
    }),
    /** Alterna "pronto"; com todos prontos, revela. */
    pronto: livre(({ G, ctx, playerID }: C) => {
      if (G.fase !== 'ajustar') return INVALID_MOVE;
      if (G.pronto[playerID]) delete G.pronto[playerID];
      else G.pronto[playerID] = true;
      avancar(G, ctx);
    }),
    /** Alguém caiu: o grupo segue sem esperar. `fase` recusa clique atrasado. */
    seguir: livre(({ G, ctx }: C, fase: unknown, rodada: unknown) => {
      if (fase !== G.fase || rodada !== G.rodada || !['escrever', 'montar', 'ajustar'].includes(G.fase)) return INVALID_MOVE;
      if (G.fase === 'escrever' && !Object.keys(G.respostas).length) return INVALID_MOVE;
      avancar(G, ctx, true);
    }),
    proxima: livre(({ G, ctx, random }: C, rodada: unknown) => {
      if (G.fase !== 'revelado' || rodada !== G.rodada) return INVALID_MOVE;
      if (G.rodada >= G.rodadas) G.fase = 'fim';
      else nova({ G, ctx, random });
    }),
  },
  // Cooperativo sem meta no material conhecido: só conta como vitória da mesa quando acerta tudo.
  endIf: ({ G, ctx }) => (G.fase === 'fim'
    ? { vencedores: G.acertos === G.jogadas ? ctx.playOrder : [], acertos: G.acertos, total: G.jogadas }
    : undefined),
};
