import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { CARTAS, cartasDoBaralho, copias, fichasParaVencer, numeros, type CartaId } from './cartas';

/** 'x' = carta oculta (playerView). */
export type Id = CartaId | 'x';
export type Etapa = 'jogar' | 'bispo' | 'fim';
export interface Segredo { n: number; alvo: string; carta: Id; motivo: CartaId }
export interface Jogada { n: number; de: string; carta: CartaId; alvos: string[] }
export interface LoveState {
  baralho: Id[];
  /** Carta removida no comeco da rodada (null se ja foi comprada). */
  queimada: Id | null;
  /** Cartas viradas para cima (so com 2 jogadores). */
  abertas: Id[];
  mao: Record<string, Id[]>;
  descarte: Record<string, Id[]>;
  fichas: Record<string, number>;
  fora: Record<string, boolean>;
  protegido: Record<string, boolean>;
  /** Alvo imposto pelo Bajulador a proxima carta. */
  bajulado: string | null;
  bufao: { de: string; alvo: string } | null;
  etapa: Etapa;
  /** Dono do turno (difere do currentPlayer enquanto o alvo do Bispo decide). */
  vez: string;
  bispoAlvo: string | null;
  ganhadores: string[];
  /** Empate no objetivo: so estes disputam a proxima rodada. */
  desempate: string[] | null;
  vencedor: string | null;
  rodada: number;
  /** Frases publicas; {0} = nome do jogador 0. */
  log: { n: number; t: string }[];
  ultima: Jogada | null;
  segredos: Record<string, Segredo[]>;
  seq: number;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: (a?: { next: string }) => void };
type Ctxt = { G: LoveState; ctx: Ctx; playerID: string; random: Random; events: Events };
export interface Opcoes { alvos?: string[]; numero?: number; ver?: string }

const q = (p: string) => `{${p}}`;
const valor = (c: Id) => CARTAS[c as CartaId].valor;
const nomeCarta = (c: Id) => CARTAS[c as CartaId].nome;
const vivos = (G: LoveState, ctx: Ctx) => ctx.playOrder.filter((p) => !G.fora[p]);

function anotar(G: LoveState, t: string) {
  G.log.push({ n: ++G.seq, t });
  if (G.log.length > 40) G.log.shift();
}
function segredo(G: LoveState, para: string, alvo: string, carta: Id, motivo: CartaId) {
  G.segredos[para].push({ n: ++G.seq, alvo, carta, motivo });
  if (G.segredos[para].length > 4) G.segredos[para].shift();
}

/** Condessa obrigatoria quando divide a mao com Rei ou Principe. */
export const condessaObrigatoria = (mao: Id[]) => mao.includes('condessa') && (mao.includes('rei') || mao.includes('principe'));

export interface Exigencia { alvos: string[]; min: number; max: number; numero: boolean }
/** Quem pode ser escolhido ao jogar `carta`. Sem opcoes suficientes: min/max 0 (a carta nao tem efeito). */
export function exigencia(G: LoveState, ctx: Ctx, eu: string, carta: CartaId): Exigencia {
  const livres = vivos(G, ctx).filter((p) => p === eu || !G.protegido[p]);
  const outros = livres.filter((p) => p !== eu);
  let opcoes: string[] = [];
  let min = 1;
  let max = 1;
  if (['guarda', 'padre', 'barao', 'rei', 'rainha', 'bispo', 'bufao'].includes(carta)) opcoes = outros;
  else if (carta === 'principe' || carta === 'bajulador') opcoes = livres;
  else if (carta === 'baronesa') { opcoes = outros; max = 2; }
  else if (carta === 'cardeal') { opcoes = livres; min = 2; max = 2; }
  else return { alvos: [], min: 0, max: 0, numero: false };
  const b = G.bajulado;
  if (b && !G.fora[b] && (b === eu || !G.protegido[b]) && !opcoes.includes(b)) opcoes = [];
  if (opcoes.length < min) return { alvos: [], min: 0, max: 0, numero: false };
  return { alvos: opcoes, min, max: Math.min(max, opcoes.length), numero: carta === 'guarda' || carta === 'bispo' };
}

