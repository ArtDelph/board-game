import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { lideres } from '../festa';
import { ARESTAS, CANTOS, FEIRAS, HEXES, LAGOA, NUMEROS, TERRENOS, VERTICES } from './mapa';
import { meta } from './meta';

export const META = 9, LIMITE_MAO = 8, MAX_TURNOS = 200, MAX_OFERTAS = 3, MAX_FESTAS = 3, SORTIDO = 2;
export const PECAS = { trilha: 15, povoado: 5, vila: 4 };
/** Contagem por recurso: madeira, barro, mandioca, algodão, pedra. */
export const CUSTO = { trilha: [1, 0, 0, 0, 1], povoado: [1, 2, 1, 0, 0], vila: [0, 0, 1, 2, 3], festa: [1, 1, 1, 1, 1] };

export interface Predio { p: string; vila: boolean }
export interface ArraialState {
  terrenos: number[];
  numeros: number[];
  /** Índice do vértice / da aresta. */
  predios: (Predio | null)[];
  trilhas: (string | null)[];
  /** Lista de recursos (0 a 4); no navegador, as mãos alheias viram -1 (só o tamanho). */
  maos: Record<string, number[]>;
  festas: Record<string, number>;
  sortido: string | null;
  saci: number;
  vez: string;
  fase: 'inicio' | 'rolar' | 'saci' | 'agir';
  /** Colocação inicial: quem joga, em ida e volta, e o povoado que espera a trilha. */
  fila: string[];
  novo: number | null;
  dados: number[] | null;
  oferta: { da: number[]; quer: number[]; n: number; resp: Record<string, boolean> } | null;
  ofertas: number;
  turnos: number;
  aviso: { p: string; texto: string; n: number };
  vencedores: string[] | null;
}
type Random = { Shuffle: <T>(a: T[]) => T[]; D6: (n: number) => number[]; Die: (n: number) => number };
type C = { G: ArraialState; ctx: Ctx; random: Random; playerID: string; events: { endTurn: (o?: { next: string }) => void } };

const inteiro = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
const avisar = (G: ArraialState, p: string, texto: string) => { G.aviso = { p, texto, n: G.aviso.n + 1 }; };

export const contar = (mao: number[]) => [0, 1, 2, 3, 4].map((r) => mao.filter((c) => c === r).length);
export const tem = (mao: number[], custo: number[]) => contar(mao).every((n, r) => n >= custo[r]);
function tirar(mao: number[], custo: number[]) { custo.forEach((n, r) => { for (let i = 0; i < n; i++) mao.splice(mao.indexOf(r), 1); }); }
const dar = (mao: number[], qtd: number[]) => qtd.forEach((n, r) => { for (let i = 0; i < n; i++) mao.push(r); });

const meus = (G: ArraialState, p: string, vila?: boolean) => G.predios.filter((x) => x && x.p === p && (vila === undefined || x.vila === vila)).length;
export const pontos = (G: ArraialState, p: string) => meus(G, p, false) + 3 * meus(G, p, true) + G.festas[p] + (G.sortido === p ? SORTIDO : 0);
export const placar = (G: ArraialState) => Object.fromEntries(Object.keys(G.maos).map((p) => [p, pontos(G, p)]));
export const variedade = (G: ArraialState, p: string) => new Set(G.predios.flatMap((x, v) => (x?.p === p ? VERTICES[v].hexes.map((h) => G.terrenos[h]) : [])).filter((t) => t !== LAGOA)).size;

/** Ponta livre e sem vizinho ocupado. */
const vago = (G: ArraialState, v: number) => !G.predios[v] && VERTICES[v].vizinhos.every((w) => !G.predios[w]);
export function povoaveis(G: ArraialState, p: string): number[] {
  return VERTICES.map((_, v) => v).filter((v) => vago(G, v) && (G.fase === 'inicio' || VERTICES[v].arestas.some((e) => G.trilhas[e] === p)));
}
export function trilhaveis(G: ArraialState, p: string): number[] {
  return ARESTAS.map((_, e) => e).filter((e) => {
    if (G.trilhas[e] !== null) return false;
    const { a, b } = ARESTAS[e];
    if (G.fase === 'inicio') return a === G.novo || b === G.novo;
    // Não dá para continuar uma trilha atravessando a construção de outra pessoa.
    return [a, b].some((v) => (G.predios[v] ? G.predios[v]!.p === p : VERTICES[v].arestas.some((x) => G.trilhas[x] === p)));
  });
}
export const erguiveis = (G: ArraialState, p: string) => G.predios.flatMap((x, v) => (x?.p === p && !x.vila ? [v] : []));
export const podeTrilhar = (G: ArraialState, p: string) => tem(G.maos[p], CUSTO.trilha) && G.trilhas.filter((d) => d === p).length < PECAS.trilha;
export const podePovoar = (G: ArraialState, p: string) => tem(G.maos[p], CUSTO.povoado) && meus(G, p, false) < PECAS.povoado;
export const podeErguer = (G: ArraialState, p: string) => tem(G.maos[p], CUSTO.vila) && meus(G, p, true) < PECAS.vila;
export const taxa = (G: ArraialState, p: string) => (FEIRAS.some((v) => G.predios[v]?.p === p) ? 3 : 4);
export const vitimas = (G: ArraialState, hex: number, p: string) => [...new Set(CANTOS[hex].map((v) => G.predios[v]?.p).filter((q): q is string => !!q && q !== p && G.maos[q].length > 0))];

