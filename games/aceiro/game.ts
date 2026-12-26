import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { BRASILIA, CIDADES, VIZINHAS } from './mapa';
import { meta } from './meta';

export const ACOES = 4, MAO = 7, CONJUNTO = 4, FOCOS = 18, SURTOS = 7, BASES = 5, ESTIAGENS = 4, COPIAS = 2;
/** Carta de Estiagem no baralho das equipes (as outras são o índice da cidade). */
export const ESTIAGEM = CIDADES.length;
export const RITMO = [2, 2, 2, 3, 3];
export const INICIAL: Record<number, number> = { 2: 4, 3: 3, 4: 2 };
export const PAPEIS = [
  { nome: 'Brigadista', faz: 'Uma ação apaga todos os focos de uma cor na cidade.' },
  { nome: 'Bióloga', faz: 'Contém uma frente com 3 cartas em vez de 4.' },
  { nome: 'Piloto', faz: 'Anda até 2 cidades com uma só ação.' },
  { nome: 'Radialista', faz: 'Na mesma cidade, dá ou recebe dela qualquer carta.' },
  { nome: 'Engenheira', faz: 'Abre base sem gastar carta.' },
];
const BRIGADISTA = 0, BIOLOGA = 1, PILOTO = 2, RADIALISTA = 3, ENGENHEIRA = 4;

export interface AceiroState {
  /** No navegador, os dois baralhos viram -1 (só o tamanho). */
  baralho: number[];
  descarte: number[];
  fogo: number[];
  queimadas: number[];
  maos: Record<string, number[]>;
  papeis: Record<string, number>;
  onde: Record<string, number>;
  /** focos[cidade][frente] */
  focos: number[][];
  reserva: number[];
  bases: number[];
  contidas: boolean[];
  surtos: number;
  estiagens: number;
  acoes: number;
  fase: 'acoes' | 'descartar';
  aviso: { p: string; texto: string; n: number };
  fim: { vitoria: boolean; motivo: string } | null;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: AceiroState; ctx: Ctx; random: Random; events: { endTurn: () => void } };

const inteiro = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
const avisar = (G: AceiroState, p: string, texto: string) => { G.aviso = { p, texto, n: G.aviso.n + 1 }; };
const perder = (G: AceiroState, motivo: string) => { G.fim ??= { vitoria: false, motivo }; };

export const extinta = (G: AceiroState, f: number) => G.contidas[f] && G.reserva[f] === FOCOS;

/** Põe `n` focos; o 4º vira alastramento. `ja` = cidades que já alastraram nesta carta. */
export function queimar(G: AceiroState, cidade: number, f: number, n: number, ja = new Set<number>()) {
  for (let i = 0; i < n; i++) {
    if (G.fim || extinta(G, f)) return;
    if (G.focos[cidade][f] >= 3) {
      if (ja.has(cidade)) return;
      ja.add(cidade);
      G.surtos += 1;
      if (G.surtos >= SURTOS) return perder(G, 'O fogo se alastrou vezes demais.');
      for (const v of VIZINHAS[cidade]) queimar(G, v, f, 1, ja);
      return;
    }
    if (!G.reserva[f]) return perder(G, 'Uma frente fugiu do controle.');
    G.reserva[f] -= 1;
    G.focos[cidade][f] += 1;
  }
}

function avancarFogo({ G, random, events }: C) {
  for (let i = 0; i < RITMO[G.estiagens] && !G.fim; i++) {
    // Baralho do fogo vazio: o que já queimou volta embaralhado.
    if (!G.fogo.length) { G.fogo = random.Shuffle(G.queimadas); G.queimadas = []; }
    const c = G.fogo.pop()!;
    G.queimadas.push(c);
    queimar(G, c, CIDADES[c][1], 1);
  }
  G.acoes = ACOES;
  G.fase = 'acoes';
  if (!G.fim) events.endTurn();
}

