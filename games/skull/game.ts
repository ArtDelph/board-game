import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Skull (Hervé Marly): 3 rosas + 1 caveira por jogador. 'r' rosa, 'c' caveira, 'x' oculto (playerView).
export type Disco = 'r' | 'c' | 'x';
export type Etapa = 'colocar' | 'apostar' | 'revelar' | 'perda' | 'fim';
export interface SkullState {
  /** Todos os discos que o jogador ainda possui (maos + pilha). */
  discos: Record<string, Disco[]>;
  mao: Record<string, Disco[]>;
  /** Pilha na mesa; o topo e o ultimo item. */
  pilha: Record<string, Disco[]>;
  /** Quantos discos do topo ja foram revelados. */
  reveladas: Record<string, number>;
  pontos: Record<string, number>;
  etapa: Etapa;
  aposta: number;
  apostador: string | null;
  passou: Record<string, boolean>;
  /** Dono da caveira revelada (null se nao houve). */
  caveiraDe: string | null;
  /** Resultado do desafio: true = cumpriu a aposta. */
  sucesso: boolean | null;
  /** Quem comecou a rodada. */
  inicio: string;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: (a?: { next: string }) => void };
type Ctxt = { G: SkullState; ctx: Ctx; playerID: string; random: Random; events: Events };

const vivos = (G: SkullState, ctx: Ctx) => ctx.playOrder.filter((p) => G.discos[p].length > 0);
/** Proximo jogador na ordem a partir de `de` que satisfaz `ok`. */
function proximo(G: SkullState, ctx: Ctx, de: string, ok: (p: string) => boolean = () => true): string {
  const o = ctx.playOrder;
  for (let i = 1; i <= o.length; i++) {
    const p = o[(o.indexOf(de) + i) % o.length];
    if (G.discos[p].length > 0 && ok(p)) return p;
  }
  return de;
}
const totalPilhas = (G: SkullState, ctx: Ctx) => ctx.playOrder.reduce((s, p) => s + G.pilha[p].length, 0);
const todosColocaram = (G: SkullState, ctx: Ctx) => vivos(G, ctx).every((p) => G.pilha[p].length > 0);

function rosasReveladas(G: SkullState, ctx: Ctx) {
  let n = 0;
  for (const p of ctx.playOrder) n += G.pilha[p].slice(G.pilha[p].length - G.reveladas[p]).filter((d) => d === 'r').length;
  return n;
}

/** Revela o topo da pilha de `alvo` e decide o desfecho se houver. */
function revelarTopo(G: SkullState, ctx: Ctx, random: Random, alvo: string) {
  G.reveladas[alvo] += 1;
  const d = G.pilha[alvo][G.pilha[alvo].length - G.reveladas[alvo]];
  const desafiante = G.apostador!;
  if (d === 'c') {
    G.caveiraDe = alvo;
    G.sucesso = false;
    if (alvo === desafiante) { G.etapa = 'perda'; return; } // escolhe qual disco perder
    perder(G, desafiante, random.Shuffle(G.discos[desafiante])[0]);
    G.etapa = 'fim';
    return;
  }
  if (rosasReveladas(G, ctx) >= G.aposta) {
    G.sucesso = true;
    G.pontos[desafiante] += 1;
    G.etapa = 'fim';
  }
}

function perder(G: SkullState, p: string, d: Disco) {
  const i = G.discos[p].indexOf(d);
  if (i >= 0) G.discos[p].splice(i, 1);
}

function iniciarRevelar(G: SkullState, ctx: Ctx, random: Random) {
  G.etapa = 'revelar';
  const eu = G.apostador!;
  // Primeiro revela os proprios discos, de cima para baixo.
  while (G.etapa === 'revelar' && G.reveladas[eu] < G.pilha[eu].length) revelarTopo(G, ctx, random, eu);
}

const colocar = ({ G, ctx, playerID, events }: Ctxt, tipo: Disco) => {
  if (G.etapa !== 'colocar' || (tipo !== 'r' && tipo !== 'c')) return INVALID_MOVE;
  const i = G.mao[playerID].indexOf(tipo);
  if (i < 0) return INVALID_MOVE;
  G.mao[playerID].splice(i, 1);
  G.pilha[playerID].push(tipo);
  events.endTurn({ next: proximo(G, ctx, playerID) });
};

const apostar = ({ G, ctx, playerID, random, events }: Ctxt, n: number) => {
  if ((G.etapa !== 'colocar' && G.etapa !== 'apostar') || !todosColocaram(G, ctx)) return INVALID_MOVE;
  const max = totalPilhas(G, ctx);
  if (!Number.isInteger(n) || n < 1 || n > max || n <= G.aposta) return INVALID_MOVE;
  G.aposta = n;
  G.apostador = playerID;
  G.etapa = 'apostar';
  if (n === max) { iniciarRevelar(G, ctx, random); return; }
  events.endTurn({ next: proximo(G, ctx, playerID, (p) => !G.passou[p]) });
};