function conferir(G: ArraialState, p: string) {
  if (!G.sortido && variedade(G, p) === 5) G.sortido = p;
  if (pontos(G, p) >= META) G.vencedores = [p];
}

function render(G: ArraialState, soma: number) {
  HEXES.forEach((_, h) => {
    if (G.numeros[h] !== soma || h === G.saci) return;
    for (const v of CANTOS[h]) {
      const x = G.predios[v];
      if (x) G.maos[x.p].push(...Array(x.vila ? 2 : 1).fill(G.terrenos[h]));
    }
  });
}

/** Sorteia terrenos e números; 6 e 8 nunca ficam lado a lado. */
function sortear(random: Random) {
  const terrenos = random.Shuffle(TERRENOS);
  const vizinho = (a: number, b: number) => CANTOS[a].filter((v) => CANTOS[b].includes(v)).length === 2;
  for (let i = 0; ; i++) {
    const fichas = random.Shuffle(NUMEROS);
    const numeros = terrenos.map((t) => (t === LAGOA ? 0 : fichas.pop()!));
    const quente = (h: number) => numeros[h] === 6 || numeros[h] === 8;
    if (i > 50 || !HEXES.some((_, a) => quente(a) && HEXES.some((__, b) => a !== b && quente(b) && vizinho(a, b)))) return { terrenos, numeros };
  }
}

/** Jogada de quem está na vez, na fase certa. */
const jogada = (fase: ArraialState['fase'], move: (c: C, ...a: any[]) => typeof INVALID_MOVE | void) => ({
  client: false as const,
  move: (c: any, ...a: any[]) => (c.G.vencedores || c.playerID !== c.ctx.currentPlayer || c.G.fase !== fase ? INVALID_MOVE : move(c, ...a)),
});
const quantias = (v: unknown): v is number[] => Array.isArray(v) && v.length === 5 && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 20) && v.some((n) => n > 0);

