import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { meta } from './meta';
import { baralho, contratado, podeContratarEMostrar, podeMostrar, porJogador, vence, virarMao, type Carta } from './regras';

export type Etapa = 'virar' | 'jogar' | 'mostrar' | 'fim';
export interface VitrineState {
  mao: Record<string, Carta[]>;
  mesa: Carta[];
  /** Com 2 jogadores: as 22 cartas guardadas para a 2a rodada. */
  reserva: Carta[];
  /** Quem montou a vitrine atual. */
  dono: string | null;
  etapa: Etapa;
  /** Quem ja escolheu a orientacao da mao nesta rodada. */
  pronto: Record<string, boolean>;
  capturas: Record<string, number>;
  /** Fichas recebidas quando alguem contrata da sua vitrine (3 a 5 jogadores). */
  fichas: Record<string, number>;
  /** Contratacoes restantes (so com 2 jogadores). */
  passes: Record<string, number>;
  /** Carta de "contratar e mostrar" (uma por rodada, 3 a 5 jogadores). */
  dupla: Record<string, boolean>;
  pontos: Record<string, number>;
  ultimaRodada: Record<string, number> | null;
  rodada: number;
  vez: string;
  vencedores: string[] | null;
  log: { n: number; t: string }[];
  seq: number;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: (a?: { next: string }) => void; setActivePlayers: (a: unknown) => void };
type Ctxt = { G: VitrineState; ctx: Ctx; playerID: string; random: Random; events: Events };

const anotar = (G: VitrineState, t: string) => { G.log.push({ n: ++G.seq, t }); if (G.log.length > 30) G.log.shift(); };
const proximo = (ctx: Ctx, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.numPlayers];
export const rodadas = (n: number) => n;

function novaRodada(G: VitrineState, ctx: Ctx, random: Random) {
  const n = ctx.numPlayers;
  const monte = G.reserva.length ? G.reserva : random.Shuffle(baralho(n)).map((c) => (random.Shuffle([0, 1])[0] ? ([c[1], c[0]] as Carta) : c));
  for (const p of ctx.playOrder) {
    G.mao[p] = monte.splice(0, porJogador[n]);
    G.capturas[p] = 0;
    G.fichas[p] = 0;
    G.passes[p] = n === 2 ? 3 : 0;
    G.dupla[p] = n > 2;
    G.pronto[p] = false;
  }
  G.reserva = monte;
  G.mesa = [];
  G.dono = null;
  G.rodada += 1;
  G.etapa = 'virar';
  G.vez = ctx.playOrder[(G.rodada - 1) % n];
  anotar(G, `Rodada ${G.rodada}: escolham o lado da mão.`);
}

/** semDesconto = quem montou a vitrine que ninguem superou. */
function fecharRodada(G: VitrineState, ctx: Ctx, semDesconto: string | null) {
  const r: Record<string, number> = {};
  for (const p of ctx.playOrder) {
    r[p] = G.capturas[p] + G.fichas[p] + G.passes[p] - (p === semDesconto ? 0 : G.mao[p].length);
    G.pontos[p] += r[p];
  }
  G.ultimaRodada = r;
  G.etapa = 'fim';
  anotar(G, `Fim da rodada ${G.rodada}.`);
  if (G.rodada >= rodadas(ctx.numPlayers)) {
    const max = Math.max(...ctx.playOrder.map((p) => G.pontos[p]));
    G.vencedores = ctx.playOrder.filter((p) => G.pontos[p] === max);
  }
}

function passar(G: VitrineState, ctx: Ctx, events: Events) {
  const p = proximo(ctx, G.vez);
  // A vez voltou a quem montou a vitrine: ninguem superou.
  if (p === G.dono) { fecharRodada(G, ctx, G.dono); return; }
  G.vez = p;
  G.etapa = 'jogar';
  events.endTurn({ next: p });
}

const virar = ({ G, ctx, playerID: eu, events }: Ctxt, inverterMao: boolean) => {
  if (G.etapa !== 'virar' || G.pronto[eu] !== false) return INVALID_MOVE;
  if (inverterMao) G.mao[eu] = virarMao(G.mao[eu]);
  G.pronto[eu] = true;
  if (ctx.playOrder.every((p) => G.pronto[p])) {
    G.etapa = 'jogar';
    events.endTurn({ next: G.vez });
  }
};

