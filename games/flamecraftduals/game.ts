import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import {
  ANEL, CARTAS, CASAS, CENTRO, CORES, DUPLAS, FONTES, LISTA_MIMOS, MIMOS, TITULOS, VIZINHAS,
  cartaDe, encaixe, nomeFicha, tiposDe, type Cor, type Ficha, type Mimo,
} from './dados';

export const MAX_PILHA = 3;
export const MOEDAS = 3;

export interface Jogador { mao: string[]; moedas: number; feitas: string[]; guardado: Ficha | null }
export type Etapa = 'mimo' | 'puxar' | 'colocar' | 'ativar' | 'pontuar';
export interface Ativo { casa: number; opcoes: Cor[]; ferro: number | null; plantas: number[] }
/** O que precisa ser resolvido antes de qualquer outra jogada. */
export type Pendente =
  | { tipo: 'comprar'; n: number; motivo: 'moeda' | 'fagulha' | 'fagulha2' | 'repor' }
  | { tipo: 'devolver'; n: number }
  | { tipo: 'chafariz' };

export interface FcState {
  opc: { mimos: boolean; chafariz: boolean };
  /** Pilhas por casa; o último é o topo. */
  tab: Ficha[][];
  saco: Ficha[];
  reserva: Ficha[];
  baralho: string[];
  abertas: string[];
  mimos: Mimo[];
  jog: Record<string, Jogador>;
  chafariz: number | null;
  fontes: string[];
  fila: string[];
  etapa: Etapa;
  /** Fichas puxadas e ainda não colocadas. */
  mao: Ficha[];
  podeAtivar: boolean;
  ativo: Ativo | null;
  pend: Pendente | null;
  usouMoeda: boolean;
  /** Quantas cartas a moeda comprou (e voltam para o fundo). */
  volta: number;
  fezCarta: boolean;
  fezFonte: boolean;
  primeiro: string;
  /** Quem disparou o fim (última ficha do saco ou última carta). */
  gatilho: string | null;
  /** Última chance do adversário: só pontuar e gastar moeda. */
  final: boolean;
  turnos: number;
  log: string[];
  fim: { vencedores: string[]; pontos: Record<string, number>; solo?: { venceu: boolean; titulo: string } } | null;
}

export interface Opcoes { mimos?: boolean; chafariz?: boolean }
type Rand = { Die: (n: number) => number; Shuffle: <T>(a: T[]) => T[] };

const nomeP = (p: string) => `{${p}}`;
const anotar = (G: FcState, t: string) => { G.log.push(t); if (G.log.length > 30) G.log.shift(); };
export const solo = (G: FcState) => Object.keys(G.jog).length === 1;
export const tamanhoMao = (G: FcState) => (G.mimos.includes('trindade') ? 3 : 2);
export const topo = (G: FcState, c: number): Ficha | undefined => G.tab[c]?.[G.tab[c].length - 1];
const casaValida = (c: unknown): c is number => Number.isInteger(c) && (c as number) >= 0 && (c as number) < CASAS.length;
/** Casa onde ainda cabe uma ficha. */
export const livre = (G: FcState, c: unknown): c is number => casaValida(c) && c !== G.chafariz && G.tab[c].length < MAX_PILHA;

/** Tira uma ficha ao acaso; junta a reserva se o saco estiver vazio. */
function puxarFicha(G: FcState, random: Rand, quem: string): Ficha | null {
  if (!G.saco.length) { G.saco.push(...G.reserva); G.reserva = []; }
  if (!G.saco.length) return null;
  const [f] = G.saco.splice(random.Die(G.saco.length) - 1, 1);
  if (!G.saco.length && !G.gatilho) { G.gatilho = quem; anotar(G, 'O saco esvaziou: é o fim chegando!'); }
  return f;
}

function puxarCarta(G: FcState, quem: string): string | null {
  const id = G.baralho.shift() ?? null;
  if (id && !G.baralho.length && !G.gatilho) { G.gatilho = quem; anotar(G, 'Última carta do monte: é o fim chegando!'); }
  return id;
}

/** Há de onde comprar? */
const haCartas = (G: FcState) => G.baralho.length + G.abertas.length > 0;

