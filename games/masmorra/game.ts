import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, hora, livre, type ComRelogio } from '../festa';
import {
  ACOES, BARALHOS, BARALHO_PORTAS, CHEFES, CORES, DESAFIOS, EVENTOS, MINIS, PORTAS, TAMANHO_MAO,
  ehRecurso, heroi, type Cor,
} from './dados';
import { meta } from './meta';

export const DURACAO = 5 * 60 * 1000;
export const T_EVENTO = 5000;

export interface Carta { id: number; k: string }
export interface Jogador {
  heroi: string | null;
  /** Segundo baralho (só com 2 jogadores). */
  segundo: Cor | null;
  mao: Carta[];
  monte: Carta[];
  descarte: Carta[];
  /** Tamanhos, para a visão de quem não pode ver as cartas. */
  nMao: number;
  nMonte: number;
  nDescarte: number;
}
export type Atual = { tipo: 'porta' | 'mini' | 'evento' | 'chefe'; id: string };
export type Fase = 'espera' | 'jogo' | 'vitoria' | 'derrota' | 'fim';
export interface MasmorraState extends ComRelogio {
  fase: Fase;
  chefe: number;
  jogadores: Record<string, Jogador>;
  masmorra: Atual[];
  restam: number;
  total: number;
  atual: Atual | null;
  /** Sobe a cada carta virada: jogada atrasada não vale na carta seguinte. */
  n: number;
  mesa: { p: string; c: Carta }[];
  /** Relógio parado: quanto falta (ms). */
  parado: number | null;
  eventoAte: number | null;
  /** Quem já usou a habilidade nesta parada do relógio. */
  usou: string[];
  log: string[];
  motivo: string;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: MasmorraState; ctx: Ctx; playerID: string; random: Random };

const nome = (p: string) => `{${p}}`;
function anotar(G: MasmorraState, t: string) { G.log.push(t); if (G.log.length > 30) G.log.shift(); }

export const simbolosDe = (a: Atual | null, chefe: number) =>
  !a ? '' : a.tipo === 'porta' ? PORTAS[a.id].simbolos : a.tipo === 'mini' ? MINIS[a.id].simbolos : a.tipo === 'chefe' ? CHEFES[chefe].simbolos : '';

/** O que ainda falta cobrir depois das cartas na mesa (curingas já descontados, do primeiro ao último). */
export function falta(simbolos: string, mesa: { c: Carta }[]): string[] {
  const resta = simbolos.split('');
  let curingas = 0;
  for (const { c } of mesa) {
    if (c.k === 'curinga') { curingas++; continue; }
    const vale = c.k === 'bomba' ? 'efsdp' : ehRecurso(c.k) ? c.k : '';
    for (const s of vale) { const i = resta.indexOf(s); if (i >= 0) resta.splice(i, 1); }
  }
  return resta.slice(curingas);
}

/** A carta pode ser jogada agora? (usado pelo tabuleiro para apagar o que não serve) */
export function podeJogar(G: Pick<MasmorraState, 'atual' | 'mesa' | 'chefe'>, k: string): boolean {
  const a = G.atual;
  if (!a) return false;
  if (k === 'granada') return true;
  if (k === 'cancelar') return a.tipo === 'evento';
  const acao = ACOES[k];
  if (acao?.derrota) return a.tipo === 'porta' && PORTAS[a.id].tipo === acao.derrota;
  if (ehRecurso(k) || k === 'bomba' || k === 'curinga') {
    if (a.tipo === 'evento') return false;
    if (a.tipo !== 'chefe') return true;
    // No chefe, só o que ainda ajuda.
    const s = simbolosDe(a, G.chefe);
    return falta(s, [...G.mesa, { c: { id: -1, k } }]).length < falta(s, G.mesa).length;
  }
  return true;
}

function comprar(j: Jogador, n: number) { while (n-- > 0 && j.monte.length) j.mao.push(j.monte.pop()!); }
function repor(G: MasmorraState, ctx: Ctx, p: string) { const j = G.jogadores[p]; comprar(j, TAMANHO_MAO[ctx.numPlayers] - j.mao.length); }
function recuperar(j: Jogador, n: number) { while (n-- > 0 && j.descarte.length) j.mao.push(j.descarte.pop()!); }

