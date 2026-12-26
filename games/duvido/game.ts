import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { acabou, em, hora, livre, opcao, type ComRelogio } from '../festa';
import { meta } from './meta';
import { PERGUNTAS } from './perguntas';

// Cada palpite precisa ser maior que o anterior; quem não acredita diz "Duvido!" e a resposta aparece.
export const MAXIMO = 1_000_000_000;

export interface Resultado {
  resposta: number;
  /** Último palpite e seu autor (null = o tempo acabou antes do primeiro). */
  palpite: number | null;
  autor: string | null;
  duvidou: string | null;
  levou: string;
}
export interface DuvidoState extends ComRelogio {
  fase: 'espera' | 'palpite' | 'revelado';
  alvo: number;
  segundos: number;
  patos: Record<string, number>;
  vez: string;
  rodada: number;
  pergunta: string;
  lance: { p: string; n: number } | null;
  resultado: Resultado | null;
  encerrado: boolean;
  /** Só no servidor: índices das perguntas por sair e a da rodada. */
  baralho?: number[];
  carta?: number;
}
type C = { G: DuvidoState; ctx: Ctx; playerID: string; random: { Shuffle: <T>(a: T[]) => T[] } };

const relogio = (G: DuvidoState) => { G.fim = G.segundos ? em(G.segundos) : null; };

function sortear({ G, random }: Pick<C, 'G' | 'random'>) {
  if (!G.baralho?.length) G.baralho = random.Shuffle(PERGUNTAS.map((_, i) => i));
  G.carta = G.baralho.pop()!;
  G.pergunta = PERGUNTAS[G.carta][0];
  G.lance = null;
  G.resultado = null;
  G.rodada += 1;
  G.fase = 'palpite';
  relogio(G);
}

function revelar(G: DuvidoState, levou: string, duvidou: string | null) {
  G.patos[levou] += 1;
  G.resultado = { resposta: PERGUNTAS[G.carta!][1], palpite: G.lance?.n ?? null, autor: G.lance?.p ?? null, duvidou, levou };
  G.vez = levou;
  G.fase = 'revelado';
  G.fim = null;
  if (G.patos[levou] >= G.alvo) G.encerrado = true;
}

const minhaVez = (G: DuvidoState, p: string) => G.fase === 'palpite' && !G.encerrado && p === G.vez;

export const DuvidoGame: Game<DuvidoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  turn: { activePlayers: { all: 'joga' } },
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera', alvo: opcao(d, 'patos', 3, 2, 10), segundos: opcao(d, 'segundos', 0, 0, 300),
    patos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), vez: ctx.playOrder[0],
    rodada: 0, pergunta: '', lance: null, resultado: null, encerrado: false, fim: null,
  }),
  playerView: ({ G }) => {
    const { baralho: _b, carta: _c, ...v } = G;
    return { ...v, agora: hora(G) };
  },
  moves: {
    comecar: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      G.vez = random.Shuffle([...ctx.playOrder])[0];
      sortear({ G, random });
    }),
    palpitar: livre(({ G, ctx, playerID }: C, n: unknown) => {
      if (!minhaVez(G, playerID) || typeof n !== 'number' || !Number.isInteger(n) || n <= (G.lance?.n ?? 0) || n > MAXIMO) return INVALID_MOVE;
      G.lance = { p: playerID, n };
      G.vez = ctx.playOrder[(ctx.playOrder.indexOf(playerID) + 1) % ctx.numPlayers];
      relogio(G);
    }),
    duvidar: livre(({ G, playerID }: C) => {
      if (!minhaVez(G, playerID) || !G.lance) return INVALID_MOVE;
      revelar(G, G.lance.n > PERGUNTAS[G.carta!][1] ? G.lance.p : playerID, playerID);
    }),
    continuar: livre(({ G, random }: C) => {
      if (G.fase !== 'revelado' || G.encerrado) return INVALID_MOVE;
      sortear({ G, random });
    }),
    tempo: livre(({ G }: C) => {
      if (G.fase !== 'palpite' || !acabou(G)) return INVALID_MOVE;
      revelar(G, G.vez, null);
    }),
  },
  endIf: ({ G }) => {
    if (!G.encerrado) return;
    const min = Math.min(...Object.values(G.patos));
    return { vencedores: Object.keys(G.patos).filter((p) => G.patos[p] === min) };
  },
};