/** Mostra o trecho [ini, fim] da mao. */
const mostrar = ({ G, ctx, playerID: eu, events }: Ctxt, ini: number, fim: number) => {
  if ((G.etapa !== 'jogar' && G.etapa !== 'mostrar') || eu !== G.vez) return INVALID_MOVE;
  if (!Number.isInteger(ini) || !Number.isInteger(fim) || ini < 0 || fim < ini || fim >= G.mao[eu].length) return INVALID_MOVE;
  const novas = G.mao[eu].slice(ini, fim + 1);
  if (!vence(novas, G.mesa)) return INVALID_MOVE;
  G.capturas[eu] += G.mesa.length;
  G.mao[eu].splice(ini, fim - ini + 1);
  G.mesa = novas;
  G.dono = eu;
  anotar(G, `{${eu}} mostrou ${novas.map((c) => c[0]).join(' · ')}.`);
  if (!G.mao[eu].length) { fecharRodada(G, ctx, null); return; }
  // 2 jogadores: se o outro nao pode superar nem contratar, a rodada acaba.
  if (ctx.numPlayers === 2) {
    const o = proximo(ctx, eu);
    if (!G.passes[o] && !podeMostrar(G.mao[o], G.mesa)) { fecharRodada(G, ctx, eu); return; }
  }
  passar(G, ctx, events);
};

const contratar = ({ G, ctx, playerID: eu, events }: Ctxt, lado: 'esq' | 'dir', virada: boolean, pos: number, emDobro = false) => {
  if (G.etapa !== 'jogar' || eu !== G.vez || !G.mesa.length || G.dono === eu) return INVALID_MOVE;
  if ((lado !== 'esq' && lado !== 'dir') || !Number.isInteger(pos) || pos < 0 || pos > G.mao[eu].length) return INVALID_MOVE;
  const dois = ctx.numPlayers === 2;
  if (dois && !G.passes[eu]) return INVALID_MOVE;
  const r = contratado(G.mao[eu], G.mesa, lado, !!virada, pos);
  if (emDobro && (!G.dupla[eu] || !podeMostrar(r.mao, r.mesa))) return INVALID_MOVE;
  G.mao[eu] = r.mao;
  G.mesa = r.mesa;
  if (dois) G.passes[eu] -= 1;
  else G.fichas[G.dono!] += 1;
  anotar(G, `{${eu}} contratou uma carta.`);
  if (emDobro) { G.dupla[eu] = false; G.etapa = 'mostrar'; return; }
  if (dois) {
    // Continua na mesma vez; encerra se ficar sem saida.
    if (!G.passes[eu] && !podeMostrar(G.mao[eu], G.mesa)) fecharRodada(G, ctx, G.dono);
    return;
  }
  passar(G, ctx, events);
};

const continuar = ({ G, ctx, playerID, random, events }: Ctxt) => {
  if (G.etapa !== 'fim' || G.vencedores || playerID !== G.vez) return INVALID_MOVE;
  novaRodada(G, ctx, random);
  events.endTurn({ next: G.vez });
};

const oculta: Carta = [0, 0];

export const VitrineGame: Game<VitrineState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  setup: ({ ctx, random }) => {
    const G: VitrineState = {
      mao: {}, mesa: [], reserva: [], dono: null, etapa: 'virar', pronto: {}, capturas: {}, fichas: {}, passes: {}, dupla: {},
      pontos: {}, ultimaRodada: null, rodada: 0, vez: ctx.playOrder[0], vencedores: null, log: [], seq: 0,
    };
    for (const p of ctx.playOrder) G.pontos[p] = 0;
    novaRodada(G, ctx, random as Random);
    return G;
  },
  turn: {
    // Na escolha do lado todos agem ao mesmo tempo.
    onBegin: ({ G, events }: any) => { if (G.etapa === 'virar') events.setActivePlayers({ all: Stage.NULL }); },
  },
  moves: {
    virar: { move: virar as any, client: false },
    mostrar: { move: mostrar as any, client: false },
    contratar: { move: contratar as any, client: false },
    continuar: { move: continuar as any, client: false },
  },
  endIf: ({ G }) => (G.vencedores ? { winner: G.vencedores[0], vencedores: G.vencedores, pontos: G.pontos } : undefined),
  playerView: ({ G, playerID }) => {
    const mao: Record<string, Carta[]> = {};
    for (const p of Object.keys(G.mao)) mao[p] = p === playerID ? G.mao[p] : G.mao[p].map(() => oculta);
    return { ...G, mao, reserva: [] };
  },
};