/**
 * Compra n cartas. Com a Vidente e cartas abertas, para e deixa a escolha pendente (jogada `comprar`).
 * Sem ela, compra direto do monte e devolve os ids.
 */
function comprar(G: FcState, p: string, n: number, motivo: Extract<Pendente, { tipo: 'comprar' }>['motivo']): void {
  if (n <= 0) return void depoisDeComprar(G, p, motivo, null);
  if (G.abertas.length) { G.pend = { tipo: 'comprar', n, motivo }; return; }
  const id = puxarCarta(G, p);
  if (id === null) return void depoisDeComprar(G, p, motivo, null);
  G.jog[p].mao.push(id);
  if (n > 1) return comprar(G, p, n - 1, motivo);
  depoisDeComprar(G, p, motivo, id);
}

function depoisDeComprar(G: FcState, p: string, motivo: Extract<Pendente, { tipo: 'comprar' }>['motivo'], ultima: string | null) {
  G.pend = null;
  if (motivo === 'moeda') G.pend = { tipo: 'devolver', n: G.volta };
  // Fagulha: se a carta nova já fecha, pontua e compra outra (só uma vez).
  if (motivo === 'fagulha' && ultima && encaixe(G.tab, cartaDe(ultima))) {
    marcar(G, p, ultima);
    comprar(G, p, 1, 'fagulha2');
  }
}

function marcar(G: FcState, p: string, id: string) {
  const j = G.jog[p];
  j.mao.splice(j.mao.indexOf(id), 1);
  j.feitas.push(id);
  G.fezCarta = true;
  anotar(G, `${nomeP(p)} abriu ${cartaDe(id).nome} (+${cartaDe(id).pontos}).`);
}

/** Gasta a moeda do turno. Com o Prateado, cara devolve a moeda. */
function gastarMoeda(G: FcState, p: string, random: Rand) {
  G.usouMoeda = true;
  if (G.mimos.includes('prateado') && random.Die(2) === 1) return anotar(G, `${nomeP(p)} jogou a moeda: cara, ficou com ela.`);
  G.jog[p].moedas--;
}
const podeMoeda = (G: FcState, p: string) => !G.fim && !G.pend && !G.usouMoeda && G.etapa !== 'mimo' && G.jog[p]?.moedas > 0;

export function pontosDe(G: FcState, p: string) {
  const j = G.jog[p];
  const cartas = j.feitas.reduce((s, id) => s + cartaDe(id).pontos, 0);
  const moedas = G.mimos.includes('prateado') ? (j.moedas === 0 ? 3 : 0) : j.moedas;
  return { cartas, moedas, total: cartas + moedas };
}

function terminar(G: FcState, venceuSolo?: boolean) {
  const ids = Object.keys(G.jog);
  const pontos = Object.fromEntries(ids.map((p) => [p, pontosDe(G, p).total]));
  if (solo(G)) {
    G.fim = { vencedores: venceuSolo ? ids : [], pontos, solo: { venceu: !!venceuSolo, titulo: TITULOS.find(([min]) => pontos[ids[0]] >= min)![1] } };
    return;
  }
  const chave = (p: string) => pontos[p] * 1000 + G.jog[p].feitas.length;
  const melhor = Math.max(...ids.map(chave));
  G.fim = { vencedores: ids.filter((p) => chave(p) === melhor), pontos };
}

/** Prepara o começo do turno de `p`. */
function abrirTurno(G: FcState, p: string) {
  Object.assign(G, { mao: [], podeAtivar: true, ativo: null, pend: null, usouMoeda: false, fezCarta: false, fezFonte: false });
  G.turnos++;
  const j = G.jog[p];
  if (G.final) { G.etapa = 'pontuar'; return; }
  if (j.guardado) { G.mao = [j.guardado]; j.guardado = null; G.etapa = 'colocar'; return; }
  G.etapa = 'puxar';
}

/** Depois da ficha colocada (ou do poder usado). */
function irPontuar(G: FcState) { G.etapa = 'pontuar'; G.ativo = null; G.mao = []; }

