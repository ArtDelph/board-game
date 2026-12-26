import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { lideres, livre, opcao } from '../festa';
import { meta } from './meta';

// Carta = 'cor_valor_copia' ('x' = curinga); no playerView, o que é oculto vira '?'.
export const CORES = ['amora', 'pimenta', 'mar', 'folha'] as const;
export type Cor = (typeof CORES)[number];
export const LIMITE = 25, MAO = 7;
export const corDe = (c: string) => c.split('_')[0];
export const valorDe = (c: string) => c.split('_')[1];
/** Quantas cartas a carta manda comprar (0 = nenhuma). */
export const compraDe = (c: string) => (valorDe(c)?.startsWith('+') ? Number(valorDe(c)) : 0);
export const pontosDe = (c: string) => (corDe(c) === 'x' ? 50 : /^\d$/.test(valorDe(c)) ? Number(valorDe(c)) : 20);

export interface UltimaState {
  semdo: boolean;
  acumular: boolean;
  maos: Record<string, string[]>;
  monte: string[];
  /** A última é o topo. */
  descarte: string[];
  /** Cor exigida agora. */
  cor: Cor;
  vez: string;
  dir: 1 | -1;
  /** Compra acumulada e valor da última carta de compra. */
  pend: number;
  degrau: number;
  /** Já comprou nesta vez: só pode jogar a carta comprada (ou passar, no normal). */
  comprou: boolean;
  /** Ficaram com 1 carta sem dizer "Última!" (cobrança aberta até a próxima jogada). */
  devendo: string[];
  /** Quem avisou com 2 cartas, antes de jogar. */
  gritou: string | null;
  /** Eliminados desta mão (Sem dó). */
  fora: string[];
  /** Vezes seguidas sem ninguém jogar nem comprar. */
  secos: number;
  rodada: number;
  rodadas: number;
  inicio: string;
  pontos: Record<string, number>;
  /** Vencedor da mão anterior. */
  anterior: string | null;
  aviso: { p: string; t: string; alvo?: string } | null;
  fim: boolean;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: UltimaState; ctx: Ctx; playerID: string; random: Random };

export const vivos = (G: UltimaState, ordem: string[]) => ordem.filter((p) => !G.fora.includes(p));

/** n-ésimo jogador vivo a partir de `p`, no sentido da mesa (p pode já estar fora). */
function andar(G: UltimaState, ordem: string[], p: string, n = 1) {
  const t = ordem.length;
  let i = ordem.indexOf(p);
  while (n > 0) {
    i = (i + G.dir + t) % t;
    if (!G.fora.includes(ordem[i])) n--;
  }
  return ordem[i];
}

export function baralho(semdo: boolean, copias = 1): string[] {
  const out: string[] = [];
  let id = 0;
  const por = (cor: string, v: string, n: number) => { for (let i = 0; i < n * copias; i++) out.push(`${cor}_${v}_${id++}`); };
  for (const cor of CORES) {
    for (let v = 0; v <= 9; v++) por(cor, String(v), 2);
    for (const [v, n] of semdo ? [['pula', 2], ['vira', 2], ['+2', 2], ['+4', 1], ['todos', 1], ['limpa', 2]] as const : [['pula', 2], ['vira', 2], ['+2', 2]] as const) por(cor, v, n);
  }
  for (const [v, n] of semdo ? [['cor', 4], ['+6', 4], ['+10', 3], ['caca', 4]] as const : [['cor', 4], ['+4', 4]] as const) por('x', v, n);
  return out;
}

export function jogavel(G: UltimaState, c: string): boolean {
  if (G.pend > 0) return G.semdo ? compraDe(c) >= G.degrau : G.acumular && valorDe(c) === '+2';
  const topo = G.descarte[G.descarte.length - 1];
  return corDe(c) === 'x' || corDe(c) === G.cor || valorDe(c) === valorDe(topo);
}

/** Pode tocar em `c` agora (mão de quem está na vez). */
export const podeJogar = (G: UltimaState, p: string, c: string) =>
  p === G.vez && !G.fim && jogavel(G, c) && (!G.comprou || G.maos[p][G.maos[p].length - 1] === c);
export const temJogada = (G: UltimaState, p: string) => G.maos[p].some((c) => jogavel(G, c));

/** Compra 1 carta, reembaralhando o descarte (menos o topo). undefined = não há carta. */
function puxar(G: UltimaState, p: string, random: Random): string | undefined {
  if (!G.monte.length && G.descarte.length > 1) {
    const topo = G.descarte.pop() as string;
    G.monte = random.Shuffle(G.descarte);
    G.descarte = [topo];
  }
  const c = G.monte.pop();
  if (c) G.maos[p].push(c);
  return c;
}