/** Alvo que o Bajulador obriga a incluir (se ainda valer para esta carta). */
export const obrigatorio = (G: LoveState, e: Exigencia) => (G.bajulado && e.alvos.includes(G.bajulado) ? G.bajulado : null);

function eliminar(G: LoveState, p: string) {
  if (G.fora[p]) return;
  const comandante = G.descarte[p].includes('comandante');
  G.fora[p] = true;
  G.protegido[p] = false;
  G.descarte[p].push(...G.mao[p]);
  G.mao[p] = [];
  anotar(G, `${q(p)} saiu da rodada.`);
  if (comandante) { G.fichas[p] += 1; anotar(G, `${q(p)} ganhou uma ficha pelo Comandante.`); }
}

function comprar(G: LoveState, p: string) {
  let c = G.baralho.pop();
  if (!c) {
    if (!G.queimada) return;
    c = G.queimada;
    G.queimada = null;
  }
  G.mao[p].push(c);
}

/** Descarta a mao de `p` por efeito (Principe/Bispo) e compra outra. */
function trocarMao(G: LoveState, p: string) {
  const c = G.mao[p].pop();
  if (!c) return;
  G.descarte[p].push(c);
  anotar(G, `${q(p)} descartou ${nomeCarta(c)}.`);
  if (c === 'princesa') eliminar(G, p);
  else comprar(G, p);
}

/** Forca da mao no fim da rodada (Conde soma 1 cada). */
const forca = (G: LoveState, p: string) => valor(G.mao[p][0]) + G.descarte[p].filter((c) => c === 'conde').length;
const somaDescarte = (G: LoveState, p: string) => G.descarte[p].reduce((s, c) => s + valor(c), 0);

function vencedoresRodada(G: LoveState, ctx: Ctx): string[] {
  let c = vivos(G, ctx);
  if (c.length <= 1) return c;
  if (c.some((p) => G.mao[p][0] === 'princesa')) c = c.filter((p) => G.mao[p][0] !== 'bispo');
  const top = Math.max(...c.map((p) => forca(G, p)));
  c = c.filter((p) => forca(G, p) === top);
  const soma = Math.max(...c.map((p) => somaDescarte(G, p)));
  return c.filter((p) => somaDescarte(G, p) === soma);
}

const noObjetivo = (G: LoveState, ctx: Ctx) => ctx.playOrder.filter((p) => G.fichas[p] >= fichasParaVencer(ctx.numPlayers));

/** Vitoria imediata no meio da rodada (Bispo, Comandante). */
function vitoriaImediata(G: LoveState, ctx: Ctx) {
  if (G.desempate) return false;
  const l = noObjetivo(G, ctx);
  if (l.length !== 1) return false;
  G.vencedor = l[0];
  return true;
}

function fecharRodada(G: LoveState, ctx: Ctx, random: Random, events: Events) {
  const gan = vencedoresRodada(G, ctx);
  G.etapa = 'fim';
  G.ganhadores = gan;
  G.bispoAlvo = null;
  G.bajulado = null;
  for (const p of gan) G.fichas[p] += 1;
  anotar(G, `${gan.map(q).join(' e ')} ${gan.length > 1 ? 'venceram' : 'venceu'} a rodada.`);
  if (G.bufao && gan.includes(G.bufao.alvo)) {
    G.fichas[G.bufao.de] += 1;
    anotar(G, `${q(G.bufao.de)} ganhou uma ficha pelo Bufão.`);
  }
  if (G.desempate) {
    if (gan.length === 1) G.vencedor = gan[0];
    else G.desempate = gan;
  } else {
    const l = noObjetivo(G, ctx);
    if (l.length === 1) G.vencedor = l[0];
    else if (l.length > 1) G.desempate = l;
  }
  // Quem venceu comeca a proxima (empate: sorteio).
  G.vez = random.Shuffle([...gan])[0] ?? G.vez;
  if (G.desempate && !G.desempate.includes(G.vez)) G.vez = G.desempate[0];
  events.endTurn({ next: G.vez });
}

function iniciarTurno(G: LoveState, p: string) {
  G.vez = p;
  G.etapa = 'jogar';
  G.protegido[p] = false;
  comprar(G, p);
}