function comprar(c: C) {
  const { G, ctx, random } = c, p = ctx.currentPlayer;
  if (G.baralho.length < 2) return perder(G, 'As cartas acabaram.');
  for (let i = 0; i < 2 && !G.fim; i++) {
    const carta = G.baralho.pop()!;
    if (carta !== ESTIAGEM) { G.maos[p].push(carta); continue; }
    G.descarte.push(carta);
    G.estiagens = Math.min(ESTIAGENS, G.estiagens + 1);
    // O fim do baralho do fogo é o começo da lista.
    const funda = G.fogo.shift();
    if (funda !== undefined) { G.queimadas.push(funda); queimar(G, funda, CIDADES[funda][1], 3); }
    G.fogo.push(...random.Shuffle(G.queimadas));
    G.queimadas = [];
    avisar(G, p, 'tirou uma Estiagem');
  }
  if (G.fim) return;
  if (G.maos[p].length > MAO) G.fase = 'descartar';
  else avancarFogo(c);
}

function gastarAcao(c: C) {
  c.G.acoes -= 1;
  if (!c.G.acoes && !c.G.fim) comprar(c);
}

/** Cidades a uma ação de distância (sem gastar carta). */
export function destinos(G: AceiroState, p: string): number[] {
  const de = G.onde[p];
  const d = new Set(VIZINHAS[de]);
  if (G.papeis[p] === PILOTO) for (const v of VIZINHAS[de]) VIZINHAS[v].forEach((x) => d.add(x));
  if (G.bases.includes(de)) G.bases.forEach((x) => d.add(x));
  d.delete(de);
  return [...d];
}
export const precisa = (G: AceiroState, p: string) => (G.papeis[p] === BIOLOGA ? CONJUNTO - 1 : CONJUNTO);
export const podeConter = (G: AceiroState, p: string, f: number) =>
  !G.contidas[f] && G.bases.includes(G.onde[p]) && G.maos[p].filter((c) => CIDADES[c][1] === f).length >= precisa(G, p);
export const podeBase = (G: AceiroState, p: string) =>
  G.bases.length < BASES && !G.bases.includes(G.onde[p]) && (G.papeis[p] === ENGENHEIRA || G.maos[p].includes(G.onde[p]));
/** Pode `de` passar a sua carta de posição `i` para `para`? */
export const podeDar = (G: AceiroState, de: string, para: string, i: number) =>
  de !== para && G.onde[de] === G.onde[para] && G.maos[para].length < MAO && i >= 0 && i < G.maos[de].length &&
  (G.maos[de][i] === G.onde[de] || G.papeis[de] === RADIALISTA || G.papeis[para] === RADIALISTA);

const jogada = (move: (c: C, ...a: any[]) => typeof INVALID_MOVE | void, fase: AceiroState['fase'] = 'acoes') => ({
  client: false as const,
  move: (c: any, ...a: any[]) => (c.G.fim || c.G.fase !== fase ? INVALID_MOVE : move(c, ...a)),
});

