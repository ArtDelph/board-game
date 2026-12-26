import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { CARTAS, ID } from './cartas';
import { meta } from './meta';

export const MAO = 5, RODADAS = 30, PILHA_ACAO = 8, TETO_GANHO = 4;

export type Pendente = 'destruir' | 'brecho' | 'trocar' | 'descartar' | 'ganhar';
export interface BarracaoState {
  /** Quantas sobram de cada carta (índice = id). */
  banca: number[];
  /** No navegador o monte, a mão e o descarte alheios viram -1 (só o tamanho). */
  monte: Record<string, number[]>;
  mao: Record<string, number[]>;
  descarte: Record<string, number[]>;
  mesa: Record<string, number[]>;
  lixo: number[];
  acoes: number;
  compras: number;
  dinheiro: number;
  /** Já comprou: não joga mais ações. */
  comprando: boolean;
  pendente: Pendente | null;
  turnos: number;
  aviso: { p: string; texto: string; n: number };
  fim?: boolean;
}
type Rand = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: BarracaoState; ctx: Ctx; random: Rand; events: { endTurn: () => void } };

export const tamanhos = (n: number) => CARTAS.map((c) => (c.chave === 'vaquinha' ? 40 : c.chave === 'rifa' ? 30 : c.chave === 'patrocinio' ? 20
  : c.tipo === 'nota' ? (n === 2 ? 8 : 12) : c.tipo === 'vaia' ? 10 * (n - 1) : PILHA_ACAO));
export const todasDe = (G: BarracaoState, p: string) => [...G.monte[p], ...G.mao[p], ...G.descarte[p], ...G.mesa[p]];
export const notasDe = (G: BarracaoState, p: string) => todasDe(G, p).reduce((s, id) => s + (CARTAS[id]?.notas ?? 0), 0);
/** Dinheiro disponível, contando as moedas ainda na mão. */
export const poder = (G: BarracaoState, p: string) => G.dinheiro + G.mao[p].reduce((s, id) => s + (CARTAS[id]?.moeda ?? 0), 0);
export const podeComprar = (G: BarracaoState, p: string, id: number) => G.compras > 0 && G.banca[id] > 0 && CARTAS[id].tipo !== 'vaia' && CARTAS[id].custo <= poder(G, p);
export const podeGanhar = (G: BarracaoState, id: number) => G.banca[id] > 0 && CARTAS[id].tipo !== 'vaia' && CARTAS[id].custo <= TETO_GANHO;

const inteiro = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
const avisar = (G: BarracaoState, p: string, texto: string) => { G.aviso = { p, texto, n: G.aviso.n + 1 }; };

function puxar({ G, random }: Pick<C, 'G' | 'random'>, p: string, n: number) {
  for (let i = 0; i < n; i++) {
    if (!G.monte[p].length) {
      if (!G.descarte[p].length) return;
      G.monte[p] = random.Shuffle(G.descarte[p]);
      G.descarte[p] = [];
    }
    G.mao[p].push(G.monte[p].pop()!);
  }
}

function jogarAcao(c: C, i: number) {
  const { G, ctx, random } = c, p = ctx.currentPlayer;
  const primeira = !G.mesa[p].length;
  const [id] = G.mao[p].splice(i, 1);
  const carta = CARTAS[id];
  const naMesa = (chave: string) => G.mesa[p].includes(ID[chave]);
  G.acoes += (carta.acoes ?? 0) - 1;
  G.compras += carta.compras ?? 0;
  G.dinheiro += carta.dinheiro ?? 0;
  const repetida = naMesa(carta.chave);
  G.mesa[p].push(id);
  puxar(c, p, carta.cartas ?? 0);
  const temMao = G.mao[p].length > 0;
  const rivais = ctx.playOrder.filter((q) => q !== p);
  switch (carta.chave) {
    case 'mutirao': if (temMao) G.pendente = 'destruir'; break;
    case 'brecho': if (temMao) G.pendente = 'brecho'; break;
    case 'costureira': if (temMao) G.pendente = 'trocar'; break;
    case 'concentracao': if (temMao) G.pendente = 'descartar'; break;
    case 'passista': if (repetida) G.dinheiro += 1; break;
    case 'ambulante': G.dinheiro += Math.min(4, new Set(G.mesa[p]).size); break;
    case 'puxador': if (primeira) G.acoes += 1; break;
    case 'mestresala': if (naMesa('portabandeira')) G.acoes += 2; break;
    case 'portabandeira': if (naMesa('mestresala')) puxar(c, p, 2); break;
    case 'carnavalesco': if (CARTAS.some((_, k) => podeGanhar(G, k))) G.pendente = 'ganhar'; break;
    case 'bateria': puxar(c, p, Math.max(0, 6 - G.mao[p].length)); break;
    case 'fofoca':
      for (const q of rivais) if (G.banca[ID.vaia] > 0) { G.banca[ID.vaia] -= 1; G.descarte[q].push(ID.vaia); }
      break;
    case 'fiscal':
      for (const q of rivais) if (G.mao[q].length >= MAO) {
        const k = random.Shuffle(G.mao[q].map((_, j) => j))[0];
        G.descarte[q].push(...G.mao[q].splice(k, 1));
      }
      break;
  }
  avisar(G, p, `jogou ${carta.nome}`);
}

function passarVez(c: C) {
  const { G, ctx } = c, p = ctx.currentPlayer;
  G.descarte[p].push(...G.mesa[p], ...G.mao[p]);
  G.mesa[p] = [];
  G.mao[p] = [];
  puxar(c, p, MAO);
  Object.assign(G, { acoes: 1, compras: 1, dinheiro: 0, comprando: false });
  G.turnos += 1;
  if (!G.banca[ID.abrealas] || G.banca.filter((q) => !q).length >= 3 || G.turnos >= RODADAS * ctx.numPlayers) { G.fim = true; return; }
  c.events.endTurn();
}

