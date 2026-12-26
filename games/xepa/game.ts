import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { CARTAS, FIADO, FREGUESES, PONTOS_FREGUES } from './cartas';
import { meta } from './meta';

export const META = 14, LIMITE = 9, MAX_RESERVA = 2, ABERTAS = 4, PAR_MINIMO = 4, FIADOS = 4;
export const ESTOQUE: Record<number, number> = { 2: 4, 3: 5, 4: 6 };

export interface Reserva { id: number; nivel: number; secreta: boolean }
export interface XepaState {
  /** 5 mercadorias + fiado. */
  banca: number[];
  fichas: Record<string, number[]>;
  compradas: Record<string, number[]>;
  reservas: Record<string, Reserva[]>;
  /** No navegador vira -1 (só o tamanho). */
  montes: number[][];
  vitrine: (number | null)[][];
  fregueses: number[];
  visitas: Record<string, number[]>;
  total: Record<string, number>;
  fase: 'agir' | 'devolver';
  /** Passes seguidos. */
  passes: number;
  /** Alguém bateu a meta: a rodada termina e o jogo acaba. */
  ultima: boolean;
  aviso: { p: string; texto: string; n: number };
  fim?: boolean;
}
type C = { G: XepaState; ctx: Ctx; events: { endTurn: () => void } };

export const soma = (a: number[]) => a.reduce((s, v) => s + v, 0);
export const descontos = (G: XepaState, p: string) => {
  const d = [0, 0, 0, 0, 0];
  for (const id of G.compradas[p]) d[CARTAS[id].bem] += 1;
  return d;
};
/** Fichas a entregar pela carta (o fiado cobre a falta), ou null se não dá. */
export function pagamento(G: XepaState, p: string, id: number): number[] | null {
  const d = descontos(G, p), tem = G.fichas[p];
  const paga = [0, 0, 0, 0, 0, 0];
  CARTAS[id].custo.forEach((c, b) => {
    const falta = Math.max(0, c - d[b]);
    paga[b] = Math.min(falta, tem[b]);
    paga[FIADO] += falta - paga[b];
  });
  return paga[FIADO] <= tem[FIADO] ? paga : null;
}
export const podeReservar = (G: XepaState, p: string) => G.reservas[p].length < MAX_RESERVA
  && (G.vitrine.some((l) => l.some((c) => c !== null)) || G.montes.some((m) => m.length));
export const podePassar = (G: XepaState, p: string) => !G.banca.slice(0, FIADO).some((v) => v > 0) && !podeReservar(G, p)
  && ![...G.vitrine.flat(), ...G.reservas[p].map((r) => r.id)].some((id) => id !== null && pagamento(G, p, id));

const inteiro = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
const avisar = (G: XepaState, p: string, texto: string) => { G.aviso = { p, texto, n: G.aviso.n + 1 }; };

function encerrar({ G, ctx, events }: C) {
  const p = ctx.currentPlayer, d = descontos(G, p);
  const i = G.fregueses.findIndex((f) => FREGUESES[f].pede.every((n, b) => d[b] >= n));
  if (i >= 0) {
    const [f] = G.fregueses.splice(i, 1);
    G.visitas[p].push(f);
    G.total[p] += PONTOS_FREGUES;
    avisar(G, p, `ganhou a freguesia de ${FREGUESES[f].nome}`);
  }
  G.fase = 'agir';
  if (G.total[p] >= META) G.ultima = true;
  if (G.passes >= ctx.numPlayers || (G.ultima && ctx.playOrderPos === ctx.numPlayers - 1)) { G.fim = true; return; }
  events.endTurn();
}

function depoisDePegar(c: C) {
  c.G.passes = 0;
  if (soma(c.G.fichas[c.ctx.currentPlayer]) > LIMITE) c.G.fase = 'devolver';
  else encerrar(c);
}

function comprar(c: C, id: number) {
  const { G, ctx } = c, p = ctx.currentPlayer;
  const paga = pagamento(G, p, id);
  if (!paga) return false;
  paga.forEach((n, b) => { G.fichas[p][b] -= n; G.banca[b] += n; });
  G.compradas[p].push(id);
  G.total[p] += CARTAS[id].pontos;
  G.passes = 0;
  avisar(G, p, 'comprou uma carta');
  return true;
}
const repor = (G: XepaState, nivel: number, i: number) => { G.vitrine[nivel][i] = G.montes[nivel].pop() ?? null; };

const jogada = (fase: XepaState['fase'], move: (c: C, ...a: unknown[]) => typeof INVALID_MOVE | void) =>
  ({ client: false as const, move: (c: any, ...a: unknown[]) => (c.G.fim || c.G.fase !== fase ? INVALID_MOVE : move(c, ...a)) });

