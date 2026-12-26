import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, lideres, limpo, livre, opcao, quase, type ComRelogio } from '../festa';
import { PALAVRAS } from '../palavras';
import { meta } from './meta';
import { MAX_BALDES, MAX_PEDACOS, pedacoOk } from './traco';

export type Fase = 'espera' | 'escolher' | 'desenhar' | 'revelar' | 'fim';
export interface RabiscoState extends ComRelogio {
  fase: Fase;
  /** Quantos desenhos já começaram. */
  vez: number;
  total: number;
  segundos: number;
  artista: string;
  /** Só o artista vê. */
  opcoes: string[];
  /** null para quem ainda não acertou. */
  palavra: string | null;
  /** "_ _ _" com as letras já reveladas. */
  forma: string;
  /** Hora de revelar a próxima letra. */
  proxDica: number | null;
  /** Objeto (e não lista) para a diferença enviada a cada traço ser mínima. */
  tracos: Record<string, string>;
  seq: number;
  palpites: { p: string; t: string }[];
  acertos: string[];
  /** Último palpite "quase" de cada um: só a própria pessoa vê. */
  quase: Record<string, string>;
  pontos: Record<string, number>;
  ganho: Record<string, number>;
  usadas: string[];
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: RabiscoState; ctx: Ctx; playerID: string; random: Random };
export const T_ESCOLHER = 20, T_REVELAR = 10;

const esconder = (w: string) => w.replace(/[\p{L}\p{N}]/gu, '_');
function novaVez(G: RabiscoState, ctx: Ctx, random: Random) {
  if (G.vez >= G.total) { G.fase = 'fim'; G.fim = null; return; }
  G.artista = ctx.playOrder[G.vez % ctx.numPlayers];
  G.vez += 1;
  const livres = PALAVRAS.filter((w) => !G.usadas.includes(w));
  G.opcoes = random.Shuffle(livres.length >= 3 ? livres : PALAVRAS).slice(0, 3);
  G.palavra = null;
  G.forma = '';
  G.tracos = {};
  G.seq = 0;
  G.palpites = [];
  G.acertos = [];
  G.quase = {};
  G.ganho = {};
  G.proxDica = null;
  G.fase = 'escolher';
  G.fim = em(T_ESCOLHER);
}
function comecarDesenho(G: RabiscoState, i: number) {
  G.palavra = G.opcoes[i];
  G.usadas.push(G.palavra);
  G.opcoes = [];
  G.forma = esconder(G.palavra);
  G.fase = 'desenhar';
  G.fim = em(G.segundos);
  G.proxDica = em(G.segundos / 2);
}
function revelar(G: RabiscoState, n: number) {
  // O artista ganha conforme a parte da mesa que acertou.
  if (G.acertos.length) { G.ganho[G.artista] = Math.round((100 * G.acertos.length) / (n - 1)); G.pontos[G.artista] += G.ganho[G.artista]; }
  G.forma = G.palavra!;
  G.proxDica = null;
  G.fase = 'revelar';
  G.fim = em(T_REVELAR);
}
function darLetra(G: RabiscoState, random: Random) {
  const w = [...G.palavra!], f = [...G.forma];
  const escondidas = f.flatMap((c, i) => (c === '_' ? [i] : []));
  const i = random.Shuffle(escondidas)[0];
  if (escondidas.length > 2) f[i] = w[i];
  G.forma = f.join('');
  // A segunda (e última) letra sai quando faltar um quarto do tempo.
  const quarto = G.fim! - G.segundos * 250;
  G.proxDica = Date.now() < quarto ? quarto : null;
}