function correr(G: MasmorraState) {
  if (G.parado === null) return;
  G.fim = Date.now() + G.parado;
  G.parado = null;
  G.usou = [];
}
function parar(G: MasmorraState) {
  if (G.parado !== null) return;
  G.parado = Math.max(0, (G.fim ?? Date.now()) - Date.now());
  G.fim = null;
  G.usou = [];
}
function encerrar(G: MasmorraState, fase: Fase, motivo: string) {
  G.fase = fase;
  G.motivo = motivo;
  G.fim = null;
  G.parado = null;
  G.eventoAte = null;
}

function virar(G: MasmorraState) {
  G.mesa = [];
  G.n += 1;
  G.atual = G.masmorra.pop() ?? { tipo: 'chefe', id: String(G.chefe + 1) };
  G.restam = G.masmorra.length;
  G.eventoAte = G.atual.tipo === 'evento' ? Date.now() + T_EVENTO : null;
}
function derrubar(G: MasmorraState) {
  if (G.atual?.tipo !== 'chefe') return virar(G);
  G.mesa = [];
  if (G.chefe === CHEFES.length - 1) encerrar(G, 'fim', 'A masmorra inteira foi vencida!');
  else encerrar(G, 'vitoria', `${CHEFES[G.chefe].nome} caiu!`);
}
/** Depois de qualquer jogada: carta coberta cai; sem cartas em lugar nenhum, acabou. */
function conferir(G: MasmorraState) {
  if (G.fase !== 'jogo') return;
  const s = simbolosDe(G.atual, G.chefe);
  if (s && !falta(s, G.mesa).length) derrubar(G);
  if (G.fase === 'jogo' && Object.values(G.jogadores).every((j) => !j.mao.length && !j.monte.length)) encerrar(G, 'derrota', 'Acabaram as cartas de todos.');
}
/** Relógio estourado: a jogada que chegou depois não vale. */
function estourou(G: MasmorraState) {
  if (G.fase !== 'jogo' || !acabou(G)) return false;
  encerrar(G, 'derrota', 'O tempo acabou.');
  return true;
}

function descartar(j: Jogador, random: Random, n: number) {
  const ids = random.Shuffle(j.mao.map((c) => c.id)).slice(0, n);
  j.descarte.push(...j.mao.filter((c) => ids.includes(c.id)));
  j.mao = j.mao.filter((c) => !ids.includes(c.id));
}

function comecar({ G, ctx, random }: C) {
  if (G.fase !== 'espera') return INVALID_MOVE;
  const js = ctx.playOrder.map((p) => G.jogadores[p]);
  if (js.some((j) => !j.heroi)) return INVALID_MOVE;
  const usadas = js.flatMap((j) => [heroi(j.heroi)!.cor, ...(j.segundo ? [j.segundo] : [])]);
  let id = 0;
  for (const p of ctx.playOrder) {
    const j = G.jogadores[p];
    const cores: Cor[] = [heroi(j.heroi)!.cor];
    if (ctx.numPlayers === 2) {
      if (!j.segundo) { j.segundo = random.Shuffle(CORES.filter((c) => !usadas.includes(c)))[0]; usadas.push(j.segundo); }
      cores.push(j.segundo);
    }
    const tipos = cores.flatMap((c) => Object.entries(BARALHOS[c]).flatMap(([k, n]) => Array<string>(n).fill(k)));
    j.monte = random.Shuffle(tipos).map((k) => ({ id: ++id, k }));
    j.mao = [];
    j.descarte = [];
    repor(G, ctx, p);
  }
  const portas: Atual[] = random.Shuffle([...BARALHO_PORTAS]).slice(0, CHEFES[G.chefe].portas).map((i) => ({ tipo: 'porta', id: i }));
  const desafios: Atual[] = random.Shuffle([...DESAFIOS]).slice(0, ctx.numPlayers * 2).map((i) => ({ tipo: i in MINIS ? 'mini' : 'evento', id: i }));
  G.masmorra = random.Shuffle([...portas, ...desafios]);
  G.total = G.masmorra.length;
  G.fase = 'jogo';
  G.motivo = '';
  G.log = [];
  G.usou = [];
  G.parado = null;
  G.fim = Date.now() + DURACAO;
  virar(G);
}

