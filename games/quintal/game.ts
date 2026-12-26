import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { lideres, opcao } from '../festa';
import { BARALHO, bonusCor, DUPLAS, pontos, type Dupla } from './cartas';
import { meta } from './meta';

export const MAO_INICIAL = 3, MINIMO = 7;
export const METAS: Record<number, number> = { 2: 40, 3: 35, 4: 30 };

export interface Resumo {
  rodada: number;
  /** null = monte acabou sem ninguém encerrar. */
  chamada: { p: string; tipo: 'parar' | 'ultima'; venceu: boolean } | null;
  ganho: Record<string, number>;
  maos: Record<string, number[]>;
}
export interface QuintalState {
  meta: number;
  total: Record<string, number>;
  rodada: number;
  /** No navegador, o monte e as mãos alheias viram -1 (só o tamanho). */
  monte: number[];
  descartes: number[][];
  maos: Record<string, number[]>;
  mesas: Record<string, number[]>;
  compra: number[];
  fase: 'comprar' | 'escolher' | 'jogar';
  /** Turnos extras ganhos com passarinhos. */
  extra: number;
  /** "Última chance" em andamento. */
  chamada: { p: string; restam: number } | null;
  resumo: Resumo | null;
  /** Última jogada, para o aviso na tela. */
  aviso: { p: string; texto: string; n: number };
  fim?: boolean;
}
type Random = { Shuffle: <T>(a: T[]) => T[]; Die: (faces: number) => number };
type C = { G: QuintalState; ctx: Ctx; random: Random; events: { endTurn: (a?: { next: string }) => void } };

export const cartasDe = (G: QuintalState, p: string) => [...G.maos[p], ...G.mesas[p]];
const inteiro = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
const avisar = (G: QuintalState, p: string, texto: string) => { G.aviso = { p, texto, n: G.aviso.n + 1 }; };

function distribuir(G: QuintalState, ids: string[], random: Random) {
  const monte = random.Shuffle(BARALHO.map((_, i) => i));
  for (const p of ids) { G.maos[p] = monte.splice(0, MAO_INICIAL); G.mesas[p] = []; }
  G.descartes = [[monte.pop()!], [monte.pop()!]];
  Object.assign(G, { monte, compra: [], fase: 'comprar', extra: 0, chamada: null });
}

function fecharRodada({ G, ctx, random, events }: C, chamada: Resumo['chamada']) {
  const ganho: Record<string, number> = {};
  for (const p of ctx.playOrder) {
    const ids = cartasDe(G, p);
    if (!chamada) ganho[p] = 0;
    else if (chamada.tipo === 'parar') ganho[p] = pontos(ids);
    else if (p === chamada.p) ganho[p] = (chamada.venceu ? pontos(ids) : 0) + bonusCor(ids);
    else ganho[p] = chamada.venceu ? bonusCor(ids) : pontos(ids);
    G.total[p] += ganho[p];
  }
  G.resumo = { rodada: G.rodada, chamada, ganho, maos: Object.fromEntries(ctx.playOrder.map((p) => [p, cartasDe(G, p)])) };
  if (Object.values(G.total).some((v) => v >= G.meta)) { G.fim = true; return; }
  const next = ctx.playOrder[G.rodada % ctx.numPlayers];
  G.rodada += 1;
  distribuir(G, ctx.playOrder, random);
  events.endTurn({ next });
}

/** Fim do turno de quem está na vez. */
function encerrar(c: C) {
  const { G, ctx, events } = c;
  G.fase = 'comprar';
  // Sem chamada, o monte vazio acaba a rodada sem pontos.
  if (!G.chamada && !G.monte.length) return fecharRodada(c, null);
  if (G.extra) { G.extra -= 1; return; }
  if (G.chamada && ctx.currentPlayer !== G.chamada.p) {
    G.chamada.restam -= 1;
    if (!G.chamada.restam) {
      const p = G.chamada.p, meu = pontos(cartasDe(G, p));
      return fecharRodada(c, { p, tipo: 'ultima', venceu: ctx.playOrder.every((q) => pontos(cartasDe(G, q)) <= meu) });
    }
  }
  events.endTurn();
}

const podeChamar = (G: QuintalState, p: string) => !G.fim && G.fase === 'jogar' && !G.chamada && pontos(cartasDe(G, p)) >= MINIMO;
const jogada = (move: (c: C, ...a: any[]) => typeof INVALID_MOVE | void) => ({ client: false as const, move: (c: any, ...a: any[]) => (c.G.fim ? INVALID_MOVE : move(c, ...a)) });

