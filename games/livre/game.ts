import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Modo livre (sandbox): mesa sem regras. Todos mexem em tudo, menos na mão dos outros.
// Carta = 'naipe_valor' ('joker_red'/'joker_black' são curingas); 'x' = oculta.
export type CorFicha = 'vermelha' | 'azul' | 'ouro' | 'verde';
export const CORES_FICHA: CorFicha[] = ['vermelha', 'azul', 'ouro', 'verde'];
export interface Peca {
  /** Contador opaco: não denuncia qual é a carta. */
  id: number;
  tipo: 'carta' | 'ficha' | 'dado';
  /** Posição na mesa, de 0 a 1000 em cada eixo. */
  x: number; y: number;
  /** Ordem de empilhamento. */
  z: number;
  carta?: string; virada?: boolean; cor?: CorFicha; valor?: number;
}
export interface LivreState {
  monte: string[];
  maos: Record<string, string[]>;
  pecas: Peca[];
  pontos: Record<string, number>;
  seq: number;
  /** Últimas ações ('jogador|texto'), sem revelar cartas. */
  log: string[];
  curingas: boolean;
}

const NAIPES = ['club', 'heart', 'spade', 'diamond'];
const VALORES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
const MAX_FICHAS = 100;
const MAX_DADOS = 12;

type Random = { Shuffle: <T>(a: T[]) => T[]; D6: () => number };
type Ctxt = { G: LivreState; ctx: Ctx; playerID: string; random: Random };

const baralho = (curingas: boolean) => [
  ...NAIPES.flatMap((n) => VALORES.map((v) => `${n}_${v}`)),
  ...(curingas ? ['joker_red', 'joker_black'] : []),
];

const limitar = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(1000, Math.max(0, v))) : null);
const achar = (G: LivreState, id: number, tipo?: Peca['tipo']) => G.pecas.find((p) => p.id === id && (!tipo || p.tipo === tipo));
const tirar = (G: LivreState, id: number) => { G.pecas = G.pecas.filter((p) => p.id !== id); };
const anotar = (G: LivreState, p: string, texto: string) => { G.log = [...G.log, `${p}|${texto}`].slice(-5); };

/** Cria uma peça num lugar levemente deslocado, para não esconder a anterior. */
function por(G: LivreState, dados: Omit<Peca, 'id' | 'x' | 'y' | 'z'>, baseX: number, baseY: number) {
  const id = ++G.seq;
  G.pecas.push({ ...dados, id, z: id, x: baseX + (id % 9) * 35, y: baseY + (id % 4) * 35 });
}

/** Ninguém tem a vez: as jogadas chegam de vários ao mesmo tempo e não podem ser descartadas. */
const livre = (move: (c: Ctxt, ...args: any[]) => unknown, redact = false) =>
  ({ move: move as any, client: false, ignoreStaleStateID: true, redact });

