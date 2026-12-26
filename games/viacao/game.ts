import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { lideres } from '../festa';
import { BILHETES, CORES, ligadas, LIVRE, ROTAS, VALOR } from './mapa';
import { meta } from './meta';

export const PECAS: Record<number, number> = { 2: 30, 3: 28, 4: 25, 5: 22 };
export const POR_COR = 13, LIVRES = 10, VITRINE = 4, BONUS = 8, RESERVA = 3;

export interface Fim { rotas: number; bilhetes: { id: number; ok: boolean }[]; bonus: number }
export interface ViacaoState {
  /** No navegador, monte, mãos e bilhetes alheios viram -1 (só o tamanho). */
  monte: number[];
  descarte: number[];
  vitrine: number[];
  maos: Record<string, number[]>;
  bilhetes: Record<string, number[]>;
  ofertas: Record<string, number[]>;
  monteBilhetes: number[];
  /** Índice = rota; valor = dono. */
  donos: (string | null)[];
  pecas: Record<string, number>;
  pontos: Record<string, number>;
  /** Já comprou a 1ª carta neste turno. */
  comprou: boolean;
  /** Escolha de bilhetes do começo. */
  inicio: boolean;
  /** Turnos que faltam depois que a última volta começa. */
  restam: number | null;
  passes: number;
  aviso: { p: string; texto: string; n: number };
  resultado: Record<string, Fim> | null;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: ViacaoState; ctx: Ctx; random: Random; events: { endTurn: () => void } };

const inteiro = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
const avisar = (G: ViacaoState, p: string, texto: string) => { G.aviso = { p, texto, n: G.aviso.n + 1 }; };

function tirar(G: ViacaoState, random: Random): number | undefined {
  if (!G.monte.length && G.descarte.length) { G.monte = random.Shuffle(G.descarte); G.descarte = []; }
  return G.monte.pop();
}
function repor(G: ViacaoState, random: Random) {
  while (G.vitrine.length < VITRINE) {
    const c = tirar(G, random);
    if (c === undefined) return;
    G.vitrine.push(c);
  }
}

/** Cartas que pagam a rota com a cor escolhida (cor primeiro, passes livres completam); null = não dá. */
export function pagamento(mao: number[], rota: number, cor: number): number[] | null {
  const r = ROTAS[rota];
  if (cor === LIVRE ? false : r.cor >= 0 && cor !== r.cor) return null;
  const da = cor === LIVRE ? 0 : Math.min(r.n, mao.filter((c) => c === cor).length);
  // Cor sem nenhuma carta é o mesmo que pagar só com passes livres.
  if (cor !== LIVRE && !da) return null;
  const falta = r.n - da;
  if (mao.filter((c) => c === LIVRE).length < falta) return null;
  return [...Array(da).fill(cor), ...Array(falta).fill(LIVRE)];
}
export const coresPara = (mao: number[], rota: number) => [...CORES.map((_, i) => i), LIVRE].filter((c) => pagamento(mao, rota, c));
export const podeOcupar = (G: ViacaoState, p: string, rota: number) => G.donos[rota] === null && G.pecas[p] >= ROTAS[rota].n && coresPara(G.maos[p], rota).length > 0;
/** Há carta para comprar? Na 2ª compra, o passe livre da vitrine não vale. */
export const temCompra = (G: ViacaoState) => G.monte.length > 0 || G.descarte.length > 0 || G.vitrine.some((c) => !G.comprou || c !== LIVRE);
export const podePassar = (G: ViacaoState, p: string) => !G.inicio && !temCompra(G) && !ROTAS.some((_, i) => podeOcupar(G, p, i));

export const completos = (G: ViacaoState, p: string) => {
  const minhas = G.donos.flatMap((d, i) => (d === p ? [i] : []));
  return G.bilhetes[p].map((id) => ({ id, ok: ligadas(BILHETES[id].a, BILHETES[id].b, minhas) }));
};

function terminar(G: ViacaoState, ids: string[]) {
  const feitos = Object.fromEntries(ids.map((p) => [p, completos(G, p)]));
  const quantos = (p: string) => feitos[p].filter((b) => b.ok).length;
  const max = Math.max(...ids.map(quantos));
  G.resultado = {};
  for (const p of ids) {
    const bonus = max && quantos(p) === max ? BONUS : 0;
    G.resultado[p] = { rotas: G.pontos[p], bilhetes: feitos[p], bonus };
    G.pontos[p] += bonus + feitos[p].reduce((s, b) => s + (b.ok ? 1 : -1) * BILHETES[b.id].v, 0);
  }
}

function encerrar({ G, ctx, events }: C) {
  G.comprou = false;
  if (G.passes >= ctx.numPlayers) return terminar(G, ctx.playOrder);
  if (G.restam !== null) {
    G.restam -= 1;
    if (!G.restam) return terminar(G, ctx.playOrder);
  } else if (G.pecas[ctx.currentPlayer] <= RESERVA || G.donos.every((d) => d !== null)) G.restam = ctx.numPlayers;
  events.endTurn();
}

const jogada = (move: (c: C, ...a: any[]) => typeof INVALID_MOVE | void) => ({ client: false as const, move: (c: any, ...a: any[]) => (c.G.resultado ? INVALID_MOVE : move(c, ...a)) });
const livreNaVez = (G: ViacaoState, p: string) => !G.inicio && !G.comprou && !G.ofertas[p].length;