function eliminar(G: UltimaState, p: string) {
  if (!G.semdo || G.maos[p].length < LIMITE) return false;
  G.fora.push(p);
  G.descarte.unshift(...G.maos[p]);
  G.maos[p] = [];
  G.devendo = G.devendo.filter((x) => x !== p);
  G.aviso = { p, t: 'fora' };
  return true;
}

/** Compra até `n`, ou até `basta`. Para se o jogador for eliminado. Devolve quantas vieram. */
function comprarAte(G: UltimaState, p: string, n: number, random: Random, basta?: (c: string) => boolean) {
  let vieram = 0;
  while (vieram < n) {
    const c = puxar(G, p, random);
    if (!c) break;
    vieram++;
    if (eliminar(G, p) || basta?.(c)) break;
  }
  return vieram;
}

function distribuir(G: UltimaState, ordem: string[], random: Random) {
  G.monte = random.Shuffle(baralho(G.semdo, ordem.length > 6 ? 2 : 1));
  for (const p of ordem) G.maos[p] = G.monte.splice(0, MAO);
  const i = G.monte.findIndex((c) => corDe(c) !== 'x' && /^\d$/.test(valorDe(c)));
  G.descarte = G.monte.splice(i, 1);
  G.cor = corDe(G.descarte[0]) as Cor;
  G.dir = 1;
  G.pend = G.degrau = G.secos = 0;
  G.comprou = false;
  G.devendo = [];
  G.gritou = null;
  G.fora = [];
  G.vez = G.inicio;
}

function fecharMao(G: UltimaState, ordem: string[], w: string, random: Random) {
  // Cartas dos eliminados já voltaram ao descarte: contam 25 pontos por eliminado.
  const soma = ordem.filter((p) => p !== w).reduce((s, p) => s + G.maos[p].reduce((a, c) => a + pontosDe(c), 0), 25 * G.fora.length);
  G.pontos[w] += Math.max(1, soma);
  G.anterior = w;
  G.aviso = { p: w, t: 'venceu' };
  if (G.rodada >= G.rodadas) { G.fim = true; return; }
  G.rodada++;
  G.inicio = ordem[(ordem.indexOf(G.inicio) + 1) % ordem.length];
  distribuir(G, ordem, random);
}

/** Fim de toda vez: vitória, sobrevivente único, mesa parada ou passa adiante. */
function encerrar(G: UltimaState, ordem: string[], p: string, passos: number, andou: boolean, random: Random) {
  G.comprou = false;
  G.gritou = null;
  G.secos = andou ? 0 : G.secos + 1;
  const v = vivos(G, ordem);
  const zerou = [p, ...v].find((x) => !G.fora.includes(x) && !G.maos[x].length);
  if (zerou !== undefined) return fecharMao(G, ordem, zerou, random);
  if (v.length === 1) return fecharMao(G, ordem, v[0], random);
  if (G.secos >= v.length) return fecharMao(G, ordem, v.reduce((a, b) => (G.maos[b].length < G.maos[a].length ? b : a)), random);
  G.vez = passos ? andar(G, ordem, p, passos) : p;
}

/** Depois de trocar mãos ou descartar várias: quem ficou com 1 passa a dever o grito. */
const dever = (G: UltimaState, ps: string[]) => { G.devendo = ps.filter((p) => G.maos[p].length === 1 && G.gritou !== p); };

