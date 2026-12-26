import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

export const MERCADORIAS = ['diamante', 'ouro', 'prata', 'tecido', 'especiaria', 'couro'] as const;
export type Mercadoria = (typeof MERCADORIAS)[number];
export type Carta = Mercadoria | 'camelo';

export const QUANTAS: Record<Carta, number> = { diamante: 6, ouro: 6, prata: 6, tecido: 8, especiaria: 8, couro: 10, camelo: 11 };
/** Fichas de cada mercadoria, da maior para a menor. */
export const FICHAS: Record<Mercadoria, number[]> = {
  diamante: [7, 7, 5, 5, 5],
  ouro: [6, 6, 5, 5, 5],
  prata: [5, 5, 5, 5, 5],
  tecido: [5, 3, 3, 2, 2, 1, 1],
  especiaria: [5, 3, 3, 2, 2, 1, 1],
  couro: [4, 3, 2, 1, 1, 1, 1, 1, 1],
};
/** Fichas de bônus por venda de 3, 4 e 5 ou mais cartas (embaralhadas a cada rodada). */
export const BONUS: Record<3 | 4 | 5, number[]> = { 3: [1, 1, 2, 2, 2, 3, 3], 4: [4, 4, 5, 5, 6, 6], 5: [8, 8, 9, 10, 10] };
export const RARAS: Mercadoria[] = ['diamante', 'ouro', 'prata'];
export const LIMITE_MAO = 7;
export const MERCADO = 5;
export const FICHA_CAMELO = 5;
export const SELOS_PARA_VENCER = 2;

export interface Jogador {
  /** Só mercadorias (camelos vão para o rebanho). null = carta escondida na visão filtrada. */
  mao: (Mercadoria | null)[];
  /** Camelos no rebanho (na visão do adversário: 0 ou 1, só dizendo se há algum). */
  camelos: number;
  /** Fichas de mercadoria ganhas na rodada (públicas). */
  fichas: { tipo: Mercadoria; v: number }[];
  /** Fichas de bônus (o valor é segredo do dono até o fim da rodada; 0 = escondido). */
  bonus: { tamanho: 3 | 4 | 5; v: number }[];
  selos: number;
}

export interface Placar { pontos: number; rupias: number; bonus: number; camelos: number; nBonus: number; nFichas: number }
export interface Relatorio { rodada: number; placar: Record<string, Placar>; vencedor: string | null; camelo: string | null }

export interface JaipurState {
  monte: (Carta | null)[];
  mercado: Carta[];
  descarte: Carta[];
  jog: Record<string, Jogador>;
  pilhas: Record<Mercadoria, number[]>;
  /** Na visão filtrada os valores viram 0 (só a quantidade é pública). */
  bonus: Record<3 | 4 | 5, number[]>;
  rodada: number;
  turnos: number;
  ultima: { quem: string; texto: string } | null;
  relatorio: Relatorio | null;
  fim: { vencedor: string } | null;
}

type Embaralhar = <T>(a: T[]) => T[];

function abrirRodada(G: JaipurState, ordem: string[], embaralhar: Embaralhar) {
  const baralho = (Object.keys(QUANTAS) as Carta[]).flatMap((c) => Array<Carta>(QUANTAS[c]).fill(c));
  for (let i = 0; i < 3; i++) baralho.splice(baralho.indexOf('camelo'), 1);
  G.monte = embaralhar(baralho);
  G.mercado = ['camelo', 'camelo', 'camelo'];
  G.descarte = [];
  for (const p of ordem) G.jog[p] = { mao: [], camelos: 0, fichas: [], bonus: [], selos: G.jog[p]?.selos ?? 0 };
  for (let i = 0; i < 5; i++) for (const p of ordem) {
    const c = G.monte.pop() as Carta;
    if (c === 'camelo') G.jog[p].camelos++; else G.jog[p].mao.push(c);
  }
  G.mercado.push(G.monte.pop() as Carta, G.monte.pop() as Carta);
  for (const p of ordem) ordenar(G.jog[p]);
  G.pilhas = Object.fromEntries(MERCADORIAS.map((m) => [m, [...FICHAS[m]]])) as JaipurState['pilhas'];
  G.bonus = { 3: embaralhar([...BONUS[3]]), 4: embaralhar([...BONUS[4]]), 5: embaralhar([...BONUS[5]]) };
}

