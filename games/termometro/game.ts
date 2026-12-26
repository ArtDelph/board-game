import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, limpo, livre, norm, opcao, type ComRelogio } from '../festa';
import { ESCALAS } from './escalas';
import { meta } from './meta';

// Uma pessoa vê um ponto secreto entre dois opostos e dá uma dica; a equipe marca onde acha que está.
export type Time = 'vermelha' | 'azul';
export type Fase = 'espera' | 'dica' | 'palpite' | 'lado' | 'fim';
export type Lado = 'menos' | 'mais';
export interface Registro {
  rodada: number; time: Time | null; guia: string; escala: [string, string]; dica: string;
  alvo: number; ponteiro: number; pontos: number; aposta: Lado | null; acertouLado: boolean;
}
export interface TermometroState extends ComRelogio {
  fase: Fase;
  /** null = cooperativo (2 ou 3 pessoas). */
  times: Record<string, Time> | null;
  rodada: number;
  segundos: number;
  rodadas: number;
  meta: number;
  /** Índices das escalas ainda não usadas; escondido de todos. */
  baralho: number[];
  escala: [string, string] | null;
  guia: string;
  trocou: boolean;
  /** Ponto secreto (0 a 100); na visão, só o guia recebe. */
  alvo: number | null;
  dica: string;
  ponteiro: number;
  pontos: Record<Time, number>;
  total: number;
  historico: Registro[];
  venceu: Time | 'mesa' | 'ninguem' | null;
}
type Random = { Shuffle: <T>(a: T[]) => T[]; Die: (n: number) => number };
type C = { G: TermometroState; ctx: Ctx; playerID: string; random: Random };

export const TIMES: Time[] = ['vermelha', 'azul'];
export const outro = (t: Time): Time => (t === 'vermelha' ? 'azul' : 'vermelha');
export const membros = (G: Pick<TermometroState, 'times'>, t: Time) => Object.keys(G.times ?? {}).filter((p) => G.times![p] === t).sort((a, b) => Number(a) - Number(b));
/** Vermelha nas rodadas ímpares, azul nas pares. */
export const timeDaVez = (G: Pick<TermometroState, 'times' | 'rodada'>): Time | null => (G.times ? TIMES[(G.rodada - 1) % 2] : null);
export const podeMarcar = (G: Pick<TermometroState, 'times' | 'rodada' | 'guia'>, p: string) => p !== G.guia && (!G.times || G.times[p] === timeDaVez(G));
/** Faixas de acerto: distância máxima e pontos. */
export const FAIXAS: [number, number][] = [[3, 5], [9, 3], [16, 1]];
export const pontuar = (alvo: number, ponteiro: number) => FAIXAS.find(([d]) => Math.abs(alvo - ponteiro) <= d)?.[1] ?? 0;
/** Cooperativo: pontos que a mesa precisa juntar. */
export const objetivoMesa = (rodadas: number) => rodadas * 2;

export function erroDica(escala: [string, string], dica: string): string | null {
  const k = chave(dica);
  if (/\d/.test(dica)) return 'A dica não pode ter números';
  if (!/[a-z]/.test(k)) return 'Escreva uma dica';
  const frase = ` ${norm(dica)} `;
  return escala.some((e) => chave(e) === k || frase.includes(` ${norm(e)} `)) ? 'A dica não pode ser um dos extremos' : null;
}
const valorOk = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100;
const relogio = (G: TermometroState) => (G.segundos ? em(G.segundos) : null);

function puxarEscala(G: TermometroState, random: Random) {
  if (!G.baralho.length) G.baralho = random.Shuffle(ESCALAS.map((_, i) => i));
  G.escala = [...ESCALAS[G.baralho.pop()!]];
}

function novaRodada(G: TermometroState, ctx: Ctx, random: Random) {
  G.rodada += 1;
  const t = timeDaVez(G);
  const fila = t ? membros(G, t) : ctx.playOrder;
  G.guia = fila[(t ? Math.floor((G.rodada - 1) / 2) : G.rodada - 1) % fila.length];
  puxarEscala(G, random);
  G.alvo = random.Die(101) - 1;
  G.fase = 'dica';
  G.dica = '';
  G.ponteiro = 50;
  G.trocou = false;
  G.fim = relogio(G);
}