export const RabiscoGame: Game<RabiscoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  // Manda só a diferença a cada traço, em vez do desenho inteiro.
  deltaState: true,
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera', vez: 0, total: opcao(d, 'voltas', 2, 1, 5) * ctx.numPlayers, segundos: opcao(d, 'segundos', 90, 40, 180), artista: ctx.playOrder[0],
    opcoes: [], palavra: null, forma: '', proxDica: null, tracos: {}, seq: 0, palpites: [], acertos: [], quase: {},
    pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), ganho: {}, usadas: [], fim: null,
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => {
    const eu = playerID ?? '';
    const sabe = G.fase === 'revelar' || G.fase === 'fim' || G.artista === eu || G.acertos.includes(eu);
    return {
      ...G,
      agora: hora(G),
      usadas: [],
      opcoes: G.artista === eu ? G.opcoes : [],
      palavra: sabe ? G.palavra : null,
      quase: Object.hasOwn(G.quase, eu) ? { [eu]: G.quase[eu] } : {},
    };
  },
  moves: {
    comecar: livre(({ G, ctx, random }: C) => { if (G.fase !== 'espera') return INVALID_MOVE; novaVez(G, ctx, random); }),
    escolher: livre(({ G, playerID }: C, i: unknown) => {
      if (G.fase !== 'escolher' || playerID !== G.artista || !Number.isInteger(i) || !G.opcoes[i as number]) return INVALID_MOVE;
      comecarDesenho(G, i as number);
    }, true),
    /** O servidor não guarda estes traços no histórico (ver server/storage.ts). */
    traco: livre(({ G, playerID }: C, s: unknown) => {
      if (G.fase !== 'desenhar' || playerID !== G.artista || !pedacoOk(s) || Object.keys(G.tracos).length >= MAX_PEDACOS) return INVALID_MOVE;
      if (s[0] === 'b' && Object.values(G.tracos).filter((x) => x[0] === 'b').length >= MAX_BALDES) return INVALID_MOVE;
      G.tracos[String(G.seq++)] = s;
    }),
    desfazer: livre(({ G, playerID }: C) => {
      if (G.fase !== 'desenhar' || playerID !== G.artista) return INVALID_MOVE;
      const ks = Object.keys(G.tracos).sort((a, b) => Number(b) - Number(a));
      if (!ks.length) return INVALID_MOVE;
      for (const k of ks) { const novo = G.tracos[k][0] !== 'c'; delete G.tracos[k]; if (novo) break; }
    }),
    limpar: livre(({ G, playerID }: C) => { if (G.fase !== 'desenhar' || playerID !== G.artista) return INVALID_MOVE; G.tracos = {}; }),
    palpitar: livre(({ G, ctx, playerID }: C, t: unknown) => {
      const x = limpo(t, 40);
      if (G.fase !== 'desenhar' || playerID === G.artista || G.acertos.includes(playerID) || !chave(x)) return INVALID_MOVE;
      delete G.quase[playerID];
      if (chave(x) === chave(G.palavra!)) {
        const v = 50 + Math.max(0, Math.round((50 * (G.fim! - Date.now())) / (G.segundos * 1000)));
        G.acertos.push(playerID);
        G.ganho[playerID] = v;
        G.pontos[playerID] += v;
        if (G.acertos.length === ctx.numPlayers - 1) revelar(G, ctx.numPlayers);
      } else if (quase(x, G.palavra!)) G.quase[playerID] = x; // não entra na lista: entregaria a palavra
      else G.palpites = [...G.palpites, { p: playerID, t: x }].slice(-30);
    }, true),
    proxima: livre(({ G, ctx, random }: C) => { if (G.fase !== 'revelar') return INVALID_MOVE; novaVez(G, ctx, random); }),
    tempo: livre(({ G, ctx, random }: C) => {
      if (acabou(G)) {
        if (G.fase === 'escolher') comecarDesenho(G, 0);
        else if (G.fase === 'desenhar') revelar(G, ctx.numPlayers);
        else if (G.fase === 'revelar') novaVez(G, ctx, random);
        else return INVALID_MOVE;
      } else if (G.fase === 'desenhar' && G.proxDica !== null && Date.now() >= G.proxDica) darLetra(G, random);
      else return INVALID_MOVE;
    }),
  },
  endIf: ({ G }) => (G.fase === 'fim' ? { vencedores: lideres(G.pontos) } : undefined),
};