function colocarFicha(G: FcState, p: string, casa: number, f: Ficha) {
  G.tab[casa].push(f);
  anotar(G, `${nomeP(p)} colocou ${nomeFicha(f)}.`);
  const opcoes = tiposDe(f);
  if (G.podeAtivar && opcoes.length) { G.etapa = 'ativar'; G.ativo = { casa, opcoes, ferro: null, plantas: opcoes.includes('planta') ? [casa] : [] }; G.mao = []; return; }
  irPontuar(G);
}

/** O jogador pode usar o poder `c` agora? (Ferro começado não troca de poder.) */
const podePoder = (G: FcState, c: Cor) => !G.fim && !G.pend && G.etapa === 'ativar' && !!G.ativo?.opcoes.includes(c) && (G.ativo.ferro === null || c === 'ferro');

function mover(G: FcState, de: number, para: number) { G.tab[para].push(G.tab[de].pop()!); }

/** Começa o jogo de verdade, depois dos mimos escolhidos. */
function preparar(G: FcState, random: Rand) {
  if (G.mimos.includes('chamego')) G.saco.push('chamego');
  if (G.mimos.includes('trindade')) for (const j of Object.values(G.jog)) j.mao.push(G.baralho.shift()!);
  if (G.mimos.includes('vidente')) G.abertas = G.baralho.splice(0, 2);
}

/** Cada um puxa uma ficha; a mais alta na tabela começa (dupla vale o maior ícone e desempata). */
function sortearPrimeiro(saco: Ficha[], ids: readonly string[], random: Rand): string {
  const forca = (f: Ficha) => Math.max(...tiposDe(f).map((c) => CORES.length - CORES.indexOf(c))) + (tiposDe(f).length > 1 ? 0.5 : 0);
  for (let i = 0; i < 100; i++) {
    const [a, b] = random.Shuffle([...saco]);
    if (forca(a) !== forca(b)) return ids[forca(a) > forca(b) ? 0 : 1];
  }
  return ids[0];
}