export const ArraialGame: Game<ArraialState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  // Todos ativos para responder propostas; cada jogada confere de quem é a vez.
  turn: {
    activePlayers: { all: Stage.NULL },
    onBegin: ({ G, ctx }) => { G.vez = ctx.currentPlayer; },
  },
  setup: ({ ctx, random }) => {
    const cada = <T>(f: () => T) => Object.fromEntries(ctx.playOrder.map((p) => [p, f()])) as Record<string, T>;
    const mapa = sortear(random as unknown as Random);
    return {
      ...mapa, predios: VERTICES.map(() => null), trilhas: ARESTAS.map(() => null),
      maos: cada(() => [] as number[]), festas: cada(() => 0), sortido: null, saci: mapa.terrenos.indexOf(LAGOA),
      vez: ctx.playOrder[0], fase: 'inicio', fila: [...ctx.playOrder, ...[...ctx.playOrder].reverse()], novo: null,
      dados: null, oferta: null, ofertas: 0, turnos: 0, aviso: { p: '0', texto: '', n: 0 }, vencedores: null,
    };
  },
  moves: {
    povoar: {
      client: false,
      move: (c: any, v: unknown) => {
        const { G, ctx, playerID: p } = c as C;
        if (G.vencedores || p !== ctx.currentPlayer || !inteiro(v, VERTICES.length)) return INVALID_MOVE;
        const inicio = G.fase === 'inicio';
        if ((!inicio && (G.fase !== 'agir' || G.oferta || !podePovoar(G, p))) || (inicio && G.novo !== null) || !povoaveis(G, p).includes(v)) return INVALID_MOVE;
        if (inicio) {
          if (meus(G, p)) G.maos[p].push(...VERTICES[v].hexes.map((h) => G.terrenos[h]).filter((t) => t !== LAGOA));
          G.novo = v;
        } else tirar(G.maos[p], CUSTO.povoado);
        G.predios[v] = { p, vila: false };
        avisar(G, p, 'fundou um povoado');
        conferir(G, p);
      },
    },
    trilhar: {
      client: false,
      move: (c: any, e: unknown) => {
        const { G, ctx, events, playerID: p } = c as C;
        if (G.vencedores || p !== ctx.currentPlayer || !inteiro(e, ARESTAS.length)) return INVALID_MOVE;
        const inicio = G.fase === 'inicio';
        if ((!inicio && (G.fase !== 'agir' || G.oferta || !podeTrilhar(G, p))) || (inicio && G.novo === null) || !trilhaveis(G, p).includes(e)) return INVALID_MOVE;
        if (!inicio) tirar(G.maos[p], CUSTO.trilha);
        G.trilhas[e] = p;
        avisar(G, p, 'abriu uma trilha');
        if (!inicio) return;
        G.novo = null;
        G.fila.shift();
        if (!G.fila.length) G.fase = 'rolar';
        events.endTurn({ next: G.fila[0] ?? ctx.playOrder[0] });
      },
    },
    rolar: jogada('rolar', ({ G, random, playerID: p }) => {
      G.dados = random.D6(2);
      const soma = G.dados[0] + G.dados[1];
      avisar(G, p, `tirou ${soma}`);
      if (soma !== 7) { render(G, soma); G.fase = 'agir'; return; }
      for (const q of Object.keys(G.maos)) {
        const n = G.maos[q].length;
        if (n > LIMITE_MAO) G.maos[q] = random.Shuffle(G.maos[q]).slice(Math.floor(n / 2));
      }
      G.fase = 'saci';
    }),
    saci: jogada('saci', ({ G, random, playerID: p }, hex: unknown, vitima: unknown) => {
      if (!inteiro(hex, HEXES.length) || hex === G.saci) return INVALID_MOVE;
      const alvos = vitimas(G, hex, p);
      if (alvos.length ? !alvos.includes(vitima as string) : vitima != null) return INVALID_MOVE;
      G.saci = hex;
      if (alvos.length) {
        const mao = G.maos[vitima as string];
        G.maos[p].push(...mao.splice(random.Die(mao.length) - 1, 1));
      }
      G.fase = 'agir';
      avisar(G, p, alvos.length ? 'levou o Saci e pegou uma carta' : 'levou o Saci');
    }),
    erguer: jogada('agir', ({ G, playerID: p }, v: unknown) => {
      if (G.oferta || !inteiro(v, VERTICES.length) || !erguiveis(G, p).includes(v) || !podeErguer(G, p)) return INVALID_MOVE;
      tirar(G.maos[p], CUSTO.vila);
      G.predios[v] = { p, vila: true };
      avisar(G, p, 'ergueu uma vila');
      conferir(G, p);
    }),
    festejar: jogada('agir', ({ G, playerID: p }) => {
      if (G.oferta || G.festas[p] >= MAX_FESTAS || !tem(G.maos[p], CUSTO.festa)) return INVALID_MOVE;
      tirar(G.maos[p], CUSTO.festa);
      G.festas[p] += 1;
      avisar(G, p, 'fez uma festa');
      conferir(G, p);
    }),
    banco: jogada('agir', ({ G, playerID: p }, da: unknown, quer: unknown) => {
      if (G.oferta || !inteiro(da, 5) || !inteiro(quer, 5) || da === quer) return INVALID_MOVE;
      const n = taxa(G, p);
      if (contar(G.maos[p])[da] < n) return INVALID_MOVE;
      tirar(G.maos[p], [0, 1, 2, 3, 4].map((r) => (r === da ? n : 0)));
      G.maos[p].push(quer);
      avisar(G, p, 'trocou com o banco');
    }),
    propor: jogada('agir', ({ G, playerID: p }, da: unknown, quer: unknown) => {
      if (G.oferta || G.ofertas >= MAX_OFERTAS || !quantias(da) || !quantias(quer) || da.some((n, r) => n && quer[r]) || !tem(G.maos[p], da)) return INVALID_MOVE;
      G.oferta = { da: [...da], quer: [...quer], n: G.aviso.n + 1, resp: {} };
      G.ofertas += 1;
      avisar(G, p, 'propôs uma troca');
    }),
    responder: {
      client: false,
      ignoreStaleStateID: true,
      move: ({ G, ctx, playerID: p }: any, aceita: unknown, n: unknown) => {
        const o = (G as ArraialState).oferta;
        if (G.vencedores || !o || p === ctx.currentPlayer || !(p in G.maos) || p in o.resp || n !== o.n || typeof aceita !== 'boolean') return INVALID_MOVE;
        if (aceita && !tem(G.maos[p], o.quer)) return INVALID_MOVE;
        o.resp[p] = aceita;
      },
    },
    fechar: jogada('agir', ({ G, playerID: p }, com: unknown) => {
      const o = G.oferta;
      if (!o || typeof com !== 'string' || !Object.keys(o.resp).includes(com) || !o.resp[com] || !tem(G.maos[p], o.da) || !tem(G.maos[com], o.quer)) return INVALID_MOVE;
      tirar(G.maos[p], o.da); dar(G.maos[com], o.da);
      tirar(G.maos[com], o.quer); dar(G.maos[p], o.quer);
      G.oferta = null;
      avisar(G, p, 'fechou uma troca');
    }),
    cancelar: jogada('agir', ({ G }) => {
      if (!G.oferta) return INVALID_MOVE;
      G.oferta = null;
    }),
    passar: jogada('agir', ({ G, events, playerID: p }) => {
      G.oferta = null;
      G.ofertas = 0;
      G.dados = null;
      G.fase = 'rolar';
      G.turnos += 1;
      avisar(G, p, 'passou a vez');
      if (G.turnos >= MAX_TURNOS) G.vencedores = lideres(placar(G));
      else events.endTurn();
    }),
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, l]) => [p, p === playerID ? l : l.map(() => -1)])),
  }),
  endIf: ({ G }) => (G.vencedores ? { vencedores: G.vencedores } : undefined),
};