export const AceiroGame: Game<AceiroState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const r = random as unknown as Random;
    const cidades = CIDADES.map((_, i) => i);
    const cartas = r.Shuffle(Array(COPIAS).fill(cidades).flat() as number[]);
    const papeis = r.Shuffle(PAPEIS.map((_, i) => i));
    const cada = <T>(f: (p: string, i: number) => T) => Object.fromEntries(ctx.playOrder.map((p, i) => [p, f(p, i)])) as Record<string, T>;
    const maos = cada(() => cartas.splice(0, INICIAL[ctx.numPlayers]));
    // Uma Estiagem em cada quarto do baralho.
    const montes = Array.from({ length: ESTIAGENS }, (_, k) => r.Shuffle([ESTIAGEM, ...cartas.filter((_, i) => i % ESTIAGENS === k)]));
    const G: AceiroState = {
      maos, baralho: montes.flat(), descarte: [], fogo: r.Shuffle(cidades), queimadas: [],
      papeis: cada((_, i) => papeis[i]), onde: cada(() => BRASILIA),
      focos: CIDADES.map(() => [0, 0, 0, 0]), reserva: [FOCOS, FOCOS, FOCOS, FOCOS], bases: [BRASILIA], contidas: [false, false, false, false],
      surtos: 0, estiagens: 0, acoes: ACOES, fase: 'acoes', aviso: { p: '0', texto: '', n: 0 }, fim: null,
    };
    for (let i = 0; i < 9; i++) {
      const c = G.fogo.pop()!;
      G.queimadas.push(c);
      queimar(G, c, CIDADES[c][1], 3 - Math.floor(i / 3));
    }
    return G;
  },
  moves: {
    andar: jogada((c, para: unknown) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (!inteiro(para, CIDADES.length) || !destinos(G, p).includes(para)) return INVALID_MOVE;
      G.onde[p] = para;
      avisar(G, p, `foi para ${CIDADES[para][0]}`);
      gastarAcao(c);
    }),
    voar: jogada((c, i: unknown) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (!inteiro(i, G.maos[p].length) || G.maos[p][i] === G.onde[p]) return INVALID_MOVE;
      const [carta] = G.maos[p].splice(i, 1);
      G.descarte.push(carta);
      G.onde[p] = carta;
      avisar(G, p, `voou para ${CIDADES[carta][0]}`);
      gastarAcao(c);
    }),
    apagar: jogada((c, f: unknown) => {
      const { G, ctx } = c, p = ctx.currentPlayer, aqui = G.onde[p];
      if (!inteiro(f, 4) || !G.focos[aqui][f]) return INVALID_MOVE;
      const n = G.contidas[f] || G.papeis[p] === BRIGADISTA ? G.focos[aqui][f] : 1;
      G.focos[aqui][f] -= n;
      G.reserva[f] += n;
      avisar(G, p, `apagou ${n} foco${n > 1 ? 's' : ''} em ${CIDADES[aqui][0]}`);
      gastarAcao(c);
    }),
    base: jogada((c) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (!podeBase(G, p)) return INVALID_MOVE;
      if (G.papeis[p] !== ENGENHEIRA) G.descarte.push(...G.maos[p].splice(G.maos[p].indexOf(G.onde[p]), 1));
      G.bases.push(G.onde[p]);
      avisar(G, p, `abriu uma base em ${CIDADES[G.onde[p]][0]}`);
      gastarAcao(c);
    }),
    /** `de` e `para`: um dos dois é quem está na vez. */
    passar: jogada((c, de: unknown, para: unknown, i: unknown) => {
      const { G, ctx } = c, p = ctx.currentPlayer, ids = ctx.playOrder as unknown[];
      if (!ids.includes(de) || !ids.includes(para) || (de !== p && para !== p) || !Number.isInteger(i) || !podeDar(G, de as string, para as string, i as number)) return INVALID_MOVE;
      G.maos[para as string].push(...G.maos[de as string].splice(i as number, 1));
      avisar(G, p, 'passou uma carta');
      gastarAcao(c);
    }),
    conter: jogada((c, f: unknown) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (!inteiro(f, 4) || !podeConter(G, p, f)) return INVALID_MOVE;
      for (let n = precisa(G, p); n; n--) G.descarte.push(...G.maos[p].splice(G.maos[p].findIndex((x) => CIDADES[x][1] === f), 1));
      G.contidas[f] = true;
      avisar(G, p, 'conteve uma frente');
      if (G.contidas.every(Boolean)) G.fim = { vitoria: true, motivo: 'As quatro frentes foram contidas.' };
      else gastarAcao(c);
    }),
    encerrar: jogada((c) => {
      avisar(c.G, c.ctx.currentPlayer, 'encerrou as ações');
      c.G.acoes = 0;
      comprar(c);
    }),
    descartar: jogada((c, i: unknown) => {
      const { G, ctx } = c, p = ctx.currentPlayer;
      if (!inteiro(i, G.maos[p].length)) return INVALID_MOVE;
      G.descarte.push(...G.maos[p].splice(i, 1));
      if (G.maos[p].length <= MAO) avancarFogo(c);
    }, 'descartar'),
  },
  playerView: ({ G }) => ({ ...G, baralho: G.baralho.map(() => -1), fogo: G.fogo.map(() => -1) }),
  // Cooperativo: vencem todos ou ninguém.
  endIf: ({ G, ctx }) => (G.fim ? { vencedores: G.fim.vitoria ? [...ctx.playOrder] : [], vitoria: G.fim.vitoria } : undefined),
};