const passar = ({ G, ctx, playerID, random, events }: Ctxt) => {
  if (G.etapa !== 'apostar' || playerID === G.apostador) return INVALID_MOVE;
  G.passou[playerID] = true;
  if (vivos(G, ctx).filter((p) => !G.passou[p]).length === 1) {
    events.endTurn({ next: G.apostador! }); // o desafiante volta a ser o jogador da vez
    iniciarRevelar(G, ctx, random);
    return;
  }
  events.endTurn({ next: proximo(G, ctx, playerID, (p) => !G.passou[p]) });
};

const revelar = ({ G, ctx, playerID, random }: Ctxt, alvo: string) => {
  if (G.etapa !== 'revelar' || playerID !== G.apostador) return INVALID_MOVE;
  if (alvo === playerID || !G.pilha[alvo] || G.reveladas[alvo] >= G.pilha[alvo].length) return INVALID_MOVE;
  revelarTopo(G, ctx, random, alvo);
};

const descartar = ({ G, playerID }: Ctxt, tipo: Disco) => {
  if (G.etapa !== 'perda' || playerID !== G.apostador || !G.discos[playerID].includes(tipo)) return INVALID_MOVE;
  perder(G, playerID, tipo);
  G.etapa = 'fim';
};

function novaRodada(G: SkullState, ctx: Ctx, inicio: string) {
  for (const p of ctx.playOrder) {
    G.mao[p] = [...G.discos[p]];
    G.pilha[p] = [];
    G.reveladas[p] = 0;
    G.passou[p] = false;
  }
  G.etapa = 'colocar';
  G.aposta = 0;
  G.apostador = null;
  G.caveiraDe = null;
  G.sucesso = null;
  G.inicio = inicio;
}

const continuar = ({ G, ctx, playerID, events }: Ctxt) => {
  if (G.etapa !== 'fim' || playerID !== G.apostador) return INVALID_MOVE;
  const desafiante = G.apostador!;
  let inicio = desafiante;
  if (G.discos[desafiante].length === 0) {
    // Eliminado: o dono da caveira comeca (ou o proximo vivo).
    inicio = G.caveiraDe && G.caveiraDe !== desafiante && G.discos[G.caveiraDe].length ? G.caveiraDe : proximo(G, ctx, desafiante);
  }
  novaRodada(G, ctx, inicio);
  events.endTurn({ next: inicio });
};

export const SkullGame: Game<SkullState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx }) => {
    const G: SkullState = {
      discos: {}, mao: {}, pilha: {}, reveladas: {}, pontos: {}, etapa: 'colocar', aposta: 0,
      apostador: null, passou: {}, caveiraDe: null, sucesso: null, inicio: ctx.playOrder[0],
    };
    for (const p of ctx.playOrder) { G.discos[p] = ['r', 'r', 'r', 'c']; G.pontos[p] = 0; }
    novaRodada(G, ctx, ctx.playOrder[0]);
    return G;
  },

  // redact: o tipo do disco nao vai no historico que os outros recebem.
  moves: { colocar: { move: colocar as any, redact: true }, apostar: apostar as any, passar: passar as any, revelar: revelar as any, descartar: { move: descartar as any, redact: true }, continuar: continuar as any },

  endIf: ({ G, ctx }) => {
    const vencedor = ctx.playOrder.find((p) => G.pontos[p] >= 2) ?? (vivos(G, ctx).length === 1 && G.etapa === 'fim' ? vivos(G, ctx)[0] : undefined);
    if (vencedor === undefined) return;
    return { winner: vencedor, vencedores: [vencedor], pontos: G.pontos };
  },

  // Informacao oculta: discos alheios (mao, pilha nao revelada, composicao) viram 'x'.
  playerView: ({ G, playerID }) => {
    const ocultar = (a: Disco[]): Disco[] => a.map(() => 'x');
    const discos: Record<string, Disco[]> = {};
    const mao: Record<string, Disco[]> = {};
    const pilha: Record<string, Disco[]> = {};
    for (const p of Object.keys(G.discos)) {
      const meu = p === playerID;
      discos[p] = meu ? G.discos[p] : ocultar(G.discos[p]);
      mao[p] = meu ? G.mao[p] : ocultar(G.mao[p]);
      const n = G.pilha[p].length;
      pilha[p] = G.pilha[p].map((d, i) => (meu || i >= n - G.reveladas[p] ? d : 'x'));
    }
    return { ...G, discos, mao, pilha };
  },
};
