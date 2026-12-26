import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, em, hora, lideres, livre, opcao, type ComRelogio } from '../festa';
import { ITENS } from './itens';
import { meta } from './meta';

// Aparece um item com o tamanho conhecido; a mesa estica outro até achar que está na medida certa.
export type Modo = 'juntos' | 'duelo';
export type Fase = 'espera' | 'palpite' | 'resultado' | 'fim';
export interface NaMedidaState extends ComRelogio {
  fase: Fase;
  modo: Modo;
  rodada: number;
  rodadas: number;
  segundos: number;
  /** Índices em ITENS: o de referência e o que se quer medir. */
  ref: number;
  alvo: number;
  /** Faixa (cm) da régua, sorteada para o meio não entregar a resposta. */
  min: number;
  max: number;
  /** Palpite em cm de cada um. No duelo, só o próprio até o resultado. */
  palpites: Record<string, number>;
  prontos: string[];
  /** Cooperativo: a resposta da mesa (meio dos palpites). */
  resposta: number | null;
  ganho: Record<string, number>;
  pontos: Record<string, number>;
  total: number;
  usados: number[];
}
type Random = { Shuffle: <T>(a: T[]) => T[]; Number: () => number };
type C = { G: NaMedidaState; ctx: Ctx; playerID: string; random: Random };

export const T_RESULTADO = 30;
/** Maior diferença de tamanho entre os dois itens: os dois precisam caber na tela. */
export const PROPORCAO = 12;
/** Largura da régua: o maior valor é 225 vezes o menor. */
const SPAN = 225;

/** Quantas vezes o palpite errou (1 = exato): vale igual para formiga e baleia. */
export const erro = (palpite: number, real: number) => Math.max(palpite / real, real / palpite);
export const nota = (palpite: number, real: number) => { const e = erro(palpite, real); return e <= 1.1 ? 3 : e <= 1.25 ? 2 : e <= 1.6 ? 1 : 0; };
/** Cooperativo: pontos que a mesa precisa juntar (1,5 por rodada). */
export const objetivo = (rodadas: number) => Math.ceil(rodadas * 1.5);
/** Mediana em escala de proporção: com número par, a média geométrica dos dois do meio. */
export function meio(v: number[]) {
  const s = [...v].sort((a, b) => a - b);
  return Math.sqrt(s[Math.floor((s.length - 1) / 2)] * s[Math.ceil((s.length - 1) / 2)]);
}

const relogio = (G: NaMedidaState) => (G.segundos ? em(G.segundos) : null);

function novaRodada(G: NaMedidaState, random: Random) {
  const todos = ITENS.map((_, i) => i);
  let livres = todos.filter((i) => !G.usados.includes(i));
  if (!livres.length) { G.usados = []; livres = todos; }
  const perto = (a: number, b: number) => a !== b && erro(ITENS[a].cm, ITENS[b].cm) <= PROPORCAO;
  G.alvo = random.Shuffle(livres.filter((a) => todos.some((b) => perto(a, b))))[0] ?? random.Shuffle(todos)[0];
  G.ref = random.Shuffle(todos.filter((b) => perto(G.alvo, b)))[0];
  G.usados.push(G.alvo);
  G.min = ITENS[G.alvo].cm / SPAN ** (0.15 + 0.7 * random.Number());
  G.max = G.min * SPAN;
  G.rodada += 1;
  G.fase = 'palpite';
  G.palpites = {};
  G.prontos = [];
  G.resposta = null;
  G.ganho = {};
  G.fim = relogio(G);
}

function resolver(G: NaMedidaState, ctx: Ctx) {
  const real = ITENS[G.alvo].cm;
  const dados = Object.entries(G.palpites);
  if (G.modo === 'juntos') {
    G.resposta = dados.length ? meio(dados.map(([, v]) => v)) : null;
    G.total += G.resposta === null ? 0 : nota(G.resposta, real);
  } else {
    // Quem chegou mais perto leva 1; na mosca (até 10%) leva mais 1.
    const melhor = Math.min(...dados.map(([, v]) => erro(v, real)));
    for (const p of ctx.playOrder) {
      const v = G.palpites[p];
      const ganho = v === undefined ? 0 : Number(erro(v, real) <= melhor + 1e-9) + Number(nota(v, real) === 3);
      G.ganho[p] = ganho;
      G.pontos[p] += ganho;
    }
  }
  G.fase = 'resultado';
  G.fim = em(T_RESULTADO);
}

const valido = (G: NaMedidaState, v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= G.min * 0.999 && v <= G.max * 1.001;
function seguir(G: NaMedidaState, random: Random) {
  if (G.rodada >= G.rodadas) { G.fase = 'fim'; G.fim = null; } else novaRodada(G, random);
}


export const NaMedidaGame: Game<NaMedidaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera',
    modo: (d as { modo?: unknown } | null | undefined)?.modo === 'duelo' ? 'duelo' : 'juntos',
    rodada: 0,
    rodadas: opcao(d, 'rodadas', 8, 3, 20),
    segundos: opcao(d, 'segundos', 60, 0, 300),
    ref: 0, alvo: 0, min: 1, max: SPAN,
    palpites: {}, prontos: [], resposta: null, ganho: {},
    pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
    total: 0, usados: [], fim: null,
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => {
    const escondido = G.modo === 'duelo' && G.fase === 'palpite';
    return {
      ...G,
      agora: hora(G),
      usados: [],
      palpites: escondido ? Object.fromEntries(Object.entries(G.palpites).filter(([p]) => p === playerID)) : G.palpites,
    };
  },
  moves: {
    comecar: livre(({ G, random }: C) => { if (G.fase !== 'espera') return INVALID_MOVE; novaRodada(G, random); }),
    /** Mostra onde a pessoa está na régua; mexer de novo desmarca o "pronto". */
    opinar: livre(({ G, playerID }: C, v: unknown) => {
      if (G.fase !== 'palpite' || !valido(G, v)) return INVALID_MOVE;
      G.palpites[playerID] = v;
      G.prontos = G.prontos.filter((p) => p !== playerID);
    }, true),
    fechar: livre(({ G, ctx, playerID }: C, v: unknown) => {
      if (G.fase !== 'palpite' || !valido(G, v)) return INVALID_MOVE;
      G.palpites[playerID] = v;
      if (!G.prontos.includes(playerID)) G.prontos.push(playerID);
      if (ctx.playOrder.every((p) => G.prontos.includes(p))) resolver(G, ctx);
    }, true),
    proxima: livre(({ G, random }: C) => { if (G.fase !== 'resultado') return INVALID_MOVE; seguir(G, random); }),
    tempo: livre(({ G, ctx, random }: C) => {
      if (!acabou(G)) return INVALID_MOVE;
      if (G.fase === 'palpite') resolver(G, ctx);
      else if (G.fase === 'resultado') seguir(G, random);
      else return INVALID_MOVE;
    }),
  },
  endIf: ({ G, ctx }) => {
    if (G.fase !== 'fim') return undefined;
    if (G.modo === 'juntos') return { vencedores: G.total >= objetivo(G.rodadas) ? ctx.playOrder : [] };
    return { vencedores: lideres(G.pontos) };
  },
};
