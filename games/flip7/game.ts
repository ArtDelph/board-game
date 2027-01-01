import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { lideres, opcao } from '../festa';
import { meta } from './meta';

// Peça carta ou pare. Número repetido estoura; sete números diferentes fecham a rodada com bônus.
// Regras: manual oficial (ed. 3.1), resumido em docs/flip7.md.

export type Acao = 'freeze' | 'tres' | 'segunda';
export type Mod = '+2' | '+4' | '+6' | '+8' | '+10' | 'x2';
export type Carta = number | Acao | Mod;
export const BONUS = 15, SETE = 7;

export function novoBaralho(): Carta[] {
  const b: Carta[] = [0];
  for (let n = 1; n <= 12; n++) for (let i = 0; i < n; i++) b.push(n);
  b.push('+2', '+4', '+6', '+8', '+10', 'x2');
  for (const a of ['freeze', 'tres', 'segunda'] as const) b.push(a, a, a);
  return b;
}

export interface Fileira {
  nums: number[];
  mods: Mod[];
  /** Congelar e Vire Três jogados nesta pessoa (ficam na mesa até o fim da rodada). */
  acoes: Acao[];
  segunda: boolean;
  status: 'ativo' | 'parou' | 'estourou';
  /** Número que estourou. */
  repetida?: number;
  /** Pontos feitos na rodada que acabou. */
  ganho?: number;
}
type Tarefa =
  | { t: 'dar'; p: string }
  | { t: 'tres'; p: string; n: number; guardadas: Acao[] }
  | { t: 'acao'; carta: Acao; quem: string };
export interface Evento {
  k: 'carta' | 'parou' | 'estourou' | 'salvou' | 'freeze' | 'tres' | 'segunda' | 'flip7' | 'embaralhou';
  p: string;
  de?: string;
  c?: Carta;
}
export interface Flip7State {
  meta: number;
  pontos: Record<string, number>;
  mesa: Record<string, Fileira>;
  /** Escondido no playerView. */
  baralho: Carta[];
  descarte: Carta[];
  /** Cartas no monte (só na visão). */
  restam?: number;
  rodada: number;
  dealer: string;
  /** 'dar': o dealer abre a rodada (a mesa da anterior continua à vista). */
  fase: 'dar' | 'jogo';
  fila: Tarefa[];
  escolha: { quem: string; carta: Acao } | null;
  /** De quem foi a vez por último; a próxima parte daqui. */
  ancora: string;
  eventos: Evento[];
  seq: number;
  /** Quem fez o Flip 7 na rodada. */
  fechou: string | null;
  acabou: boolean;
}

const vazia = (): Fileira => ({ nums: [], mods: [], acoes: [], segunda: false, status: 'ativo' });

export function pontosDa(f: Fileira): number {
  if (f.status === 'estourou') return 0;
  let s = f.nums.reduce((a, b) => a + b, 0);
  if (f.mods.includes('x2')) s *= 2;
  for (const m of f.mods) if (m !== 'x2') s += Number(m);
  return s + (f.nums.length >= SETE ? BONUS : 0);
}
export const temCarta = (f: Fileira) => f.nums.length > 0 || f.mods.length > 0 || f.acoes.length > 0 || f.segunda;

/** Assentos a partir do seguinte a `p`, terminando nele. */
const roda = (ctx: Ctx, p: string) => {
  const i = ctx.playOrder.indexOf(p);
  return ctx.playOrder.map((_, k) => ctx.playOrder[(i + 1 + k) % ctx.playOrder.length]);
};
const ativos = (G: Flip7State, ctx: Ctx) => ctx.playOrder.filter((p) => G.mesa[p].status === 'ativo');
/** Quem pode receber a carta de ação escolhida. */
export const alvos = (G: Flip7State, ordem: string[], e: { quem: string; carta: Acao }) =>
  ordem.filter((p) => G.mesa[p].status === 'ativo' && (e.carta !== 'segunda' || (p !== e.quem && !G.mesa[p].segunda)));