export const LivreGame: Game<LivreState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { curingas?: boolean }) => {
    const curingas = setupData?.curingas === true;
    return {
      monte: random.Shuffle(baralho(curingas)),
      maos: Object.fromEntries(ctx.playOrder.map((p) => [p, [] as string[]])),
      pecas: [], seq: 0, log: [], curingas,
      pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
    };
  },

  turn: { activePlayers: ActivePlayers.ALL },

  playerView: ({ G, playerID }) => ({
    ...G,
    monte: G.monte.map(() => 'x'),
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : m.map(() => 'x')])),
    pecas: G.pecas.map((p) => (p.tipo === 'carta' && p.virada ? { ...p, carta: 'x' } : p)),
  }),

  moves: {
    comprar: livre(({ G, playerID }) => {
      const c = G.monte.pop();
      if (!c) return INVALID_MOVE;
      G.maos[playerID].push(c);
      anotar(G, playerID, 'comprou 1 carta');
    }),
    /** Dá n cartas do monte para cada jogador (até onde o monte der). */
    distribuir: livre(({ G, ctx, playerID }, n: number) => {
      if (!Number.isInteger(n) || n < 1 || n > 20 || !G.monte.length) return INVALID_MOVE;
      for (let i = 0; i < n; i++) for (const p of ctx.playOrder) { const c = G.monte.pop(); if (c) G.maos[p].push(c); }
      anotar(G, playerID, `distribuiu ${n} para cada`);
    }),
    /** Põe a carta de cima do monte na mesa. */
    virarMonte: livre(({ G, playerID }, virada: boolean) => {
      const c = G.monte.pop();
      if (!c) return INVALID_MOVE;
      por(G, { tipo: 'carta', carta: c, virada: !!virada }, 200, 250);
      anotar(G, playerID, virada ? 'pôs 1 carta fechada na mesa' : 'abriu 1 carta do monte');
    }),
    embaralhar: livre(({ G, playerID, random }) => {
      G.monte = random.Shuffle(G.monte);
      anotar(G, playerID, 'embaralhou o monte');
    }),
    /** Junta mesa e mãos no monte e embaralha. Fichas, dados e pontos ficam. */
    recolher: livre(({ G, playerID, random }) => {
      G.pecas = G.pecas.filter((p) => p.tipo !== 'carta');
      for (const p of Object.keys(G.maos)) G.maos[p] = [];
      G.monte = random.Shuffle(baralho(G.curingas));
      anotar(G, playerID, 'recolheu e embaralhou as cartas');
    }),

    /** Da própria mão para a mesa (redact: a carta não vai no histórico dos outros). */
    baixar: livre(({ G, playerID }, carta: string, virada: boolean) => {
      const mao = G.maos[playerID];
      const i = mao.indexOf(carta);
      if (i < 0) return INVALID_MOVE;
      mao.splice(i, 1);
      por(G, { tipo: 'carta', carta, virada: !!virada }, 350, 500);
      anotar(G, playerID, virada ? 'baixou 1 carta fechada' : 'baixou 1 carta aberta');
    }, true),
    /** Da própria mão para o fundo do monte. */
    devolver: livre(({ G, playerID }, carta: string) => {
      const i = G.maos[playerID].indexOf(carta);
      if (i < 0) return INVALID_MOVE;
      G.monte.unshift(...G.maos[playerID].splice(i, 1));
      anotar(G, playerID, 'devolveu 1 carta ao fundo do monte');
    }, true),
    virar: livre(({ G, playerID }, id: number) => {
      const p = achar(G, id, 'carta');
      if (!p) return INVALID_MOVE;
      p.virada = !p.virada;
      anotar(G, playerID, p.virada ? 'virou 1 carta para baixo' : 'revelou 1 carta');
    }),
    pegar: livre(({ G, playerID }, id: number) => {
      const p = achar(G, id, 'carta');
      if (!p) return INVALID_MOVE;
      G.maos[playerID].push(p.carta!);
      tirar(G, id);
      anotar(G, playerID, 'pegou 1 carta da mesa');
    }),
    aoMonte: livre(({ G, playerID }, id: number) => {
      const p = achar(G, id, 'carta');
      if (!p) return INVALID_MOVE;
      G.monte.unshift(p.carta!);
      tirar(G, id);
      anotar(G, playerID, 'mandou 1 carta ao fundo do monte');
    }),

    mover: livre(({ G }, id: number, x: number, y: number) => {
      const p = achar(G, id);
      const nx = limitar(x), ny = limitar(y);
      if (!p || nx === null || ny === null) return INVALID_MOVE;
      p.x = nx; p.y = ny; p.z = ++G.seq;
    }),
    ficha: livre(({ G }, cor: CorFicha) => {
      if (!CORES_FICHA.includes(cor) || G.pecas.filter((p) => p.tipo === 'ficha').length >= MAX_FICHAS) return INVALID_MOVE;
      por(G, { tipo: 'ficha', cor }, 100 + CORES_FICHA.indexOf(cor) * 180, 750);
    }),
    dado: livre(({ G, playerID, random }) => {
      if (G.pecas.filter((p) => p.tipo === 'dado').length >= MAX_DADOS) return INVALID_MOVE;
      const valor = random.D6();
      por(G, { tipo: 'dado', valor }, 500, 100);
      anotar(G, playerID, `pôs 1 dado (${valor})`);
    }),
    rolar: livre(({ G, playerID, random }, id: number) => {
      const p = achar(G, id, 'dado');
      if (!p) return INVALID_MOVE;
      p.valor = random.D6();
      anotar(G, playerID, `rolou ${p.valor}`);
    }),
    /** Tira ficha ou dado da mesa (cartas voltam pelo monte ou pela mão). */
    remover: livre(({ G }, id: number) => {
      const p = achar(G, id);
      if (!p || p.tipo === 'carta') return INVALID_MOVE;
      tirar(G, id);
    }),
    pontuar: livre(({ G, playerID }, alvo: string, delta: number) => {
      if (!Object.hasOwn(G.pontos, alvo) || (delta !== 1 && delta !== -1)) return INVALID_MOVE;
      G.pontos[alvo] += delta;
      anotar(G, playerID, `${delta > 0 ? 'somou' : 'tirou'} 1 ponto`);
    }),
  },
};