export const ViacaoGame: Game<ViacaoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const r = random as unknown as Random;
    const monte = r.Shuffle([...CORES.flatMap((_, i) => Array(POR_COR).fill(i) as number[]), ...Array(LIVRES).fill(LIVRE)]);
    const monteBilhetes = r.Shuffle(BILHETES.map((_, i) => i));
    const cada = <T>(f: () => T) => Object.fromEntries(ctx.playOrder.map((p) => [p, f()])) as Record<string, T>;
    const G: ViacaoState = {
      maos: cada(() => monte.splice(0, 4)), ofertas: cada(() => monteBilhetes.splice(0, 4)), bilhetes: cada(() => [] as number[]),
      monte, monteBilhetes, descarte: [], vitrine: [], donos: ROTAS.map(() => null),
      pecas: cada(() => PECAS[ctx.numPlayers]), pontos: cada(() => 0),
      comprou: false, inicio: true, restam: null, passes: 0, aviso: { p: '0', texto: '', n: 0 }, resultado: null,
    };
    repor(G, r);
    return G;
  },
  moves: {
    /** Posições, na oferta, dos bilhetes que ficam (mínimo 2 no começo, 1 depois). */
    ficar: jogada((c, quais: unknown) => {
      const { G, ctx, events } = c, p = ctx.currentPlayer, oferta = G.ofertas[p];
      if (!oferta.length || !Array.isArray(quais) || new Set(quais).size !== quais.length || !quais.every((i) => inteiro(i, oferta.length))) return INVALID_MOVE;
      if (quais.length < Math.min(G.inicio ? 2 : 1, oferta.length)) return INVALID_MOVE;
      G.bilhetes[p].push(...oferta.filter((_, i) => quais.includes(i)));
      G.monteBilhetes.unshift(...oferta.filter((_, i) => !quais.includes(i)));
      G.ofertas[p] = [];
      avisar(G, p, `ficou com ${quais.length} bilhete${quais.length > 1 ? 's' : ''}`);
      if (!G.inicio) return encerrar(c);
      if (ctx.playOrder.every((q) => !G.ofertas[q].length)) G.inicio = false;
      events.endTurn();
    }),
    /** -1 = do monte; 0 a 3 = da vitrine. */
    comprar: jogada((c, i: unknown) => {
      const { G, ctx, random } = c, p = ctx.currentPlayer;
      if (G.inicio || G.ofertas[p].length) return INVALID_MOVE;
      let carta: number | undefined;
      if (i === -1) carta = tirar(G, random);
      else if (inteiro(i, G.vitrine.length) && !(G.comprou && G.vitrine[i] === LIVRE)) carta = G.vitrine.splice(i, 1)[0];
      if (carta === undefined) return INVALID_MOVE;
      G.maos[p].push(carta);
      const fim = G.comprou || (i !== -1 && carta === LIVRE);
      repor(G, random);
      G.passes = 0;
      G.comprou = true;
      avisar(G, p, i === -1 ? 'comprou do monte' : 'pegou uma carta da vitrine');
      if (fim || !temCompra(G)) encerrar(c);
    }),
    ocupar: jogada((c, rota: unknown, cor: unknown) => {
      const { G, ctx, random } = c, p = ctx.currentPlayer;
      if (!livreNaVez(G, p) || !inteiro(rota, ROTAS.length) || !inteiro(cor, LIVRE + 1) || !podeOcupar(G, p, rota)) return INVALID_MOVE;
      const paga = pagamento(G.maos[p], rota, cor);
      if (!paga) return INVALID_MOVE;
      for (const x of paga) G.maos[p].splice(G.maos[p].indexOf(x), 1);
      G.descarte.push(...paga);
      repor(G, random);
      G.donos[rota] = p;
      G.pecas[p] -= ROTAS[rota].n;
      G.pontos[p] += VALOR[ROTAS[rota].n];
      G.passes = 0;
      avisar(G, p, 'abriu uma linha');
      encerrar(c);
    }),
    pedirBilhetes: jogada(({ G, ctx }) => {
      const p = ctx.currentPlayer;
      if (!livreNaVez(G, p) || !G.monteBilhetes.length) return INVALID_MOVE;
      G.ofertas[p] = G.monteBilhetes.splice(-2);
      G.passes = 0;
      avisar(G, p, 'foi buscar bilhetes');
    }),
    passar: jogada((c) => {
      const p = c.ctx.currentPlayer;
      if (c.G.ofertas[p].length || !podePassar(c.G, p)) return INVALID_MOVE;
      c.G.passes += 1;
      avisar(c.G, p, 'passou a vez');
      encerrar(c);
    }),
  },
  playerView: ({ G, playerID }) => {
    const esconder = (l: number[]) => l.map(() => -1);
    // No fim os bilhetes são revelados no resultado.
    const so = (o: Record<string, number[]>) => Object.fromEntries(Object.entries(o).map(([p, l]) => [p, p === playerID ? l : esconder(l)]));
    return { ...G, monte: esconder(G.monte), monteBilhetes: esconder(G.monteBilhetes), maos: so(G.maos), bilhetes: so(G.bilhetes), ofertas: so(G.ofertas) };
  },
  endIf: ({ G }) => (G.resultado ? { vencedores: lideres(G.pontos) } : undefined),
};