const existe = (G: MasmorraState, p: unknown): p is string => typeof p === 'string' && Object.hasOwn(G.jogadores, p);

function jogar({ G, ctx, playerID, random }: C, carta: unknown, n: unknown, alvos?: unknown) {
  if (G.fase !== 'jogo') return INVALID_MOVE;
  if (estourou(G)) return;
  const j = G.jogadores[playerID];
  const c = j.mao.find((x) => x.id === carta);
  if (!c || n !== G.n || !podeJogar(G, c.k)) return INVALID_MOVE;
  const acao = ACOES[c.k];
  const a = Array.isArray(alvos) ? alvos : [];
  if (acao?.alvo) {
    const quantos = acao.alvo === 'dois' ? 2 : 1;
    if (a.length !== quantos || !a.every((p) => existe(G, p)) || new Set(a).size !== quantos || (acao.alvo === 'outro' && a[0] === playerID)) return INVALID_MOVE;
  }
  correr(G);
  j.mao = j.mao.filter((x) => x !== c);
  anotar(G, `${nome(playerID)} jogou ${acao?.nome ?? [...c.k].map((s) => ({ e: '⚔', f: '➶', s: '⤴', d: '🛡', p: '📜' })[s]).join('')}`);
  if (ehRecurso(c.k) || c.k === 'bomba' || c.k === 'curinga') G.mesa.push({ p: playerID, c });
  else if (acao.derrota || c.k === 'granada' || c.k === 'cancelar') derrubar(G);
  else if (c.k === 'escudo-divino') { parar(G); for (const p of ctx.playOrder) if (p !== playerID) comprar(G.jogadores[p], 1); comprar(j, 1); }
  else if (c.k === 'cura') { const t = G.jogadores[a[0] as string]; t.monte = random.Shuffle([...t.monte, ...t.descarte]); t.descarte = []; repor(G, ctx, a[0] as string); }
  else if (c.k === 'pocao') for (const p of ctx.playOrder) recuperar(G.jogadores[p], 3);
  else if (c.k === 'furia') for (const p of a as string[]) comprar(G.jogadores[p], 3);
  else if (c.k === 'ervas') recuperar(G.jogadores[a[0] as string], 4);
  else if (c.k === 'doar') { G.jogadores[a[0] as string].mao.push(...j.mao); j.mao = []; }
  else if (c.k === 'roubar') { const t = a[0] as string; j.mao.push(...G.jogadores[t].mao); G.jogadores[t].mao = []; repor(G, ctx, t); }
  repor(G, ctx, playerID);
  conferir(G);
}

function habilidade({ G, ctx, playerID }: C, ids: unknown, n: unknown, alvo?: unknown) {
  if (G.fase !== 'jogo') return INVALID_MOVE;
  if (estourou(G)) return;
  const j = G.jogadores[playerID];
  const h = heroi(j.heroi)!;
  if (n !== G.n || !Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3 || !ids.every((i) => j.mao.some((c) => c.id === i))) return INVALID_MOVE;
  if (G.parado !== null && G.usou.includes(playerID)) return INVALID_MOVE;
  const derrota = h.hab === 'monstro' || h.hab === 'obstaculo' || h.hab === 'pessoa';
  if (derrota && !(G.atual?.tipo === 'porta' && PORTAS[G.atual.id].tipo === h.hab)) return INVALID_MOVE;
  if (h.hab === 'dar4' && (!existe(G, alvo) || alvo === playerID)) return INVALID_MOVE;
  if (h.hab === 'recuperar3' && !existe(G, alvo)) return INVALID_MOVE;
  j.descarte.push(...j.mao.filter((c) => ids.includes(c.id)));
  j.mao = j.mao.filter((c) => !ids.includes(c.id));
  anotar(G, `${nome(playerID)} usou a habilidade de ${h.nome}`);
  if (h.hab === 'parar') parar(G);
  if (G.parado !== null) G.usou.push(playerID);
  if (derrota) derrubar(G);
  else if (h.hab === 'dar4') comprar(G.jogadores[alvo as string], 4);
  else if (h.hab === 'recuperar3') recuperar(G.jogadores[alvo as string], 3);
  else if (h.hab === 'todos1') for (const p of ctx.playOrder) comprar(G.jogadores[p], 1);
  repor(G, ctx, playerID);
  conferir(G);
}