/** Mais pontos vence; no empate, quem comprou menos cartas. */
export function vencedores(G: XepaState) {
  const ids = Object.keys(G.total);
  const max = Math.max(...ids.map((p) => G.total[p]));
  const lideres = ids.filter((p) => G.total[p] === max);
  const min = Math.min(...lideres.map((p) => G.compradas[p].length));
  return lideres.filter((p) => G.compradas[p].length === min);
}

export const XepaGame: Game<XepaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const montes = [0, 1, 2].map((n) => random.Shuffle(CARTAS.flatMap((c, i) => (c.nivel === n ? [i] : []))));
    const vitrine = montes.map((m) => m.splice(-ABERTAS) as (number | null)[]);
    const cada = <T,>(f: () => T) => Object.fromEntries(ctx.playOrder.map((p) => [p, f()]));
    const e = ESTOQUE[ctx.numPlayers];
    return {
      banca: [e, e, e, e, e, FIADOS],
      fichas: cada(() => [0, 0, 0, 0, 0, 0]),
      compradas: cada((): number[] => []),
      reservas: cada((): Reserva[] => []),
      montes, vitrine,
      fregueses: random.Shuffle(FREGUESES.map((_, i) => i)).slice(0, ctx.numPlayers + 1),
      visitas: cada((): number[] => []),
      total: cada(() => 0),
      fase: 'agir', passes: 0, ultima: false, aviso: { p: '0', texto: '', n: 0 },
    };
  },
  moves: {
    /** De 1 a 3 mercadorias diferentes. */
    pegar: jogada('agir', (c, bens) => {
      const { G, ctx } = c;
      if (!Array.isArray(bens) || bens.length < 1 || bens.length > 3 || new Set(bens).size !== bens.length
        || !bens.every((b) => inteiro(b, FIADO) && G.banca[b] > 0)) return INVALID_MOVE;
      for (const b of bens as number[]) { G.banca[b] -= 1; G.fichas[ctx.currentPlayer][b] += 1; }
      avisar(G, ctx.currentPlayer, `pegou ${bens.length} ${bens.length === 1 ? 'ficha' : 'fichas'}`);
      depoisDePegar(c);
    }),
    par: jogada('agir', (c, b) => {
      const { G, ctx } = c;
      if (!inteiro(b, FIADO) || G.banca[b] < PAR_MINIMO) return INVALID_MOVE;
      G.banca[b] -= 2;
      G.fichas[ctx.currentPlayer][b] += 2;
      avisar(G, ctx.currentPlayer, 'pegou um par');
      depoisDePegar(c);
    }),
    /** `i` = -1 reserva às cegas do monte. */
    reservar: jogada('agir', (c, nivel, i) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (!inteiro(nivel, 3) || G.reservas[p].length >= MAX_RESERVA) return INVALID_MOVE;
      const cega = i === -1;
      if (cega ? !G.montes[nivel].length : !inteiro(i, ABERTAS) || G.vitrine[nivel][i] === null) return INVALID_MOVE;
      const id = cega ? G.montes[nivel].pop()! : G.vitrine[nivel][i as number]!;
      if (!cega) repor(G, nivel, i as number);
      G.reservas[p].push({ id, nivel, secreta: cega });
      avisar(G, p, 'reservou uma carta');
      if (G.banca[FIADO]) { G.banca[FIADO] -= 1; G.fichas[p][FIADO] += 1; }
      depoisDePegar(c);
    }),
    comprar: jogada('agir', (c, nivel, i) => {
      const { G } = c;
      if (!inteiro(nivel, 3) || !inteiro(i, ABERTAS)) return INVALID_MOVE;
      const id = G.vitrine[nivel][i];
      if (id === null || !comprar(c, id)) return INVALID_MOVE;
      repor(G, nivel, i);
      encerrar(c);
    }),
    comprarReserva: jogada('agir', (c, k) => {
      const p = c.ctx.currentPlayer, lista = c.G.reservas[p];
      if (!inteiro(k, lista.length) || !comprar(c, lista[k].id)) return INVALID_MOVE;
      lista.splice(k, 1);
      encerrar(c);
    }),
    devolver: jogada('devolver', (c, b) => {
      const { G, ctx } = c, mao = G.fichas[ctx.currentPlayer];
      if (!inteiro(b, FIADO + 1) || !mao[b]) return INVALID_MOVE;
      mao[b] -= 1;
      G.banca[b] += 1;
      if (soma(mao) <= LIMITE) encerrar(c);
    }),
    passar: jogada('agir', (c) => {
      if (!podePassar(c.G, c.ctx.currentPlayer)) return INVALID_MOVE;
      c.G.passes += 1;
      avisar(c.G, c.ctx.currentPlayer, 'passou a vez');
      encerrar(c);
    }),
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    montes: G.montes.map((m) => m.map(() => -1)),
    reservas: Object.fromEntries(Object.entries(G.reservas).map(([p, l]) => [p, p === playerID ? l : l.map((r) => (r.secreta ? { ...r, id: -1 } : r))])),
  }),
  endIf: ({ G }) => (G.fim ? { vencedores: vencedores(G) } : undefined),
};