/** Depois de resolver uma carta: encerra o jogo/rodada ou passa a vez. */
function avancar(G: LoveState, ctx: Ctx, random: Random, events: Events) {
  if (vitoriaImediata(G, ctx) && vivos(G, ctx).length > 1) { G.etapa = 'fim'; return; }
  if (vivos(G, ctx).length <= 1 || G.baralho.length === 0) { G.vencedor = null; fecharRodada(G, ctx, random, events); return; }
  const o = ctx.playOrder;
  let i = o.indexOf(G.vez);
  do { i = (i + 1) % o.length; } while (G.fora[o[i]]);
  iniciarTurno(G, o[i]);
  events.endTurn({ next: o[i] });
}

const jogar = ({ G, ctx, playerID: eu, random, events }: Ctxt, carta: CartaId, op: Opcoes = {}) => {
  if (G.etapa !== 'jogar' || eu !== G.vez) return INVALID_MOVE;
  const i = G.mao[eu].indexOf(carta);
  if (i < 0 || (condessaObrigatoria(G.mao[eu]) && carta !== 'condessa')) return INVALID_MOVE;
  const e = exigencia(G, ctx, eu, carta);
  const alvos = op.alvos ?? [];
  const obr = obrigatorio(G, e);
  if (alvos.length < e.min || alvos.length > e.max || new Set(alvos).size !== alvos.length) return INVALID_MOVE;
  if (alvos.some((a) => !e.alvos.includes(a)) || (obr && !alvos.includes(obr))) return INVALID_MOVE;
  if (e.numero && !numeros(ctx.numPlayers).includes(op.numero!)) return INVALID_MOVE;
  if (carta === 'cardeal' && alvos.length && !alvos.includes(op.ver!)) return INVALID_MOVE;

  G.mao[eu].splice(i, 1);
  G.descarte[eu].push(carta);
  G.bajulado = null;
  G.ultima = { n: ++G.seq, de: eu, carta, alvos: [...alvos] };
  const a = alvos[0];
  const dito = e.numero ? ` e disse ${op.numero}` : '';
  anotar(G, `${q(eu)} jogou ${nomeCarta(carta)}${alvos.length ? ` em ${alvos.map(q).join(' e ')}` : ''}${dito}.`);
  if (e.max === 0 && !['princesa', 'aia', 'condessa', 'comandante', 'conde', 'assassino'].includes(carta))
    anotar(G, 'Sem alvo possível: a carta não teve efeito.');

  if (carta === 'princesa') eliminar(G, eu);
  else if (carta === 'aia') G.protegido[eu] = true;
  else if (!alvos.length) { /* sem efeito */ }
  else if (carta === 'guarda') {
    if (G.mao[a][0] === 'assassino') {
      anotar(G, `${q(a)} revelou o Assassino!`);
      eliminar(G, eu);
      G.descarte[a].push(G.mao[a].pop()!);
      comprar(G, a);
    } else if (valor(G.mao[a][0]) === op.numero) eliminar(G, a);
    else anotar(G, 'Errou.');
  } else if (carta === 'padre') segredo(G, eu, a, G.mao[a][0], carta);
  else if (carta === 'baronesa') for (const p of alvos) segredo(G, eu, p, G.mao[p][0], carta);
  else if (carta === 'barao' || carta === 'rainha') {
    const meu = G.mao[eu][0];
    const dele = G.mao[a][0];
    segredo(G, eu, a, dele, carta);
    segredo(G, a, eu, meu, carta);
    const dif = valor(meu) - valor(dele);
    if (dif === 0) anotar(G, 'Empate: ninguém saiu.');
    else eliminar(G, (carta === 'barao') === dif < 0 ? eu : a);
  } else if (carta === 'rei') {
    [G.mao[eu], G.mao[a]] = [G.mao[a], G.mao[eu]];
    segredo(G, eu, a, G.mao[a][0], carta);
    segredo(G, a, eu, G.mao[eu][0], carta);
  } else if (carta === 'cardeal') {
    const b = alvos[1];
    [G.mao[a], G.mao[b]] = [G.mao[b], G.mao[a]];
    if (op.ver !== eu) segredo(G, eu, op.ver!, G.mao[op.ver!][0], carta);
  } else if (carta === 'principe') trocarMao(G, a);
  else if (carta === 'bajulador') G.bajulado = a;
  else if (carta === 'bufao') G.bufao = { de: eu, alvo: a };
  else if (carta === 'bispo') {
    if (valor(G.mao[a][0]) === op.numero) {
      G.fichas[eu] += 1;
      anotar(G, `Acertou! ${q(eu)} ganhou uma ficha.`);
      if (vitoriaImediata(G, ctx)) { G.etapa = 'fim'; return; }
      G.etapa = 'bispo';
      G.bispoAlvo = a;
      events.endTurn({ next: a });
      return;
    }
    anotar(G, 'Errou.');
  }
  avancar(G, ctx, random, events);
};