/** O evento acontece depois do prazo para cancelar. */
function resolver({ G, ctx, random }: C, n: unknown) {
  if (G.fase !== 'jogo' || n !== G.n || G.atual?.tipo !== 'evento') return INVALID_MOVE;
  if (estourou(G)) return;
  if (Date.now() < (G.eventoAte ?? 0)) return INVALID_MOVE;
  const id = G.atual.id;
  const maior = Math.max(...Object.values(G.jogadores).map((j) => j.mao.length));
  for (const p of ctx.playOrder) {
    const j = G.jogadores[p];
    const quantas = id === 'doenca' ? j.mao.length : id === 'desabamento' ? 3 : id === 'ladroes' ? 1 : j.mao.length === maior ? j.mao.length : 0;
    if (!quantas) continue;
    descartar(j, random, quantas);
    repor(G, ctx, p);
  }
  anotar(G, `Evento: ${EVENTOS[id].nome}`);
  virar(G);
  conferir(G);
}

export const MasmorraGame: Game<MasmorraState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }) => ({
    fase: 'espera', chefe: 0, masmorra: [], restam: 0, total: 0, atual: null, n: 0, mesa: [], parado: null, eventoAte: null, usou: [], log: [], motivo: '', fim: null,
    jogadores: Object.fromEntries(ctx.playOrder.map((p) => [p, { heroi: null, segundo: null, mao: [], monte: [], descarte: [], nMao: 0, nMonte: 0, nDescarte: 0 }])),
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => {
    // No navegador a visão roda de novo sobre o já filtrado: aí não há o que mudar.
    if (G.agora !== undefined) return G;
    return {
      ...G,
      agora: hora(G),
      masmorra: [],
      jogadores: Object.fromEntries(Object.entries(G.jogadores).map(([p, j]) => [p, {
        ...j,
        nMao: j.mao.length, nMonte: j.monte.length, nDescarte: j.descarte.length,
        mao: p === playerID ? j.mao : [], monte: [], descarte: p === playerID ? j.descarte : [],
      }])),
    };
  },
  moves: {
    escolher: livre(({ G, ctx, playerID }: C, id: unknown) => {
      const h = heroi(id as string);
      if (G.fase !== 'espera' || !h) return INVALID_MOVE;
      // Um baralho por cor na mesa.
      if (ctx.playOrder.some((p) => p !== playerID && (heroi(G.jogadores[p].heroi)?.cor === h.cor || G.jogadores[p].segundo === h.cor))) return INVALID_MOVE;
      const j = G.jogadores[playerID];
      j.heroi = h.id;
      if (j.segundo === h.cor) j.segundo = null;
    }),
    segundo: livre(({ G, ctx, playerID }: C, cor: unknown) => {
      if (G.fase !== 'espera' || ctx.numPlayers !== 2 || !CORES.includes(cor as Cor)) return INVALID_MOVE;
      if (ctx.playOrder.some((p) => heroi(G.jogadores[p].heroi)?.cor === cor || (p !== playerID && G.jogadores[p].segundo === cor))) return INVALID_MOVE;
      G.jogadores[playerID].segundo = cor as Cor;
    }),
    comecar: livre(comecar),
    jogar: livre(jogar),
    habilidade: livre(habilidade),
    resolver: livre(resolver),
    tempo: livre(({ G }: C) => { if (!estourou(G)) return INVALID_MOVE; }),
    /** Depois de vencer vai ao próximo chefe; depois de perder, tenta de novo. */
    seguir: livre(({ G }: C) => {
      if (G.fase !== 'vitoria' && G.fase !== 'derrota') return INVALID_MOVE;
      if (G.fase === 'vitoria') G.chefe += 1;
      G.fase = 'espera';
      G.atual = null;
      G.mesa = [];
      for (const j of Object.values(G.jogadores)) Object.assign(j, { segundo: null, mao: [], monte: [], descarte: [], nMao: 0, nMonte: 0, nDescarte: 0 });
    }),
  },
  endIf: ({ G, ctx }) => (G.fase === 'fim' ? { vencedores: [...ctx.playOrder] } : undefined),
};