type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: Flip7State; ctx: Ctx; random: Random; events: { endTurn: (o?: { next: string }) => void } };

const anotar = (G: Flip7State, e: Evento) => { G.eventos = [...G.eventos, e].slice(-6); G.seq += 1; };

function comprar(G: Flip7State, random: Random, p: string): Carta | undefined {
  if (!G.baralho.length && G.descarte.length) {
    G.baralho = random.Shuffle(G.descarte);
    G.descarte = [];
    anotar(G, { k: 'embaralhou', p });
  }
  return G.baralho.pop();
}

function aplicar(G: Flip7State, carta: Acao, de: string, p: string) {
  anotar(G, { k: carta, p, de });
  const f = G.mesa[p];
  if (carta === 'segunda') { f.segunda = true; return; }
  f.acoes.push(carta);
  if (carta === 'freeze') f.status = 'parou';
  else G.fila.unshift({ t: 'tres', p, n: 3, guardadas: [] });
}

/** Um alvo só: aplica direto. Nenhum: descarta. Vários: espera a escolha. */
function destinar(G: Flip7State, ctx: Ctx, e: { quem: string; carta: Acao }) {
  const l = alvos(G, ctx.playOrder, e);
  if (!l.length) G.descarte.push(e.carta);
  else if (l.length === 1) aplicar(G, e.carta, e.quem, l[0]);
  else G.escolha = e;
}

/** Entrega uma carta a `p`. `guardadas`: durante o Vire Três, Congelar e Vire Três ficam para depois. */
function receber(G: Flip7State, ctx: Ctx, p: string, c: Carta, guardadas?: Acao[]) {
  const f = G.mesa[p];
  anotar(G, { k: 'carta', p, c });
  if (typeof c === 'number') {
    if (!f.nums.includes(c)) {
      f.nums.push(c);
      if (f.nums.length >= SETE) { G.fechou = p; anotar(G, { k: 'flip7', p }); }
    } else if (f.segunda) {
      f.segunda = false;
      G.descarte.push('segunda', c);
      anotar(G, { k: 'salvou', p, c });
    } else {
      f.status = 'estourou';
      f.repetida = c;
      anotar(G, { k: 'estourou', p, c });
    }
  } else if (c === 'segunda') {
    if (!f.segunda) f.segunda = true;
    else destinar(G, ctx, { quem: p, carta: c });
  } else if (c === 'freeze' || c === 'tres') {
    if (guardadas) guardadas.push(c);
    else G.fila.unshift({ t: 'acao', carta: c, quem: p });
  } else f.mods.push(c);
}

/** Resolve a fila até acabar, precisar de uma escolha ou alguém fazer o Flip 7. */
function andar(G: Flip7State, ctx: Ctx, random: Random) {
  while (G.fila.length && !G.escolha && !G.fechou) {
    const t = G.fila[0];
    if (t.t === 'dar') {
      G.fila.shift();
      if (G.mesa[t.p].status !== 'ativo') continue;
      const c = comprar(G, random, t.p);
      if (c !== undefined) receber(G, ctx, t.p, c);
    } else if (t.t === 'acao') {
      G.fila.shift();
      destinar(G, ctx, t);
    } else {
      const f = G.mesa[t.p];
      const c = f.status === 'ativo' && t.n > 0 ? comprar(G, random, t.p) : undefined;
      if (c !== undefined) {
        t.n -= 1;
        receber(G, ctx, t.p, c, t.guardadas);
        continue;
      }
      G.fila.shift();
      // As ações separadas só valem se a pessoa não estourou.
      if (f.status === 'estourou') G.descarte.push(...t.guardadas);
      else G.fila.unshift(...t.guardadas.map((carta) => ({ t: 'acao' as const, carta, quem: t.p })));
    }
  }
}