export const QuintalGame: Game<QuintalState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, d?: unknown) => {
    const G = {
      meta: Number((d as { meta?: unknown } | undefined)?.meta) ? opcao(d, 'meta', METAS[ctx.numPlayers], 10, 80) : METAS[ctx.numPlayers], total: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
      rodada: 1, maos: {}, mesas: {}, resumo: null, aviso: { p: '0', texto: '', n: 0 },
    } as unknown as QuintalState;
    distribuir(G, ctx.playOrder, random as unknown as Random);
    return G;
  },
  moves: {
    comprarMonte: jogada(({ G, ctx }) => {
      if (G.fase !== 'comprar' || !G.monte.length) return INVALID_MOVE;
      G.compra = G.monte.splice(-2);
      G.fase = 'escolher';
      avisar(G, ctx.currentPlayer, 'comprou do monte');
    }),
    /** Fica com compra[i]; a outra vai para o descarte `pilha` (um descarte vazio tem prioridade). */
    ficar: jogada(({ G, ctx }, i: unknown, pilha: unknown) => {
      if (G.fase !== 'escolher' || !inteiro(i, G.compra.length)) return INVALID_MOVE;
      if (G.compra.length > 1) {
        if (!inteiro(pilha, 2) || (G.descartes[pilha].length && !G.descartes[1 - pilha].length)) return INVALID_MOVE;
        G.descartes[pilha].push(G.compra[1 - i]);
      }
      G.maos[ctx.currentPlayer].push(G.compra[i]);
      G.compra = [];
      G.fase = 'jogar';
    }),
    pegarDescarte: jogada(({ G, ctx }, pilha: unknown) => {
      if (G.fase !== 'comprar' || !inteiro(pilha, 2) || !G.descartes[pilha].length) return INVALID_MOVE;
      G.maos[ctx.currentPlayer].push(G.descartes[pilha].pop()!);
      G.fase = 'jogar';
      avisar(G, ctx.currentPlayer, 'pegou de um descarte');
    }),
    /** Baixa as cartas `a` e `b` (mesmo tipo). `alvo`: pilha (minhoca) ou jogador (gato). */
    baixar: jogada(({ G, ctx, random }, a: unknown, b: unknown, alvo: unknown) => {
      const p = ctx.currentPlayer, mao = G.maos[p];
      if (G.fase !== 'jogar' || a === b || !mao.includes(a as number) || !mao.includes(b as number)) return INVALID_MOVE;
      const tipo = BARALHO[a as number].tipo as Dupla;
      if (!DUPLAS.includes(tipo) || BARALHO[b as number].tipo !== tipo) return INVALID_MOVE;
      // Valida o alvo antes de mexer no estado; sem alvo possível, a dupla desce sem efeito.
      const pilhas = tipo === 'minhoca' && G.descartes.some((d) => d.length);
      if (pilhas && (!inteiro(alvo, 2) || !G.descartes[alvo].length)) return INVALID_MOVE;
      const vitimas = tipo === 'gato' ? ctx.playOrder.filter((q) => q !== p && G.maos[q].length) : [];
      if (vitimas.length && !vitimas.includes(alvo as string)) return INVALID_MOVE;
      G.maos[p] = mao.filter((x) => x !== a && x !== b);
      G.mesas[p].push(a as number, b as number);
      if (pilhas) G.maos[p].push(G.descartes[alvo as number].pop()!);
      if (vitimas.length) {
        const de = G.maos[alvo as string];
        G.maos[p].push(...de.splice(random.Die(de.length) - 1, 1));
      }
      if (tipo === 'regador' && G.monte.length) G.maos[p].push(G.monte.pop()!);
      if (tipo === 'passaro') G.extra += 1;
      avisar(G, p, `baixou uma dupla de ${tipo === 'passaro' ? 'passarinhos' : `${tipo}s`.replace('regadors', 'regadores')}`);
    }),
    /** Termina o turno. Em "comprar", só quando não há de onde comprar. */
    passar: jogada((c) => {
      const { G } = c;
      if (G.fase === 'escolher' || (G.fase === 'comprar' && (G.monte.length || G.descartes.some((d) => d.length)))) return INVALID_MOVE;
      encerrar(c);
    }),
    parar: jogada((c) => {
      const p = c.ctx.currentPlayer;
      if (!podeChamar(c.G, p)) return INVALID_MOVE;
      avisar(c.G, p, 'disse Parar');
      fecharRodada(c, { p, tipo: 'parar', venceu: true });
    }),
    ultimaChance: jogada((c) => {
      const p = c.ctx.currentPlayer;
      if (!podeChamar(c.G, p)) return INVALID_MOVE;
      c.G.chamada = { p, restam: c.ctx.numPlayers - 1 };
      c.G.extra = 0;
      c.G.fase = 'comprar';
      avisar(c.G, p, 'chamou Última chance');
      c.events.endTurn();
    }),
  },
  playerView: ({ G, ctx, playerID }) => ({
    ...G,
    monte: G.monte.map(() => -1),
    compra: playerID === ctx.currentPlayer ? G.compra : G.compra.map(() => -1),
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : m.map(() => -1)])),
  }),
  endIf: ({ G }) => (G.fim ? { vencedores: lideres(G.total) } : undefined),
};