const ordenar = (j: Jogador) => { j.mao.sort((a, b) => MERCADORIAS.indexOf(a!) - MERCADORIAS.indexOf(b!)); };

/** Completa o mercado; false se o monte acabou antes (fim da rodada). */
function repor(G: JaipurState): boolean {
  while (G.mercado.length < MERCADO) {
    if (!G.monte.length) return false;
    G.mercado.push(G.monte.pop() as Carta);
  }
  return true;
}

export function placarDe(j: Jogador, camelo: boolean): Placar {
  const rupias = j.fichas.reduce((s, f) => s + f.v, 0), bonus = j.bonus.reduce((s, f) => s + f.v, 0), c = camelo ? FICHA_CAMELO : 0;
  return { rupias, bonus, camelos: c, pontos: rupias + bonus + c, nBonus: j.bonus.length, nFichas: j.fichas.length };
}

/** Conta a rodada. Devolve quem perdeu (começa a próxima) ou null se o jogo acabou. */
function fecharRodada(G: JaipurState, ordem: string[], vez: string, embaralhar: Embaralhar): string | null {
  const [a, b] = ordem;
  const camelo = G.jog[a].camelos === G.jog[b].camelos ? null : G.jog[a].camelos > G.jog[b].camelos ? a : b;
  const placar = Object.fromEntries(ordem.map((p) => [p, placarDe(G.jog[p], p === camelo)]));
  // Desempate: mais fichas de bônus, depois mais fichas de mercadoria.
  const dif = placar[a].pontos - placar[b].pontos || placar[a].nBonus - placar[b].nBonus || placar[a].nFichas - placar[b].nFichas;
  const vencedor = dif === 0 ? null : dif > 0 ? a : b;
  G.relatorio = { rodada: G.rodada, placar, vencedor, camelo };
  if (vencedor && ++G.jog[vencedor].selos >= SELOS_PARA_VENCER) { G.fim = { vencedor }; return null; }
  G.rodada++;
  abrirRodada(G, ordem, embaralhar);
  // Empate total: ninguém ganha selo e começa quem não jogou por último.
  return ordem.find((p) => p !== (vencedor ?? vez))!;
}

interface Ctx { currentPlayer: string; playOrder: string[] }

function encerrarTurno(G: JaipurState, ctx: Ctx, embaralhar: Embaralhar, passar: (next: string) => void, texto: string, faltouCarta: boolean) {
  const quem = ctx.currentPlayer, outro = ctx.playOrder.find((p) => p !== quem)!;
  G.ultima = { quem, texto };
  G.turnos++;
  const acabou = faltouCarta || MERCADORIAS.filter((m) => !G.pilhas[m].length).length >= 3;
  if (!acabou) return passar(outro);
  const proximo = fecharRodada(G, ctx.playOrder, quem, embaralhar);
  if (proximo && proximo !== quem) passar(proximo);
}

const indices = (x: unknown, max: number): x is number[] =>
  Array.isArray(x) && x.length <= max && new Set(x).size === x.length && x.every((i) => Number.isInteger(i) && i >= 0 && i < max);
const mercadoria = (x: unknown): x is Mercadoria => (MERCADORIAS as readonly unknown[]).includes(x);

