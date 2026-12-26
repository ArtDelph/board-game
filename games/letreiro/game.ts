import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { lideres } from '../festa';
import { meta } from './meta';
import { analisar, CORINGA, LADO, MAX_SECAS, NA_MAO, sacoCheio, VALOR, type Nova, type Tabuleiro } from './regras';

/** Só o servidor tem: ele injeta ao iniciar (server/index.ts). */
let existe: ((palavra: string) => boolean) | null = null;
export const definirDicionario = (f: ((palavra: string) => boolean) | null) => { existe = f; };

/** Lista fechada: o dicionário base aceita abreviações de 2 letras. */
const DUAS = new Set('ai ao as ce da de do eh ei em es eu fa fe ha ih ir ja la li lo ma me mi na no nu oh oi os ou pa pe po re se si so ta te ti tu um uh vi vo'.split(' '));
export const vale = (w: string) => !!existe && (w.length === 2 ? DUAS.has(w) : /[aeiou]/.test(w) && existe(w));

export interface LetreiroState {
  fase: 'jogo' | 'fim';
  tab: Tabuleiro;
  /** SEGREDO: cada um só recebe a própria mão. */
  maos: Record<string, string[]>;
  /** SEGREDO. */
  saco: string[];
  restam: number;
  naMao: Record<string, number>;
  pontos: Record<string, number>;
  /** Vezes seguidas sem palavra nova. */
  secas: number;
  /** Conta as vezes jogadas. */
  n: number;
  ultima: { p: string; tipo: 'jogou' | 'trocou' | 'passou'; palavras: { w: string; pts: number }[]; total: number; casas: number[] } | null;
  recusa: { p: string; motivo: string; n: number } | null;
}
export interface Colocada { i: number; casa: number; letra?: string }
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: LetreiroState; ctx: Ctx; playerID: string; random: Random; events: { endTurn: () => void } };

const soma = (mao: string[]) => mao.reduce((s, l) => s + VALOR[l], 0);
function contar(G: LetreiroState, p: string) {
  G.naMao[p] = G.maos[p].length;
  G.restam = G.saco.length;
}

/** Fecha a vez. `bateu` = esvaziou a mão com o saco vazio. */
function passarVez(G: LetreiroState, ctx: Ctx, events: C['events'], playerID: string, bateu = false) {
  G.n += 1;
  G.recusa = null;
  if (bateu) {
    for (const p of ctx.playOrder) if (p !== playerID) {
      const resto = soma(G.maos[p]);
      G.pontos[p] -= resto;
      G.pontos[playerID] += resto;
    }
  } else if (G.secas >= MAX_SECAS) {
    for (const p of ctx.playOrder) G.pontos[p] -= soma(G.maos[p]);
  } else { events.endTurn(); return; }
  G.fase = 'fim';
}

export const LetreiroGame: Game<LetreiroState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const saco = random.Shuffle(sacoCheio());
    const maos = Object.fromEntries(ctx.playOrder.map((p) => [p, saco.splice(0, NA_MAO)]));
    return {
      fase: 'jogo', tab: Array(LADO * LADO).fill(null), maos, saco, restam: saco.length,
      naMao: Object.fromEntries(ctx.playOrder.map((p) => [p, NA_MAO])), pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
      secas: 0, n: 0, ultima: null, recusa: null,
    };
  },
  // Sem mexer em contagens aqui: no navegador a visão roda de novo sobre o estado já filtrado.
  playerView: ({ G, playerID }) => ({
    ...G,
    saco: [],
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : []])),
    recusa: G.recusa?.p === playerID ? G.recusa : null,
  }),
  moves: {
    jogar: {
      client: false,
      move: ({ G, ctx, playerID, random, events }: C, colocadas: unknown) => {
        if (G.fase !== 'jogo' || !existe || !Array.isArray(colocadas) || !colocadas.length || colocadas.length > NA_MAO) return INVALID_MOVE;
        const mao = G.maos[playerID], usados = new Set<number>(), novas: Nova[] = [];
        for (const c of colocadas as Colocada[]) {
          if (!c || !Number.isInteger(c.i) || !Number.isInteger(c.casa) || mao[c.i] === undefined || usados.has(c.i)) return INVALID_MOVE;
          usados.add(c.i);
          const coringa = mao[c.i] === CORINGA;
          const l = coringa ? c.letra : mao[c.i];
          if (typeof l !== 'string' || l === CORINGA || !Object.hasOwn(VALOR, l)) return INVALID_MOVE;
          novas.push({ casa: c.casa, l, coringa });
        }
        const a = analisar(G.tab, novas);
        const ruim = 'erro' in a ? [] : a.palavras.filter((p) => !vale(p.w)).map((p) => p.w.toUpperCase());
        const motivo = 'erro' in a ? a.erro : ruim.length ? `Não está no dicionário: ${ruim.join(', ')}.` : null;
        // Recusa não custa a vez.
        if (motivo || 'erro' in a) { G.recusa = { p: playerID, motivo: motivo!, n: (G.recusa?.n ?? 0) + 1 }; return; }
        for (const { casa, l, coringa } of novas) G.tab[casa] = { l, coringa };
        G.maos[playerID] = mao.filter((_, i) => !usados.has(i));
        G.maos[playerID].push(...G.saco.splice(0, NA_MAO - G.maos[playerID].length));
        G.pontos[playerID] += a.total;
        G.secas = 0;
        G.ultima = { p: playerID, tipo: 'jogou', palavras: a.palavras.map(({ w, pts }) => ({ w, pts })), total: a.total, casas: novas.map((x) => x.casa) };
        contar(G, playerID);
        passarVez(G, ctx, events, playerID, !G.maos[playerID].length);
      },
    },
    trocar: {
      client: false,
      move: ({ G, ctx, playerID, random, events }: C, indices: unknown) => {
        const mao = G.maos[playerID];
        if (G.fase !== 'jogo' || !Array.isArray(indices) || !indices.length || G.saco.length < NA_MAO) return INVALID_MOVE;
        const fora = new Set<number>(indices as number[]);
        if (fora.size !== indices.length || [...fora].some((i) => !Number.isInteger(i) || mao[i] === undefined)) return INVALID_MOVE;
        const devolvidas = mao.filter((_, i) => fora.has(i));
        G.maos[playerID] = [...mao.filter((_, i) => !fora.has(i)), ...G.saco.splice(0, fora.size)];
        G.saco = random.Shuffle([...G.saco, ...devolvidas]);
        G.secas += 1;
        G.ultima = { p: playerID, tipo: 'trocou', palavras: [], total: 0, casas: [] };
        contar(G, playerID);
        passarVez(G, ctx, events, playerID);
      },
    },
    passar: {
      client: false,
      move: ({ G, ctx, playerID, events }: C) => {
        if (G.fase !== 'jogo') return INVALID_MOVE;
        G.secas += 1;
        G.ultima = { p: playerID, tipo: 'passou', palavras: [], total: 0, casas: [] };
        passarVez(G, ctx, events, playerID);
      },
    },
  },
  endIf: ({ G }) => (G.fase === 'fim' ? { vencedores: lideres(G.pontos) } : undefined),
};