function fecharRodada(G: Flip7State, ctx: Ctx) {
  // O que ainda estava pendente sai de jogo.
  for (const t of G.fila) {
    if (t.t === 'acao') G.descarte.push(t.carta);
    if (t.t === 'tres') G.descarte.push(...t.guardadas);
  }
  if (G.escolha) G.descarte.push(G.escolha.carta);
  G.fila = [];
  G.escolha = null;
  for (const p of ctx.playOrder) {
    const f = G.mesa[p];
    f.ganho = pontosDa(f);
    G.pontos[p] += f.ganho;
    if (f.status === 'ativo') f.status = 'parou';
  }
  const l = lideres(G.pontos);
  // Empate na ponta depois da meta: joga mais uma rodada.
  if (G.pontos[l[0]] >= G.meta && l.length === 1) { G.acabou = true; return; }
  G.fase = 'dar';
  G.dealer = roda(ctx, G.dealer)[0];
}

/** Depois de cada jogada: anda a fila e passa a vez a quem precisa agir. */
function seguir({ G, ctx, random, events }: C) {
  andar(G, ctx, random);
  let prox: string | undefined;
  if (!G.fechou && G.escolha) prox = G.escolha.quem;
  else if (!G.fechou && ativos(G, ctx).length) {
    prox = roda(ctx, G.ancora).find((p) => G.mesa[p].status === 'ativo')!;
  } else {
    fecharRodada(G, ctx);
    if (G.acabou) return;
    prox = G.dealer;
  }
  if (prox !== ctx.currentPlayer) events.endTurn({ next: prox });
}

const podeAgir = (G: Flip7State) => !G.acabou && G.fase === 'jogo' && !G.escolha;

export const Flip7Game: Game<Flip7State> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, d?: unknown) => ({
    meta: opcao(d, 'meta', 200, 50, 500),
    pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
    mesa: Object.fromEntries(ctx.playOrder.map((p) => [p, vazia()])),
    baralho: random.Shuffle(novoBaralho()), descarte: [],
    rodada: 0, dealer: ctx.playOrder[0], fase: 'dar', fila: [], escolha: null,
    ancora: ctx.playOrder[0], eventos: [], seq: 0, fechou: null, acabou: false,
  }),
  moves: {
    dar: {
      client: false,
      move: (c: C) => {
        const { G, ctx } = c;
        if (G.acabou || G.fase !== 'dar') return INVALID_MOVE;
        for (const p of ctx.playOrder) {
          const f = G.mesa[p];
          G.descarte.push(...f.nums, ...f.mods, ...f.acoes);
          if (f.segunda) G.descarte.push('segunda');
          if (f.repetida !== undefined) G.descarte.push(f.repetida);
          G.mesa[p] = vazia();
        }
        G.fase = 'jogo';
        G.rodada += 1;
        G.fechou = null;
        G.eventos = [];
        G.ancora = G.dealer;
        G.fila = roda(ctx, G.dealer).map((p) => ({ t: 'dar' as const, p }));
        seguir(c);
      },
    },
    pedir: {
      client: false,
      move: (c: C) => {
        if (!podeAgir(c.G)) return INVALID_MOVE;
        c.G.ancora = c.ctx.currentPlayer;
        c.G.fila = [{ t: 'dar', p: c.ctx.currentPlayer }];
        seguir(c);
      },
    },
    parar: {
      client: false,
      move: (c: C) => {
        const p = c.ctx.currentPlayer;
        if (!podeAgir(c.G) || !temCarta(c.G.mesa[p])) return INVALID_MOVE;
        c.G.mesa[p].status = 'parou';
        c.G.ancora = p;
        anotar(c.G, { k: 'parou', p });
        seguir(c);
      },
    },
    escolher: {
      client: false,
      move: (c: C, alvo: unknown) => {
        const e = c.G.escolha;
        if (c.G.acabou || !e || typeof alvo !== 'string' || !alvos(c.G, c.ctx.playOrder, e).includes(alvo)) return INVALID_MOVE;
        c.G.escolha = null;
        aplicar(c.G, e.carta, e.quem, alvo);
        seguir(c);
      },
    },
  },
  playerView: ({ G }) => ({ ...G, baralho: [], restam: G.restam ?? G.baralho.length }),
  endIf: ({ G }) => (G.acabou ? { vencedores: lideres(G.pontos) } : undefined),
};