/** Fecha a rodada: pontua, guarda o registro e abre a próxima (ou encerra). */
function resolver(G: TermometroState, ctx: Ctx, random: Random, aposta: Lado | null) {
  const t = timeDaVez(G);
  const alvo = G.alvo!;
  const pontos = G.dica ? pontuar(alvo, G.ponteiro) : 0;
  // A aposta da rival não vale contra um acerto na mosca.
  const acertouLado = !!t && !!aposta && pontos < FAIXAS[0][1] && (aposta === 'menos' ? alvo < G.ponteiro : alvo > G.ponteiro);
  G.historico.push({ rodada: G.rodada, time: t, guia: G.guia, escala: G.escala!, dica: G.dica, alvo, ponteiro: G.ponteiro, pontos, aposta, acertouLado });
  if (t) {
    G.pontos[t] += pontos;
    if (acertouLado) G.pontos[outro(t)] += 1;
    const { vermelha: v, azul: a } = G.pontos;
    // Só termina com as duas equipes tendo jogado o mesmo número de vezes.
    if (G.rodada % 2 || Math.max(v, a) < G.meta || v === a) return novaRodada(G, ctx, random);
    G.venceu = v > a ? 'vermelha' : 'azul';
  } else {
    G.total += pontos;
    if (G.rodada < G.rodadas) return novaRodada(G, ctx, random);
    G.venceu = G.total >= objetivoMesa(G.rodadas) ? 'mesa' : 'ninguem';
  }
  G.fase = 'fim';
  G.fim = null;
}

function travarPonteiro(G: TermometroState, ctx: Ctx, random: Random) {
  if (!G.times) return resolver(G, ctx, random, null);
  G.fase = 'lado';
  G.fim = relogio(G);
}

export const TermometroGame: Game<TermometroState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  // Alvo e baralho não nascem aqui: o estado inicial vai inteiro para o navegador de todos.
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera',
    times: ctx.numPlayers >= 4 ? Object.fromEntries(ctx.playOrder.map((p, i) => [p, i % 2 ? 'azul' : 'vermelha'])) : null,
    rodada: 0,
    segundos: opcao(d, 'segundos', 120, 0, 600),
    rodadas: opcao(d, 'rodadas', 8, 3, 24),
    meta: opcao(d, 'meta', 15, 5, 50),
    baralho: [],
    escala: null,
    guia: '',
    trocou: false,
    alvo: null,
    dica: '',
    ponteiro: 50,
    pontos: { vermelha: 0, azul: 0 },
    total: 0,
    historico: [],
    venceu: null,
    fim: null,
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => ({
    ...G,
    agora: hora(G),
    baralho: [],
    alvo: playerID != null && playerID === G.guia && G.fase !== 'fim' ? G.alvo : null,
  }),
  moves: {
    trocarTime: livre(({ G, playerID }: C) => {
      if (G.fase !== 'espera' || !G.times || membros(G, G.times[playerID]).length <= 1) return INVALID_MOVE;
      G.times[playerID] = outro(G.times[playerID]);
    }),
    comecar: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'espera' || (G.times && TIMES.some((t) => membros(G, t).length < 2))) return INVALID_MOVE;
      novaRodada(G, ctx, random);
    }),
    trocarEscala: livre(({ G, playerID, random }: C) => {
      if (G.fase !== 'dica' || playerID !== G.guia || G.trocou) return INVALID_MOVE;
      G.trocou = true;
      puxarEscala(G, random);
    }),
    dica: livre(({ G, playerID }: C, texto: unknown) => {
      const d = limpo(texto, 60);
      if (G.fase !== 'dica' || playerID !== G.guia || erroDica(G.escala!, d)) return INVALID_MOVE;
      G.dica = d;
      G.fase = 'palpite';
      G.fim = relogio(G);
    }),
    apontar: livre(({ G, playerID }: C, v: unknown) => {
      if (G.fase !== 'palpite' || !podeMarcar(G, playerID) || !valorOk(v)) return INVALID_MOVE;
      G.ponteiro = v;
    }),
    travar: livre(({ G, ctx, playerID, random }: C, v: unknown) => {
      if (G.fase !== 'palpite' || !podeMarcar(G, playerID) || !valorOk(v)) return INVALID_MOVE;
      G.ponteiro = v;
      travarPonteiro(G, ctx, random);
    }),
    apostar: livre(({ G, ctx, playerID, random }: C, lado: unknown) => {
      if (G.fase !== 'lado' || G.times![playerID] === timeDaVez(G) || (lado !== 'menos' && lado !== 'mais')) return INVALID_MOVE;
      resolver(G, ctx, random, lado);
    }),
    tempo: livre(({ G, ctx, random }: C) => {
      if (!acabou(G)) return INVALID_MOVE;
      if (G.fase === 'palpite') return travarPonteiro(G, ctx, random);
      if (G.fase !== 'dica' && G.fase !== 'lado') return INVALID_MOVE;
      resolver(G, ctx, random, null);
    }),
  },
  endIf: ({ G, ctx }) => {
    if (G.fase !== 'fim' || !G.venceu) return undefined;
    if (G.venceu === 'mesa') return { vencedores: ctx.playOrder };
    return { vencedores: G.venceu === 'ninguem' ? [] : membros(G, G.venceu) };
  },
};