export const JaipurGame: Game<JaipurState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const G = { monte: [], mercado: [], descarte: [], jog: {}, rodada: 1, turnos: 0, ultima: null, relatorio: null, fim: null } as unknown as JaipurState;
    abrirRodada(G, ctx.playOrder, (a) => random.Shuffle(a));
    return G;
  },
  moves: {
    // client: false em tudo: o navegador não conhece o monte.
    /** Uma mercadoria do mercado para a mão. */
    pegar: {
      client: false,
      move: ({ G, ctx, random, events }, i: unknown) => {
        if (G.fim || !Number.isInteger(i)) return INVALID_MOVE;
        const c = G.mercado[i as number], j = G.jog[ctx.currentPlayer];
        if (!mercadoria(c) || j.mao.length >= LIMITE_MAO) return INVALID_MOVE;
        G.mercado.splice(i as number, 1);
        j.mao.push(c);
        ordenar(j);
        const cheio = repor(G);
        encerrarTurno(G, ctx, (a) => random.Shuffle(a), (next) => events.endTurn({ next }), `pegou ${c}`, !cheio);
      },
    },
    /** Todos os camelos do mercado. */
    camelos: {
      client: false,
      move: ({ G, ctx, random, events }) => {
        const n = G.mercado.filter((c) => c === 'camelo').length;
        if (G.fim || !n) return INVALID_MOVE;
        G.mercado = G.mercado.filter((c) => c !== 'camelo');
        G.jog[ctx.currentPlayer].camelos += n;
        const cheio = repor(G);
        encerrarTurno(G, ctx, (a) => random.Shuffle(a), (next) => events.endTurn({ next }), `levou ${n} camelo(s)`, !cheio);
      },
    },
    /** Troca 2+ cartas: pega mercadorias do mercado (`pegas`) e devolve cartas da mão (`daMao`) e/ou camelos. */
    trocar: {
      client: false,
      move: ({ G, ctx, random, events }, pegas: unknown, daMao: unknown, camelos: unknown) => {
        const j = G.jog[ctx.currentPlayer];
        if (G.fim || !indices(pegas, G.mercado.length) || !indices(daMao, j.mao.length) || !Number.isInteger(camelos)) return INVALID_MOVE;
        const k = camelos as number;
        if (k < 0 || k > j.camelos || pegas.length < 2 || daMao.length + k !== pegas.length) return INVALID_MOVE;
        const vem = pegas.map((i) => G.mercado[i]), vai = daMao.map((i) => j.mao[i] as Mercadoria);
        // Nada de camelo pegado aqui, nem o mesmo tipo dos dois lados.
        if (!vem.every(mercadoria) || vai.some((c) => vem.includes(c))) return INVALID_MOVE;
        if (j.mao.length - vai.length + vem.length > LIMITE_MAO) return INVALID_MOVE;
        G.mercado = [...G.mercado.filter((_, i) => !pegas.includes(i)), ...vai, ...Array<Carta>(k).fill('camelo')];
        j.mao = [...j.mao.filter((_, i) => !daMao.includes(i)), ...(vem as Mercadoria[])];
        j.camelos -= k;
        ordenar(j);
        encerrarTurno(G, ctx, (a) => random.Shuffle(a), (next) => events.endTurn({ next }), `trocou ${pegas.length} cartas`, false);
      },
    },
    /** Vende `n` cartas de um tipo. */
    vender: {
      client: false,
      move: ({ G, ctx, random, events }, tipo: unknown, n: unknown) => {
        if (G.fim || !mercadoria(tipo) || !Number.isInteger(n)) return INVALID_MOVE;
        const j = G.jog[ctx.currentPlayer], q = n as number;
        if (q < (RARAS.includes(tipo) ? 2 : 1) || q > j.mao.filter((c) => c === tipo).length) return INVALID_MOVE;
        for (let i = 0; i < q; i++) {
          j.mao.splice(j.mao.indexOf(tipo), 1);
          G.descarte.push(tipo);
          const v = G.pilhas[tipo].shift();
          if (v !== undefined) j.fichas.push({ tipo, v });
        }
        if (q >= 3) {
          const t = Math.min(q, 5) as 3 | 4 | 5, v = G.bonus[t].pop();
          if (v !== undefined) j.bonus.push({ tamanho: t, v });
        }
        encerrarTurno(G, ctx, (a) => random.Shuffle(a), (next) => events.endTurn({ next }), `vendeu ${q} de ${tipo}`, false);
      },
    },
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    monte: G.monte.map(() => null),
    bonus: { 3: G.bonus[3].map(() => 0), 4: G.bonus[4].map(() => 0), 5: G.bonus[5].map(() => 0) },
    jog: Object.fromEntries(Object.entries(G.jog).map(([p, j]) => [p, p === playerID ? j : {
      ...j, mao: j.mao.map(() => null), camelos: Math.min(j.camelos, 1), bonus: j.bonus.map((b) => ({ ...b, v: 0 })),
    }])),
  }),
  endIf: ({ G }) => (G.fim ? { winner: G.fim.vencedor } : undefined),
};
