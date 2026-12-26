import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, limpo, livre, opcao, type ComRelogio } from '../festa';
import { meta } from './meta';
import { PALAVRAS } from './palavras';

// Cooperativo: uma pessoa adivinha; as outras escrevem pistas em segredo e as repetidas se anulam.
export type Fase = 'espera' | 'dica' | 'conferir' | 'palpite' | 'julgar' | 'fim';
export type Resultado = 'acerto' | 'passou' | 'erro';
export interface Pista {
  t: string;
  /** Repetida: anulada de vez. */
  rep: boolean;
  /** Fora por repetição ou riscada na conferência. */
  fora: boolean;
}
export interface Registro { rodada: number; adivinhador: string; palavra: string; pistas: (Pista & { p: string })[]; palpite: string; resultado: Resultado }
export interface PistaUnicaState extends ComRelogio {
  fase: Fase;
  rodada: number;
  segundos: number;
  cartas: number;
  restantes: number;
  acertos: number;
  /** Índices das palavras ainda não usadas; escondido de todos. */
  baralho: number[];
  adivinhador: string;
  /** Na visão, nunca vai para quem adivinha nem para espectador. */
  palavra: string | null;
  trocou: boolean;
  pistas: Record<string, Pista[]>;
  prontos: string[];
  palpite: string;
  historico: Registro[];
  venceu: boolean | null;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: PistaUnicaState; ctx: Ctx; playerID: string; random: Random };

export const escritores = (G: Pick<PistaUnicaState, 'adivinhador'>, ctx: Pick<Ctx, 'playOrder'>) => ctx.playOrder.filter((p) => p !== G.adivinhador);
export const porPessoa = (n: number) => (n === 3 ? 2 : 1);
/** Acertos para a mesa vencer: 6 a cada 10 cartas. */
export const objetivo = (cartas: number) => Math.ceil(cartas * 0.6);

/** Chave sem o plural. */
export function singular(t: string): string {
  const k = chave(t);
  if (k.length < 4) return k;
  return k.replace(/(oes|aes)$/, 'ao').replace(/ns$/, 'm').replace(/([rz])es$/, '$1').replace(/s$/, '');
}
export function erroPista(palavra: string, pista: string): string | null {
  if (!/^[\p{L}\d-]+$/u.test(pista) || !/\p{L}/u.test(pista)) return 'Uma palavra só';
  const a = singular(pista), b = singular(palavra);
  const [curta, longa] = a.length < b.length ? [a, b] : [b, a];
  return a === b || (curta.length >= 3 && longa.includes(curta)) ? 'A pista não pode ter a palavra secreta' : null;
}

const relogio = (G: PistaUnicaState) => (G.segundos ? em(G.segundos) : null);
function irPara(G: PistaUnicaState, fase: Fase) {
  G.fase = fase;
  G.fim = relogio(G);
}

function puxarPalavra(G: PistaUnicaState, random: Random) {
  if (!G.baralho.length) G.baralho = random.Shuffle(PALAVRAS.map((_, i) => i));
  G.palavra = PALAVRAS[G.baralho.pop()!];
}

function novaRodada(G: PistaUnicaState, ctx: Ctx, random: Random) {
  G.adivinhador = ctx.playOrder[G.rodada % ctx.playOrder.length];
  G.rodada += 1;
  puxarPalavra(G, random);
  G.pistas = {};
  G.prontos = [];
  G.palpite = '';
  G.trocou = false;
  irPara(G, 'dica');
}

function anularRepetidas(G: PistaUnicaState) {
  const todas = Object.values(G.pistas).flat();
  const vezes: Record<string, number> = {};
  for (const x of todas) vezes[singular(x.t)] = (vezes[singular(x.t)] ?? 0) + 1;
  for (const x of todas) x.rep = x.fora = vezes[singular(x.t)] > 1;
  irPara(G, 'conferir');
}

function resolver(G: PistaUnicaState, ctx: Ctx, random: Random, resultado: Resultado) {
  G.historico.push({
    rodada: G.rodada, adivinhador: G.adivinhador, palavra: G.palavra!, palpite: G.palpite, resultado,
    pistas: Object.entries(G.pistas).flatMap(([p, l]) => l.map((x) => ({ ...x, p }))),
  });
  G.restantes -= 1;
  if (resultado === 'acerto') G.acertos += 1;
  // O erro gasta mais uma carta; na última, tira um acerto.
  if (resultado === 'erro') {
    if (G.restantes) G.restantes -= 1;
    else G.acertos = Math.max(0, G.acertos - 1);
  }
  if (G.restantes) return novaRodada(G, ctx, random);
  G.venceu = G.acertos >= objetivo(G.cartas);
  G.fase = 'fim';
  G.palavra = null;
  G.pistas = {};
  G.fim = null;
}

