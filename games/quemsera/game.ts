import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { PERSONAGENS, pergunta } from './personagens';

export interface Lance { p: string; q?: string; sim?: boolean; palpite?: number; certo?: boolean }
export interface QuemSeraState {
  /** Índice do personagem secreto de cada assento; vazio antes de começar, -1 = oculto (playerView). */
  segredos: Record<string, number>;
  historico: Lance[];
  vencedor: string | null;
}

const outro = (p: string) => (p === '0' ? '1' : '0');
const comecou = (G: QuemSeraState) => Object.keys(G.segredos).length > 0;

export const QuemSeraGame: Game<QuemSeraState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: () => ({ segredos: {}, historico: [], vencedor: null }),
  // Só o servidor sabe os segredos: nada aqui pode ser previsto no navegador.
  moves: {
    comecar: {
      client: false,
      move: ({ G, random }) => {
        if (comecou(G)) return INVALID_MOVE;
        const [a, b] = random.Shuffle(PERSONAGENS.map((_, i) => i));
        G.segredos = { '0': a, '1': b };
      },
    },
    perguntar: {
      client: false,
      move: ({ G, playerID, events }, id: unknown) => {
        const q = pergunta(id);
        if (!comecou(G) || !q || G.historico.some((l) => l.p === playerID && l.q === q.id)) return INVALID_MOVE;
        G.historico.push({ p: playerID, q: q.id, sim: q.teste(PERSONAGENS[G.segredos[outro(playerID)]]) });
        events.endTurn();
      },
    },
    palpitar: {
      client: false,
      move: ({ G, playerID }, i: unknown) => {
        if (!comecou(G) || !Number.isInteger(i) || (i as number) < 0 || (i as number) >= PERSONAGENS.length) return INVALID_MOVE;
        const certo = G.segredos[outro(playerID)] === i;
        G.historico.push({ p: playerID, palpite: i as number, certo });
        G.vencedor = certo ? playerID : outro(playerID);
      },
    },
  },
  endIf: ({ G }) => (G.vencedor ? { winner: G.vencedor } : undefined),
  playerView: ({ G, ctx, playerID }) =>
    ctx.gameover ? G : { ...G, segredos: Object.fromEntries(Object.entries(G.segredos).map(([p, v]) => [p, p === playerID ? v : -1])) },
};