const jogada = (move: (c: C, a: unknown) => typeof INVALID_MOVE | void) =>
  ({ client: false as const, move: (c: any, a?: unknown) => (c.G.fim ? INVALID_MOVE : move(c, a)) });

/** Mais notas vence. Empate: quem jogou menos vezes (a ordem de jogo decide quem teve uma vez a mais). */
export function vencedores(G: BarracaoState, ordem: string[]) {
  const max = Math.max(...ordem.map((p) => notasDe(G, p)));
  const lideres = ordem.filter((p) => notasDe(G, p) === max);
  const vezes = (p: string) => Math.floor(G.turnos / ordem.length) + (ordem.indexOf(p) < G.turnos % ordem.length ? 1 : 0);
  const min = Math.min(...lideres.map(vezes));
  return lideres.filter((p) => vezes(p) === min);
}

export const BarracaoGame: Game<BarracaoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const cada = <T,>(f: () => T) => Object.fromEntries(ctx.playOrder.map((p) => [p, f()]));
    const inicial = [...Array(8).fill(ID.vaquinha), ...Array(2).fill(ID.ala)] as number[];
    const monte = cada(() => random.Shuffle(inicial));
    const mao = Object.fromEntries(ctx.playOrder.map((p) => [p, monte[p].splice(-MAO)]));
    return {
      banca: tamanhos(ctx.numPlayers),
      monte, mao,
      descarte: cada((): number[] => []),
      mesa: cada((): number[] => []),
      lixo: [], acoes: 1, compras: 1, dinheiro: 0, comprando: false, pendente: null, turnos: 0,
      aviso: { p: '0', texto: '', n: 0 },
    };
  },
  moves: {
    /** `i` = posição na mão. */
    jogar: jogada((c, i) => {
      const { G, ctx } = c, mao = G.mao[ctx.currentPlayer];
      if (G.pendente || G.comprando || G.acoes < 1 || !inteiro(i, mao.length) || CARTAS[mao[i]].tipo !== 'acao') return INVALID_MOVE;
      jogarAcao(c, i);
    }),
    /** Resolve a escolha pendente sobre a mão: `lista` = posições. */
    escolher: jogada((c, lista) => {
      const { G, ctx } = c, p = ctx.currentPlayer, tipo = G.pendente, mao = G.mao[p];
      if (!tipo || tipo === 'ganhar' || !Array.isArray(lista) || new Set(lista).size !== lista.length || !lista.every((i) => inteiro(i, mao.length))) return INVALID_MOVE;
      const n = lista.length;
      if (tipo === 'descartar' ? n !== 1 : n > (tipo === 'destruir' ? 2 : tipo === 'brecho' ? 1 : 3)) return INVALID_MOVE;
      const saem = [...(lista as number[])].sort((a, b) => b - a).map((i) => mao.splice(i, 1)[0]);
      G.pendente = null;
      if (tipo === 'destruir' || tipo === 'brecho') {
        G.lixo.push(...saem);
        if (n) G.dinheiro += tipo === 'brecho' ? CARTAS[saem[0]].custo + 1 : 1;
      } else {
        // Compra antes de descartar, para a carta trocada não voltar no reembaralho.
        if (tipo === 'trocar') puxar(c, p, n);
        G.descarte[p].push(...saem);
      }
      avisar(G, p, `${tipo === 'destruir' || tipo === 'brecho' ? 'destruiu' : 'descartou'} ${n} ${n === 1 ? 'carta' : 'cartas'}`);
    }),
    ganhar: jogada((c, id) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (G.pendente !== 'ganhar' || !inteiro(id, CARTAS.length) || !podeGanhar(G, id)) return INVALID_MOVE;
      G.banca[id] -= 1;
      G.mao[p].push(id);
      G.pendente = null;
      avisar(G, p, `pegou ${CARTAS[id].nome}`);
    }),
    comprar: jogada((c, id) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (G.pendente || !inteiro(id, CARTAS.length) || !podeComprar(G, p, id)) return INVALID_MOVE;
      const moedas = G.mao[p].filter((k) => CARTAS[k].moeda);
      G.dinheiro = poder(G, p) - CARTAS[id].custo;
      G.mesa[p].push(...moedas);
      G.mao[p] = G.mao[p].filter((k) => !CARTAS[k].moeda);
      G.compras -= 1;
      G.comprando = true;
      G.banca[id] -= 1;
      G.descarte[p].push(id);
      avisar(G, p, `comprou ${CARTAS[id].nome}`);
    }),
    terminar: jogada((c) => {
      if (c.G.pendente) return INVALID_MOVE;
      avisar(c.G, c.ctx.currentPlayer, 'terminou a vez');
      passarVez(c);
    }),
  },
  playerView: ({ G, playerID }) => {
    const tapar = (z: Record<string, number[]>, ve: string | null) => Object.fromEntries(Object.entries(z).map(([p, l]) => [p, p === ve ? l : l.map(() => -1)]));
    // No fim tudo se revela, para o placar contar as notas.
    return G.fim ? G : { ...G, monte: tapar(G.monte, null), mao: tapar(G.mao, playerID ?? null), descarte: tapar(G.descarte, playerID ?? null) };
  },
  endIf: ({ G, ctx }) => (G.fim ? { vencedores: vencedores(G, ctx.playOrder) } : undefined),
};