export const FcGame: Game<FcState, Record<string, unknown>, Opcoes> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  setup: ({ ctx, random }, opc) => {
    const sozinho = ctx.numPlayers === 1;
    const mimos = !sozinho && opc?.mimos === true;
    const chafariz = sozinho || opc?.chafariz === true;
    // 6 de cada: 1 começa no tabuleiro, 1 fica na reserva, e o chafariz tira mais 1.
    const avulsas = CORES.flatMap((c) => Array<Ficha>(chafariz ? 3 : 4).fill(c));
    const saco = [...avulsas, ...DUPLAS];
    const tab: Ficha[][] = CASAS.map(() => []);
    random.Shuffle([...CORES]).forEach((c, i) => { tab[ANEL[i]] = [c]; });
    const baralho = random.Shuffle(CARTAS.map((c) => c.id));
    const jog = Object.fromEntries(ctx.playOrder.map((p) => [p, { mao: baralho.splice(0, 2), moedas: MOEDAS, feitas: [], guardado: null } as Jogador]));
    const fontes = sozinho ? random.Shuffle(FONTES.map((c) => c.id)) : chafariz ? FONTES.map((c) => c.id) : [];
    const primeiro = sozinho ? ctx.playOrder[0] : sortearPrimeiro(saco, ctx.playOrder, random);
    return {
      opc: { mimos, chafariz }, tab, saco, reserva: [...CORES], baralho, abertas: [], mimos: [], jog,
      chafariz: sozinho ? CENTRO : null, fontes: sozinho ? fontes.slice(0, 1) : fontes, fila: sozinho ? fontes.slice(1) : [],
      etapa: mimos ? 'mimo' : 'puxar', mao: [], podeAtivar: true, ativo: null, pend: null, usouMoeda: false, volta: 0, fezCarta: false, fezFonte: false,
      primeiro, gatilho: null, final: false, turnos: 0, log: [`${nomeP(primeiro)} começa.`], fim: null,
    };
  },
  turn: {
    order: {
      first: ({ G, ctx }) => ctx.playOrder.indexOf(G.primeiro),
      next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers,
    },
  },
  moves: {
    escolherMimo: {
      client: false,
      move: ({ G, ctx, events, random }, id: unknown) => {
        if (G.fim || G.etapa !== 'mimo' || !LISTA_MIMOS.includes(id as Mimo) || G.mimos.includes(id as Mimo)) return INVALID_MOVE;
        G.mimos.push(id as Mimo);
        anotar(G, `${nomeP(ctx.currentPlayer)} escolheu o mimo ${MIMOS[id as Mimo].nome}.`);
        if (G.mimos.length === ctx.numPlayers) { preparar(G, random); G.etapa = 'puxar'; }
        events.endTurn();
      },
    },
    puxar: {
      client: false,
      move: ({ G, ctx, random }) => {
        if (G.fim || G.pend || G.etapa !== 'puxar') return INVALID_MOVE;
        const f = puxarFicha(G, random, ctx.currentPlayer);
        if (!f) return void irPontuar(G);
        G.mao = [f];
        G.podeAtivar = true;
        G.etapa = 'colocar';
      },
    },
    colocar: ({ G, ctx }, i: unknown, casa: unknown) => {
      const f = G.mao[i as number];
      if (G.fim || G.pend || G.etapa !== 'colocar' || !f || !livre(G, casa)) return INVALID_MOVE;
      G.saco.push(...G.mao.filter((_, k) => k !== i));
      colocarFicha(G, ctx.currentPlayer, casa, f);
    },
    // Poderes (o dragão duplo escolhe um dos dois).
    pao: {
      client: false,
      move: ({ G, ctx, random }) => {
        if (!podePoder(G, 'pao')) return INVALID_MOVE;
        const f = puxarFicha(G, random, ctx.currentPlayer);
        if (!f) return void irPontuar(G);
        Object.assign(G, { mao: [f], podeAtivar: true, ativo: null, etapa: 'colocar' });
      },
    },
    cristal: {
      client: false,
      move: ({ G, ctx, random }) => {
        if (!podePoder(G, 'cristal')) return INVALID_MOVE;
        const fichas: Ficha[] = [];
        for (let i = 0; i < 3; i++) { const f = puxarFicha(G, random, ctx.currentPlayer); if (f) fichas.push(f); }
        if (!fichas.length) return void irPontuar(G);
        Object.assign(G, { mao: fichas, podeAtivar: false, ativo: null, etapa: 'colocar' });
      },
    },
    carne: ({ G }, de: unknown, para: unknown) => {
      if (!podePoder(G, 'carne') || !casaValida(de) || !VIZINHAS[G.ativo!.casa].includes(de) || !topo(G, de) || de === para || !livre(G, para)) return INVALID_MOVE;
      mover(G, de, para);
      irPontuar(G);
    },
    ferro: ({ G }, de: unknown, para: unknown) => {
      // O segundo movimento é de outra ficha: não pode tirar de onde a primeira caiu.
      if (!podePoder(G, 'ferro') || !casaValida(de) || !VIZINHAS[G.ativo!.casa].includes(de) || de === G.ativo!.ferro || !topo(G, de) || !livre(G, para) || !VIZINHAS[de].includes(para)) return INVALID_MOVE;
      mover(G, de, para);
      if (G.ativo!.ferro !== null) return void irPontuar(G);
      G.ativo!.ferro = para;
    },
    pocao: ({ G }, a: unknown, b: unknown) => {
      if (!podePoder(G, 'pocao') || !casaValida(a) || !casaValida(b) || a === b || !topo(G, a) || !topo(G, b)) return INVALID_MOVE;
      const x = G.tab[a].pop()!, y = G.tab[b].pop()!;
      G.tab[a].push(y);
      G.tab[b].push(x);
      irPontuar(G);
    },
    planta: ({ G }, casa: unknown) => {
      if (!podePoder(G, 'planta') || !casaValida(casa) || !VIZINHAS[G.ativo!.casa].includes(casa) || G.ativo!.plantas.includes(casa)) return INVALID_MOVE;
      const f = topo(G, casa), opcoes = f ? tiposDe(f) : [];
      if (!opcoes.length) return INVALID_MOVE;
      // Quem já foi usado como Broto na corrente não repete.
      G.ativo = { casa, opcoes, ferro: null, plantas: opcoes.includes('planta') ? [...G.ativo!.plantas, casa] : G.ativo!.plantas };
    },
    pular: ({ G }) => {
      if (G.fim || G.pend || G.etapa !== 'ativar') return INVALID_MOVE;
      irPontuar(G);
    },
    // Moeda (uma vez por turno, a qualquer momento).
    gastar: {
      client: false,
      move: ({ G, ctx, random }) => {
        const p = ctx.currentPlayer;
        if (!podeMoeda(G, p) || !haCartas(G)) return INVALID_MOVE;
        gastarMoeda(G, p, random);
        G.volta = Math.min(2, G.baralho.length + G.abertas.length);
        comprar(G, p, G.volta, 'moeda');
      },
    },
    fagulha: {
      client: false,
      move: ({ G, ctx, random }) => {
        const p = ctx.currentPlayer;
        if (!G.mimos.includes('fagulha') || !podeMoeda(G, p) || !haCartas(G)) return INVALID_MOVE;
        gastarMoeda(G, p, random);
        comprar(G, p, 1, 'fagulha');
      },
    },
    joia: {
      client: false,
      move: ({ G, ctx, random }, i: unknown, ficha: unknown) => {
        const p = ctx.currentPlayer, atual = G.mao[i as number], k = G.saco.indexOf(ficha as Ficha);
        if (!G.mimos.includes('joia') || !podeMoeda(G, p) || G.etapa !== 'colocar' || !atual || k < 0) return INVALID_MOVE;
        gastarMoeda(G, p, random);
        G.saco.splice(k, 1, atual);
        G.mao[i as number] = ficha as Ficha;
      },
    },
    alfaiate: {
      client: false,
      move: ({ G, ctx, random }) => {
        const p = ctx.currentPlayer;
        if (!G.mimos.includes('alfaiate') || !podeMoeda(G, p) || G.etapa !== 'colocar' || !(G.saco.length + G.reserva.length)) return INVALID_MOVE;
        gastarMoeda(G, p, random);
        G.mao.push(puxarFicha(G, random, p)!);
      },
    },
    floreio: {
      client: false,
      move: ({ G, ctx, random }, de: unknown, para: unknown) => {
        const p = ctx.currentPlayer;
        if (!G.mimos.includes('floreio') || !podeMoeda(G, p) || G.etapa !== 'pontuar' || !casaValida(de) || !topo(G, de) || !livre(G, para) || !VIZINHAS[de].includes(para)) return INVALID_MOVE;
        gastarMoeda(G, p, random);
        mover(G, de, para);
      },
    },
    /** Vidente: de onde vem a carta (-1 = monte, 0 ou 1 = aberta). */
    comprar: {
      client: false,
      move: ({ G, ctx, events, random }, fonte: unknown) => {
        const p = ctx.currentPlayer, pend = G.pend;
        if (G.fim || pend?.tipo !== 'comprar') return INVALID_MOVE;
        let id: string | null;
        if (fonte === -1) id = puxarCarta(G, p);
        else id = typeof fonte === 'number' && G.abertas[fonte] ? G.abertas.splice(fonte, 1)[0] : null;
        if (!id) return INVALID_MOVE;
        G.jog[p].mao.push(id);
        if (pend.n > 1 && haCartas(G)) { pend.n--; return; }
        depoisDeComprar(G, p, pend.motivo, id);
        if (pend.motivo === 'repor') fecharTurno(G, ctx, events);
      },
    },
    devolver: {
      // Os ids são cartas da mão: não vão para o histórico do adversário.
      redact: true,
      client: false,
      move: ({ G, ctx }, ids: unknown) => {
        const p = ctx.currentPlayer, j = G.jog[p], pend = G.pend;
        if (G.fim || pend?.tipo !== 'devolver' || !Array.isArray(ids) || ids.length !== pend.n || new Set(ids).size !== ids.length || !ids.every((id) => j.mao.includes(id))) return INVALID_MOVE;
        for (const id of ids as string[]) { j.mao.splice(j.mao.indexOf(id), 1); G.baralho.push(id); }
        G.pend = null;
      },
    },
    pontuar: ({ G, ctx }, id: unknown) => {
      const p = ctx.currentPlayer;
      if (G.fim || G.pend || G.etapa !== 'pontuar' || !G.jog[p].mao.includes(id as string) || !encaixe(G.tab, cartaDe(id as string))) return INVALID_MOVE;
      marcar(G, p, id as string);
    },
    reivindicar: ({ G, ctx }, id: unknown) => {
      const p = ctx.currentPlayer;
      if (G.fim || G.pend || G.etapa !== 'pontuar' || G.fezFonte || !G.fontes.includes(id as string) || !encaixe(G.tab, cartaDe(id as string))) return INVALID_MOVE;
      G.fontes.splice(G.fontes.indexOf(id as string), 1);
      G.jog[p].feitas.push(id as string);
      G.fezCarta = G.fezFonte = true;
      anotar(G, `${nomeP(p)} ganhou o ${cartaDe(id as string).nome} (+${cartaDe(id as string).pontos}).`);
      G.pend = { tipo: 'chafariz' };
    },
    /** Leva a miniatura; numa pilha, o jogador guarda uma ficha (índice `manter`) para o próximo turno. */
    moverChafariz: {
      // No solo revela a próxima carta, que o navegador não conhece.
      client: false,
      move: ({ G, ctx }, casa: unknown, manter: unknown) => {
        if (G.fim || G.pend?.tipo !== 'chafariz' || !casaValida(casa) || casa === G.chafariz) return INVALID_MOVE;
        const pilha = G.tab[casa];
        if (pilha.length) {
          const i = pilha.length === 1 ? 0 : (manter as number);
          if (!pilha[i]) return INVALID_MOVE;
          G.jog[ctx.currentPlayer].guardado = pilha[i];
          G.saco.push(...pilha.filter((_, k) => k !== i));
          G.tab[casa] = [];
        }
        G.chafariz = casa;
        G.pend = null;
        // Solo: chafariz completo revela o próximo.
        if (solo(G) && !G.fontes.length && G.fila.length) G.fontes.push(G.fila.shift()!);
      },
    },
    encerrar: {
      client: false,
      move: ({ G, ctx, events, random }) => {
        const p = ctx.currentPlayer, j = G.jog[p];
        if (G.fim || G.pend || G.etapa !== 'pontuar') return INVALID_MOVE;
        if (solo(G)) {
          if (!G.fontes.length && !G.fila.length) return void terminar(G, true);
          // Sem carta no turno, custa 1 moeda continuar.
          if (!G.fezCarta) {
            if (!j.moedas) { anotar(G, 'Nada feito e sem moedas: fim.'); return void terminar(G, false); }
            j.moedas--;
          }
        }
        if (G.final) return void terminar(G);
        const falta = tamanhoMao(G) - j.mao.length;
        if (falta > 0 && haCartas(G)) comprar(G, p, falta, 'repor');
        if (G.pend) return; // Vidente escolhendo: o turno fecha na jogada `comprar`.
        fecharTurno(G, ctx, events);
      },
    },
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    baralho: G.baralho.map(() => ''),
    fila: G.fila.map(() => ''),
    jog: Object.fromEntries(Object.entries(G.jog).map(([p, j]) => [p, p === playerID ? j : { ...j, mao: j.mao.map(() => '') }])),
  }),
  endIf: ({ G }) => G.fim ?? undefined,
};

/** Depois da reposição da mão: repõe as vitrines, confere o fim e passa a vez. */
function fecharTurno(G: FcState, ctx: { currentPlayer: string; playOrder: string[]; playOrderPos: number; numPlayers: number }, events: { endTurn: () => void }) {
  const p = ctx.currentPlayer;
  if (G.mimos.includes('vidente')) while (G.abertas.length < 2 && G.baralho.length) G.abertas.push(puxarCarta(G, p)!);
  if (solo(G)) {
    // O monte ou o saco acabando encerra o desafio.
    if (G.gatilho) return void terminar(G, false);
    abrirTurno(G, p);
  } else {
    if (G.gatilho === p) { G.final = true; anotar(G, 'Última chance de pontuar para o adversário.'); }
    abrirTurno(G, ctx.playOrder[(ctx.playOrderPos + 1) % ctx.numPlayers]);
  }
  events.endTurn();
}
