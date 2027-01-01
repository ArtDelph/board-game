import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { livre } from '../festa';
import { meta } from './meta';

// The Resistance (Don Eskridge), jogo base: sem cartas de Trama nem papéis de Avalon. Ver docs/resistance.md.
export type Fase = 'espera' | 'time' | 'voto' | 'missao' | 'fim';
/** 's' = sim no voto, sucesso na missão. '' = já escolheu, mas a escolha está escondida. */
export type Voto = 's' | 'n' | '';
export type Carta = 's' | 'f' | '';
export interface Missao { lider: string; time: string[]; sabotagens: number; falhou: boolean }
export interface Votacao { n: number; lider: string; time: string[]; votos: Record<string, Voto>; aprovada: boolean }
export interface ResistanceState {
  fase: Fase;
  /** Na visão: só os espiões (e todos no fim) recebem a lista. */
  espioes: string[];
  lider: string;
  time: string[];
  votos: Record<string, Voto>;
  cartas: Record<string, Carta>;
  /** Times rejeitados em seguida nesta missão. */
  rejeicoes: number;
  missoes: Missao[];
  votacao: Votacao | null;
  vencedor: 'resistencia' | 'espioes' | null;
}

const ESPIOES: Record<number, number> = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
const TIMES: Record<number, number[]> = {
  5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5],
};
export const qtdEspioes = (n: number) => ESPIOES[n];
export const tamanhos = (n: number) => TIMES[n];
/** Sabotagens necessárias para a missão `i` (0 a 4) falhar: só a 4ª, com 7 ou mais, pede 2. */
export const precisa = (n: number, i: number) => (i === 3 && n >= 7 ? 2 : 1);

type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: ResistanceState; ctx: Ctx; playerID: string; random: Random };

const seguinte = (ctx: Ctx, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.playOrder.length];
function acabar(G: ResistanceState, v: 'resistencia' | 'espioes') {
  G.vencedor = v;
  G.fase = 'fim';
}
function proximoLider(G: ResistanceState, ctx: Ctx) {
  G.lider = seguinte(ctx, G.lider);
  G.time = [];
  G.votos = {};
  G.cartas = {};
  G.fase = 'time';
}

export const ResistanceGame: Game<ResistanceState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: () => ({ fase: 'espera', espioes: [], lider: '0', time: [], votos: {}, cartas: {}, rejeicoes: 0, missoes: [], votacao: null, vencedor: null }),
  turn: { activePlayers: ActivePlayers.ALL },
  // Também roda no navegador sobre o estado já filtrado: precisa dar o mesmo resultado na segunda vez.
  playerView: ({ G, playerID }) => {
    const fim = G.fase === 'fim';
    const eu = playerID ?? '';
    const esconder = <T extends string>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).map(([p, v]) => [p, p === eu ? v : ''])) as Record<string, T>;
    return {
      ...G,
      espioes: fim || G.espioes.includes(eu) ? G.espioes : [],
      votos: G.fase === 'voto' ? esconder(G.votos) : G.votos,
      // Cartas de missão nunca são reveladas por pessoa, nem no fim.
      cartas: esconder(G.cartas),
    };
  },
  moves: {
    comecar: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      G.espioes = random.Shuffle([...ctx.playOrder]).slice(0, ESPIOES[ctx.numPlayers]).sort((a, b) => Number(a) - Number(b));
      G.lider = random.Shuffle([...ctx.playOrder])[0];
      G.fase = 'time';
    }),
    propor: livre(({ G, ctx, playerID }: C, ids: unknown) => {
      if (G.fase !== 'time' || playerID !== G.lider || !Array.isArray(ids)) return INVALID_MOVE;
      const time = ctx.playOrder.filter((p) => ids.includes(p));
      const n = TIMES[ctx.numPlayers][G.missoes.length];
      if (ids.length !== n || time.length !== n) return INVALID_MOVE;
      G.time = time;
      G.votos = {};
      G.fase = 'voto';
    }),
    /** Pode trocar enquanto faltar alguém; revela tudo junto. Empate rejeita. */
    votar: livre(({ G, ctx, playerID }: C, v: unknown) => {
      if (G.fase !== 'voto' || (v !== 's' && v !== 'n') || !ctx.playOrder.includes(playerID)) return INVALID_MOVE;
      G.votos[playerID] = v;
      if (!ctx.playOrder.every((p) => p in G.votos)) return;
      const sim = Object.values(G.votos).filter((x) => x === 's').length;
      const aprovada = sim * 2 > ctx.numPlayers;
      G.votacao = { n: (G.votacao?.n ?? 0) + 1, lider: G.lider, time: [...G.time], votos: { ...G.votos }, aprovada };
      if (aprovada) {
        G.rejeicoes = 0;
        G.cartas = {};
        G.fase = 'missao';
      } else if (++G.rejeicoes >= 5) acabar(G, 'espioes');
      else proximoLider(G, ctx);
    }, true),
    /** `redact`: a carta não pode ir para o histórico dos outros. */
    jogar: livre(({ G, ctx, playerID }: C, c: unknown) => {
      if (G.fase !== 'missao' || (c !== 's' && c !== 'f') || !G.time.includes(playerID) || playerID in G.cartas) return INVALID_MOVE;
      if (c === 'f' && !G.espioes.includes(playerID)) return INVALID_MOVE;
      G.cartas[playerID] = c;
      if (!G.time.every((p) => p in G.cartas)) return;
      const sabotagens = Object.values(G.cartas).filter((x) => x === 'f').length;
      G.missoes.push({ lider: G.lider, time: [...G.time], sabotagens, falhou: sabotagens >= precisa(ctx.numPlayers, G.missoes.length) });
      const falhas = G.missoes.filter((m) => m.falhou).length;
      if (falhas >= 3) { G.cartas = {}; acabar(G, 'espioes'); }
      else if (G.missoes.length - falhas >= 3) { G.cartas = {}; acabar(G, 'resistencia'); }
      else proximoLider(G, ctx);
    }, true),
  },
  endIf: ({ G, ctx }) => {
    if (G.fase !== 'fim') return undefined;
    return { vencedores: ctx.playOrder.filter((p) => G.espioes.includes(p) === (G.vencedor === 'espioes')) };
  },
};