const jogar = ({ G, ctx, playerID: p, random }: C, carta: unknown, extra?: unknown) => {
  if (typeof carta !== 'string' || p !== G.vez || !G.maos[p]?.includes(carta) || !podeJogar(G, p, carta)) return INVALID_MOVE;
  const { cor, alvo } = (extra ?? {}) as { cor?: unknown; alvo?: unknown };
  const v = valorDe(carta), curinga = corDe(carta) === 'x';
  if (curinga && !CORES.includes(cor as Cor)) return INVALID_MOVE;
  const ordem = ctx.playOrder;
  const troca = G.semdo && v === '7' && G.maos[p].length > 1;
  if (troca && !(typeof alvo === 'string' && alvo !== p && vivos(G, ordem).includes(alvo))) return INVALID_MOVE;

  const mao = G.maos[p];
  mao.splice(mao.indexOf(carta), 1);
  if (v === 'limpa') {
    G.descarte.push(...mao.filter((c) => corDe(c) === corDe(carta)));
    G.maos[p] = mao.filter((c) => corDe(c) !== corDe(carta));
  }
  G.descarte.push(carta);
  G.cor = (curinga ? cor : corDe(carta)) as Cor;
  G.aviso = null;
  dever(G, [p]);
  if (!G.maos[p].length) {
    // Última carta de compra: o próximo compra antes da contagem.
    const prox = andar(G, ordem, p);
    if (compraDe(carta)) { comprarAte(G, prox, G.pend + compraDe(carta), random); G.pend = 0; }
    else if (v === 'caca') comprarAte(G, prox, Infinity, random, (c) => corDe(c) === G.cor);
    return void encerrar(G, ordem, p, 0, true, random);
  }

  let passos = 1;
  if (v === 'pula') passos = 2;
  else if (v === 'todos') passos = 0;
  else if (v === 'vira') {
    G.dir = G.dir === 1 ? -1 : 1;
    if (vivos(G, ordem).length === 2) passos = 2;
  } else if (troca) {
    const a = alvo as string;
    [G.maos[p], G.maos[a]] = [G.maos[a], G.maos[p]];
    G.aviso = { p, t: 'troca', alvo: a };
    dever(G, [p, a]);
  } else if (G.semdo && v === '0') {
    const vs = vivos(G, ordem);
    const antes = vs.map((x) => G.maos[x]);
    vs.forEach((x, i) => { G.maos[andar(G, ordem, x)] = antes[i]; });
    G.aviso = { p, t: 'roda' };
    dever(G, vs);
  } else if (v === 'caca') {
    const alvoCaca = andar(G, ordem, p);
    comprarAte(G, alvoCaca, Infinity, random, (c) => corDe(c) === G.cor);
    if (!G.fora.includes(alvoCaca)) G.aviso = { p: alvoCaca, t: 'caca' };
    // Quem foi eliminado já não conta: o próximo vivo joga.
    passos = G.fora.includes(alvoCaca) ? 1 : 2;
  } else if (compraDe(carta)) {
    const n = compraDe(carta);
    if (G.semdo || (G.acumular && n === 2)) { G.pend += n; G.degrau = n; }
    else {
      const prox = andar(G, ordem, p);
      comprarAte(G, prox, n, random);
      G.aviso = { p: prox, t: 'comprou' };
      passos = 2;
    }
  }
  encerrar(G, ordem, p, passos, true, random);
};

const comprar = ({ G, ctx, playerID: p, random }: C) => {
  if (G.fim || p !== G.vez || G.comprou || (!G.pend && temJogada(G, p))) return INVALID_MOVE;
  const ordem = ctx.playOrder;
  G.devendo = [];
  G.aviso = null;
  if (G.pend) {
    const vieram = comprarAte(G, p, G.pend, random);
    G.pend = G.degrau = 0;
    return void encerrar(G, ordem, p, 1, vieram > 0, random);
  }
  const vieram = comprarAte(G, p, G.semdo ? Infinity : 1, random, (c) => jogavel(G, c));
  const ultima = G.maos[p][G.maos[p].length - 1];
  if (vieram && !G.fora.includes(p) && jogavel(G, ultima)) { G.comprou = true; G.secos = 0; return; }
  encerrar(G, ordem, p, 1, vieram > 0, random);
};

const passar = ({ G, ctx, playerID: p, random }: C) => {
  if (G.fim || p !== G.vez || !G.comprou || G.semdo) return INVALID_MOVE;
  encerrar(G, ctx.playOrder, p, 1, true, random);
};

const gritar = ({ G, playerID: p }: C) => {
  if (G.fim) return INVALID_MOVE;
  if (G.devendo.includes(p)) G.devendo = G.devendo.filter((x) => x !== p);
  else if (p === G.vez && G.maos[p].length === 2 && G.gritou !== p) G.gritou = p;
  else return INVALID_MOVE;
  G.aviso = { p, t: 'grito' };
};

const cobrar = ({ G, playerID: p, random }: C, alvo: unknown) => {
  if (G.fim || typeof alvo !== 'string' || alvo === p || G.fora.includes(p) || !G.devendo.includes(alvo)) return INVALID_MOVE;
  G.devendo = G.devendo.filter((x) => x !== alvo);
  comprarAte(G, alvo, 2, random);
  G.aviso = { p: alvo, t: 'cobrado' };
};

const sim = (v: unknown) => v === true || v === 'sim' || v === '1' || v === 1;

export const UltimaGame: Game<UltimaState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, d?: unknown) => {
    const o = (d ?? {}) as { modo?: unknown; acumular?: unknown };
    const G = {
      semdo: o.modo === 'semdo', acumular: sim(o.acumular), maos: {}, rodada: 1, rodadas: opcao(d, 'maos', 1, 1, 10),
      inicio: ctx.playOrder[0], pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), anterior: null, aviso: null, fim: false,
    } as unknown as UltimaState;
    distribuir(G, ctx.playOrder, random);
    return G;
  },
  // Todos ficam ativos para o "Última!" e a cobrança; a vez é `G.vez`.
  turn: { activePlayers: { all: Stage.NULL } },
  moves: { jogar: livre(jogar), comprar: livre(comprar), passar: livre(passar), gritar: livre(gritar), cobrar: livre(cobrar) },
  endIf: ({ G }) => (G.fim ? { vencedores: lideres(G.pontos) } : undefined),
  playerView: ({ G, playerID }) => ({
    ...G,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : m.map(() => '?')])),
    monte: G.monte.map(() => '?'),
  }),
};