/** Alvo do Bispo decide se troca a carta revelada. */
const responderBispo = ({ G, ctx, playerID, random, events }: Ctxt, trocar: boolean) => {
  if (G.etapa !== 'bispo' || playerID !== G.bispoAlvo) return INVALID_MOVE;
  if (trocar) trocarMao(G, playerID);
  G.bispoAlvo = null;
  avancar(G, ctx, random, events);
};

function novaRodada(G: LoveState, ctx: Ctx, random: Random, inicio: string) {
  const n = ctx.numPlayers;
  const baralho: Id[] = [];
  for (const c of cartasDoBaralho(n)) for (let i = 0; i < copias(c, n); i++) baralho.push(c);
  G.baralho = random.Shuffle(baralho);
  G.queimada = G.baralho.pop()!;
  G.abertas = n === 2 ? G.baralho.splice(-3) : [];
  for (const p of ctx.playOrder) {
    G.fora[p] = !!G.desempate && !G.desempate.includes(p);
    G.mao[p] = G.fora[p] ? [] : [G.baralho.pop()!];
    G.descarte[p] = [];
    G.protegido[p] = false;
    G.segredos[p] = [];
  }
  G.bajulado = null;
  G.bufao = null;
  G.bispoAlvo = null;
  G.ganhadores = [];
  G.ultima = null;
  G.rodada += 1;
  anotar(G, `Rodada ${G.rodada}${G.desempate ? ' (desempate)' : ''}.`);
  iniciarTurno(G, inicio);
}

const continuar = ({ G, ctx, playerID, random }: Ctxt) => {
  if (G.etapa !== 'fim' || G.vencedor || playerID !== G.vez) return INVALID_MOVE;
  novaRodada(G, ctx, random, playerID);
};

const ocultar = (a: Id[]): Id[] => a.map(() => 'x');

export const LoveLetterGame: Game<LoveState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }) => {
    const G: LoveState = {
      baralho: [], queimada: null, abertas: [], mao: {}, descarte: {}, fichas: {}, fora: {}, protegido: {},
      bajulado: null, bufao: null, etapa: 'jogar', vez: ctx.playOrder[0], bispoAlvo: null, ganhadores: [],
      desempate: null, vencedor: null, rodada: 0, log: [], ultima: null, segredos: {}, seq: 0,
    };
    for (const p of ctx.playOrder) G.fichas[p] = 0;
    novaRodada(G, ctx, random as Random, ctx.playOrder[0]);
    return G;
  },

  // client: false -> os movimentos leem informacao oculta/sorteio, so o servidor calcula.
  moves: {
    jogar: { move: jogar as any, client: false },
    responderBispo: { move: responderBispo as any, client: false },
    continuar: { move: continuar as any, client: false },
  },

  endIf: ({ G }) => (G.vencedor ? { winner: G.vencedor, vencedores: [G.vencedor], pontos: G.fichas } : undefined),

  playerView: ({ G, playerID }) => {
    const mostrar = G.etapa === 'fim';
    const mao: Record<string, Id[]> = {};
    const segredos: Record<string, Segredo[]> = {};
    for (const p of Object.keys(G.mao)) {
      mao[p] = mostrar || p === playerID ? G.mao[p] : ocultar(G.mao[p]);
      segredos[p] = p === playerID ? G.segredos[p] : [];
    }
    return { ...G, mao, segredos, baralho: ocultar(G.baralho), queimada: G.queimada ? 'x' : null };
  },
};