export const PistaUnicaGame: Game<PistaUnicaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  // Palavra e baralho não nascem aqui: o estado inicial vai inteiro para o navegador de todos.
  setup: (_, d?: unknown) => {
    const cartas = opcao(d, 'cartas', 13, 5, 30);
    return {
      fase: 'espera', rodada: 0, segundos: opcao(d, 'segundos', 90, 0, 600), cartas, restantes: cartas, acertos: 0,
      baralho: [], adivinhador: '', palavra: null, trocou: false, pistas: {}, prontos: [], palpite: '', historico: [], venceu: null, fim: null,
    };
  },
  turn: { activePlayers: ActivePlayers.ALL },
  // Roda de novo no navegador sobre o estado já filtrado.
  playerView: ({ G, playerID }) => {
    const adivinha = playerID == null || playerID === G.adivinhador;
    const visivel = ([p, l]: [string, Pista[]]): [string, Pista[]][] => {
      if (adivinha) return G.fase === 'palpite' || G.fase === 'julgar' ? [[p, l.filter((x) => !x.fora)]] : [];
      return G.fase !== 'dica' || p === playerID ? [[p, l]] : [];
    };
    return { ...G, agora: hora(G), baralho: [], palavra: adivinha ? null : G.palavra, pistas: Object.fromEntries(Object.entries(G.pistas).flatMap(visivel)) };
  },
  moves: {
    comecar: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      novaRodada(G, ctx, random);
    }),
    trocarPalavra: livre(({ G, playerID, random }: C) => {
      if (G.fase !== 'dica' || playerID === G.adivinhador || G.trocou || G.prontos.length) return INVALID_MOVE;
      G.trocou = true;
      puxarPalavra(G, random);
    }),
    // redact: sem isso o texto chega ao adivinhador pelo log.
    pistas: livre(({ G, ctx, playerID }: C, textos: unknown) => {
      if (G.fase !== 'dica' || playerID === G.adivinhador || G.prontos.includes(playerID)) return INVALID_MOVE;
      if (!Array.isArray(textos) || textos.length !== porPessoa(ctx.numPlayers)) return INVALID_MOVE;
      const l = textos.map((t) => limpo(t, 24));
      if (l.some((t) => erroPista(G.palavra!, t))) return INVALID_MOVE;
      G.pistas[playerID] = l.map((t) => ({ t, rep: false, fora: false }));
      G.prontos.push(playerID);
      if (G.prontos.length === ctx.numPlayers - 1) anularRepetidas(G);
    }, true),
    riscar: livre(({ G, playerID }: C, p: unknown, i: unknown) => {
      const x = typeof p === 'string' && typeof i === 'number' ? G.pistas[p]?.[i] : undefined;
      if (G.fase !== 'conferir' || playerID === G.adivinhador || !x || x.rep) return INVALID_MOVE;
      x.fora = !x.fora;
    }, true),
    liberar: livre(({ G, playerID }: C) => {
      if (G.fase !== 'conferir' || playerID === G.adivinhador) return INVALID_MOVE;
      irPara(G, 'palpite');
    }),
    palpitar: livre(({ G, ctx, playerID, random }: C, texto: unknown) => {
      const t = limpo(texto, 40);
      if (G.fase !== 'palpite' || playerID !== G.adivinhador || !chave(t)) return INVALID_MOVE;
      G.palpite = t;
      if (singular(t) === singular(G.palavra!)) return resolver(G, ctx, random, 'acerto');
      irPara(G, 'julgar');
    }),
    passar: livre(({ G, ctx, playerID, random }: C) => {
      if (G.fase !== 'palpite' || playerID !== G.adivinhador) return INVALID_MOVE;
      resolver(G, ctx, random, 'passou');
    }),
    julgar: livre(({ G, ctx, playerID, random }: C, valeu: unknown) => {
      if (G.fase !== 'julgar' || playerID === G.adivinhador || typeof valeu !== 'boolean') return INVALID_MOVE;
      resolver(G, ctx, random, valeu ? 'acerto' : 'erro');
    }),
    tempo: livre(({ G, ctx, random }: C) => {
      if (!acabou(G)) return INVALID_MOVE;
      if (G.fase === 'dica') return anularRepetidas(G);
      if (G.fase === 'conferir') return irPara(G, 'palpite');
      if (G.fase === 'palpite') return resolver(G, ctx, random, 'passou');
      if (G.fase !== 'julgar') return INVALID_MOVE;
      resolver(G, ctx, random, 'erro');
    }),
  },
  endIf: ({ G, ctx }) => (G.fase === 'fim' ? { vencedores: G.venceu ? ctx.playOrder : [] } : undefined),
};
