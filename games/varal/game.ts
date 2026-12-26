import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { BARALHO, CORES, VALORES, type Cor } from './cartas';
import { meta } from './meta';

export const DICAS = 8, CHUVAS = 3;
export const tamanhoMao = (n: number) => (n <= 3 ? 5 : 4);

/** O que as dicas já contaram sobre uma carta (público). */
export interface Sabe { cor?: Cor; valor?: number; naoCor: Cor[]; naoValor: number[] }
export interface CartaMao {
  /** Número da compra: não diz nada sobre a identidade. */
  uid: number;
  /** null = escondida de quem está vendo. */
  cor: Cor | null;
  valor: number | null;
  sabe: Sabe;
}
export interface VaralState {
  /** Índices em BARALHO; no navegador viram -1 (só o tamanho). */
  monte: number[];
  maos: Record<string, CartaMao[]>;
  compras: number;
  varal: Record<Cor, number>;
  descarte: { cor: Cor; valor: number }[];
  dicas: number;
  chuvas: number;
  /** Turnos que faltam depois que o monte acabou. */
  restam: number | null;
  aviso: { p: string; texto: string; n: number; alvo?: string };
  fim: boolean;
}
type C = { G: VaralState; ctx: Ctx; events: { endTurn: () => void } };

export const pontosDe = (G: VaralState) => CORES.reduce((s, c) => s + G.varal[c], 0);

function comprar(G: VaralState, p: string) {
  const i = G.monte.pop();
  if (i == null) return;
  G.maos[p].push({ uid: ++G.compras, ...BARALHO[i], sabe: { naoCor: [], naoValor: [] } });
}
function encerrar({ G, ctx, events }: C, texto: string, alvo?: string) {
  G.aviso = { p: ctx.currentPlayer, texto, n: G.aviso.n + 1, alvo };
  if (G.chuvas >= CHUVAS || pontosDe(G) === CORES.length * VALORES.length) { G.fim = true; return; }
  // Cada um joga mais uma vez depois da última compra, inclusive quem comprou.
  if (G.restam != null) { G.restam -= 1; if (!G.restam) { G.fim = true; return; } }
  else if (!G.monte.length) G.restam = ctx.numPlayers;
  events.endTurn();
}
const naMao = (G: VaralState, p: string, i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < G.maos[p].length;
const jogada = (move: (c: C, ...a: unknown[]) => typeof INVALID_MOVE | void) => ({ client: false as const, move: (c: any, ...a: unknown[]) => (c.G.fim ? INVALID_MOVE : move(c, ...a)) });
const esconder = (m: CartaMao[]) => m.map((c) => ({ ...c, cor: null, valor: null }));

export const VaralGame: Game<VaralState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const G: VaralState = {
      monte: random.Shuffle(BARALHO.map((_, i) => i)), maos: {}, compras: 0,
      varal: { vermelho: 0, azul: 0, verde: 0, amarelo: 0, roxo: 0 }, descarte: [],
      dicas: DICAS, chuvas: 0, restam: null, aviso: { p: '0', texto: '', n: 0 }, fim: false,
    };
    for (const p of ctx.playOrder) {
      G.maos[p] = [];
      for (let i = 0; i < tamanhoMao(ctx.numPlayers); i++) comprar(G, p);
    }
    return G;
  },
  moves: {
    /** Conta a outro jogador todas as cartas dele de uma cor ou de um número. */
    dica: jogada((c, alvo, tipo, v) => {
      const { G, ctx } = c;
      if (!G.dicas || typeof alvo !== 'string' || alvo === ctx.currentPlayer || !ctx.playOrder.includes(alvo)) return INVALID_MOVE;
      if (tipo !== 'cor' && tipo !== 'valor') return INVALID_MOVE;
      const mao = G.maos[alvo];
      const n = mao.filter((x) => x[tipo] === v).length;
      if (!n) return INVALID_MOVE;
      for (const x of mao) {
        if (tipo === 'cor') {
          if (x.cor === v) x.sabe.cor = x.cor!;
          else if (!x.sabe.naoCor.includes(v as Cor)) x.sabe.naoCor.push(v as Cor);
        } else if (x.valor === v) x.sabe.valor = x.valor!;
        else if (!x.sabe.naoValor.includes(v as number)) x.sabe.naoValor.push(v as number);
      }
      G.dicas -= 1;
      encerrar(c, `deu a dica "${v}" (${n} ${n === 1 ? 'carta' : 'cartas'})`, alvo);
    }),
    pendurar: jogada((c, i) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (!naMao(G, p, i)) return INVALID_MOVE;
      const [x] = G.maos[p].splice(i, 1);
      const cor = x.cor!, valor = x.valor!;
      const certo = G.varal[cor] === valor - 1;
      if (certo) {
        G.varal[cor] = valor;
        if (valor === VALORES.length) G.dicas = Math.min(DICAS, G.dicas + 1);
      } else {
        G.chuvas += 1;
        G.descarte.push({ cor, valor });
      }
      comprar(G, p);
      encerrar(c, certo ? `pendurou ${cor} ${valor}` : `errou com ${cor} ${valor}: pingou`);
    }),
    descartar: jogada((c, i) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (G.dicas >= DICAS || !naMao(G, p, i)) return INVALID_MOVE;
      const [x] = G.maos[p].splice(i, 1);
      G.descarte.push({ cor: x.cor!, valor: x.valor! });
      G.dicas += 1;
      comprar(G, p);
      encerrar(c, `descartou ${x.cor} ${x.valor}`);
    }),
  },
  // Ninguém vê a própria mão nem o monte; espectador não vê mão nenhuma (senão uma aba anônima revelaria a sua).
  playerView: ({ G, playerID }) => ({
    ...G,
    monte: G.monte.map(() => -1),
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, playerID == null || p === playerID ? esconder(m) : m])),
  }),
  endIf: ({ G, ctx }) => (G.fim ? { vencedores: pontosDe(G) === 25 ? ctx.playOrder : [], pontos: pontosDe(G) } : undefined),
};
