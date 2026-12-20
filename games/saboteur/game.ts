import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Saboteur (Frederic Moyersoen): anoes mineradores abrem caminho ate o ouro; saboteiros atrapalham. 3 rodadas.
export type Ferramenta = 'pica' | 'lanterna' | 'carrinho';
export const FERRAMENTAS: Ferramenta[] = ['pica', 'lanterna', 'carrinho'];
export type Papel = 'o' | 's' | 'x'; // ouro (minerador), saboteiro, oculto
export type Dir = 'N' | 'E' | 'S' | 'W';

/** Cartas de caminho: bordas abertas (a) e se o centro liga as bordas (c); sem c = beco sem saida. */
export const TIPOS: Record<string, { a: string; c: boolean; n: number }> = {
  cruz: { a: 'NESW', c: true, n: 5 },
  tNES: { a: 'NES', c: true, n: 5 },
  tESW: { a: 'ESW', c: true, n: 5 },
  retaV: { a: 'NS', c: true, n: 4 },
  retaH: { a: 'EW', c: true, n: 3 },
  curvaNE: { a: 'NE', c: true, n: 5 },
  curvaES: { a: 'ES', c: true, n: 4 },
  xCruz: { a: 'NESW', c: false, n: 1 },
  xNES: { a: 'NES', c: false, n: 1 },
  xESW: { a: 'ESW', c: false, n: 1 },
  xNS: { a: 'NS', c: false, n: 1 },
  xEW: { a: 'EW', c: false, n: 1 },
  xNE: { a: 'NE', c: false, n: 1 },
  xES: { a: 'ES', c: false, n: 1 },
  xN: { a: 'N', c: false, n: 1 },
  xE: { a: 'E', c: false, n: 1 },
};
export const OPOS: Record<string, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };
export const DELTA: Record<string, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
export const LIMX = 9;
export const LIMY = 6;
export const RODADAS = 3;
/** Posicao das 3 cartas de destino (uma tem ouro). */
export const METAS_POS: [number, number][] = [[8, -2], [8, 0], [8, 2]];

export interface Celula { tipo: string; girada: boolean }
export interface Meta { x: number; y: number; ouro: boolean | null; aberta: boolean }
export interface LogItem { n: number; p: string; t: string; alvo?: string; ferr?: string; x?: number; y?: number }
export type Estado = 'jogo' | 'fimRodada';
export interface SaboteurState {
  tab: Record<string, Celula>;
  metas: Meta[];
  /** Cartas: 'p:<tipo>' | 'q:<ferr>' | 'c:<ferr>' | 'c2:<f1>+<f2>' | 'desaba' | 'mapa'. 'x' = oculta. */
  baralho: string[];
  mao: Record<string, string[]>;
  papel: Record<string, Papel>;
  quebradas: Record<string, Record<Ferramenta, boolean>>;
  espiou: Record<string, number[]>;
  ouro: Record<string, number>;
  rodada: number;
  etapa: Estado;
  /** Resultado da rodada encerrada. */
  resultado: null | { venceu: 'o' | 's'; por: string; ganhos: Record<string, number>; cartas: number[] };
  log: LogItem[];
  seq: number;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: (a?: { next: string }) => void };
type Ctxt = { G: SaboteurState; ctx: Ctx; playerID: string; random: Random; events: Events };

export const chave = (x: number, y: number) => `${x},${y}`;
export function bordas(tipo: string, girada: boolean): string {
  const a = TIPOS[tipo].a;
  return girada ? [...a].map((d) => OPOS[d]).join('') : a;
}

/** Celulas ligadas ao inicio por caminhos (becos sem saida recebem a conexao mas nao a repassam). */
export function alcancaveis(tab: Record<string, Celula>): Set<string> {
  const vis = new Set<string>(['0,0']);
  const fila = ['0,0'];
  while (fila.length) {
    const k = fila.pop()!;
    const [x, y] = k.split(',').map(Number);
    for (const d of bordas(tab[k].tipo, tab[k].girada)) {
      const nk = chave(x + DELTA[d][0], y + DELTA[d][1]);
      const v = tab[nk];
      if (!v || vis.has(nk) || !TIPOS[v.tipo].c || !bordas(v.tipo, v.girada).includes(OPOS[d])) continue;
      vis.add(nk);
      fila.push(nk);
    }
  }
  return vis;
}

export function podeColocar(tab: Record<string, Celula>, x: number, y: number, tipo: string, girada: boolean): boolean {
  if (!TIPOS[tipo] || Math.abs(x) > LIMX || Math.abs(y) > LIMY || tab[chave(x, y)]) return false;
  if (METAS_POS.some(([mx, my]) => mx === x && my === y)) return false;
  const b = bordas(tipo, girada);
  const alc = alcancaveis(tab);
  let liga = false;
  for (const d of 'NESW') {
    const nk = chave(x + DELTA[d][0], y + DELTA[d][1]);
    const v = tab[nk];
    if (!v) continue;
    const meu = b.includes(d);
    if (meu !== bordas(v.tipo, v.girada).includes(OPOS[d])) return false;
    if (meu && alc.has(nk) && TIPOS[v.tipo].c) liga = true;
  }
  return liga;
}

const livre = (G: SaboteurState, p: string) => FERRAMENTAS.every((f) => !G.quebradas[p][f]);
const registrar = (G: SaboteurState, item: Omit<LogItem, 'n'>) => {
  G.seq += 1;
  G.log.push({ n: G.seq, ...item });
  if (G.log.length > 40) G.log.shift();
};

function montarBaralho(random: Random): string[] {
  const c: string[] = [];
  for (const [t, v] of Object.entries(TIPOS)) for (let i = 0; i < v.n; i++) c.push(`p:${t}`);
  for (const f of FERRAMENTAS) for (let i = 0; i < 3; i++) c.push(`q:${f}`);
  for (const f of FERRAMENTAS) for (let i = 0; i < 2; i++) c.push(`c:${f}`);
  c.push('c2:pica+lanterna', 'c2:pica+carrinho', 'c2:lanterna+carrinho');
  for (let i = 0; i < 3; i++) c.push('desaba');
  for (let i = 0; i < 6; i++) c.push('mapa');
  return random.Shuffle(c);
}

const MAO: Record<number, number> = { 3: 6, 4: 6, 5: 6, 6: 5, 7: 5, 8: 4, 9: 4, 10: 4 };
const SABOTEIROS: Record<number, number> = { 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };

function novaRodada(G: SaboteurState, ctx: Ctx, random: Random) {
  const n = ctx.playOrder.length;
  G.tab = { '0,0': { tipo: 'cruz', girada: false } };
  const pos = random.Shuffle([0, 1, 2])[0];
  G.metas = METAS_POS.map(([x, y], i) => ({ x, y, ouro: i === pos, aberta: false }));
  G.baralho = montarBaralho(random);
  // Papeis: n+1 cartas, uma sobra.
  const s = SABOTEIROS[n];
  const pool = random.Shuffle<Papel>([...Array(s).fill('s'), ...Array(n + 1 - s).fill('o')]);
  G.mao = {};
  G.papel = {};
  G.quebradas = {};
  G.espiou = {};
  ctx.playOrder.forEach((p, i) => {
    G.papel[p] = pool[i];
    G.mao[p] = G.baralho.splice(0, MAO[n]);
    G.quebradas[p] = { pica: false, lanterna: false, carrinho: false };
    G.espiou[p] = [];
  });
  G.etapa = 'jogo';
  G.resultado = null;
  G.log = [];
}

function encerrar(G: SaboteurState, ctx: Ctx, random: Random, venceu: 'o' | 's', por: string) {
  const n = ctx.playOrder.length;
  const ganhos: Record<string, number> = {};
  let cartas: number[] = [];
  if (venceu === 'o') {
    const valores = random.Shuffle([...Array(16).fill(1), ...Array(8).fill(2), ...Array(4).fill(3)]).slice(0, n).sort((a, b) => b - a);
    cartas = valores;
    const ordem = [...ctx.playOrder.slice(ctx.playOrder.indexOf(por)), ...ctx.playOrder.slice(0, ctx.playOrder.indexOf(por))].filter((p) => G.papel[p] === 'o');
    valores.forEach((v, i) => { const p = ordem[i % ordem.length]; ganhos[p] = (ganhos[p] ?? 0) + v; });
  } else {
    const sabs = ctx.playOrder.filter((p) => G.papel[p] === 's');
    const v = sabs.length === 1 ? 4 : 3;
    for (const p of sabs) ganhos[p] = v;
  }
  for (const p of Object.keys(ganhos)) G.ouro[p] = (G.ouro[p] ?? 0) + ganhos[p];
  G.resultado = { venceu, por, ganhos, cartas };
  G.etapa = 'fimRodada';
}

/** Depois de uma jogada: compra, verifica o fim e passa a vez. */
function concluir(c: Ctxt) {
  const { G, ctx, playerID, random, events } = c;
  if (G.baralho.length) G.mao[playerID].push(G.baralho.shift()!);
  if (G.etapa === 'fimRodada') return;
  const o = ctx.playOrder;
  for (let i = 1; i <= o.length; i++) {
    const p = o[(o.indexOf(playerID) + i) % o.length];
    if (G.mao[p].length) { events.endTurn({ next: p }); return; }
  }
  encerrar(G, ctx, random, 's', playerID); // ninguem tem cartas: ouro nao encontrado
}

function verificarMetas(c: Ctxt) {
  const { G, ctx, random, playerID } = c;
  const alc = alcancaveis(G.tab);
  for (const m of G.metas) {
    if (m.aberta) continue;
    for (const d of 'NESW') {
      const k = chave(m.x + DELTA[d][0], m.y + DELTA[d][1]);
      const v = G.tab[k];
      if (v && alc.has(k) && bordas(v.tipo, v.girada).includes(OPOS[d])) {
        m.aberta = true;
        registrar(G, { p: playerID, t: m.ouro ? 'ouro' : 'carvao', x: m.x, y: m.y });
        if (m.ouro) encerrar(G, ctx, random, 'o', playerID);
        break;
      }
    }
  }
}

function carta(c: Ctxt, i: number, prefixo: string): string | null {
  if (c.G.etapa !== 'jogo' || !Number.isInteger(i)) return null;
  const k = c.G.mao[c.playerID][i];
  return k && (k === prefixo || k.startsWith(prefixo + ':')) ? k : null;
}
const tirar = (c: Ctxt, i: number) => { c.G.mao[c.playerID].splice(i, 1); };

const jogarCaminho = (c: Ctxt, i: number, x: number, y: number, girada: boolean) => {
  const k = carta(c, i, 'p');
  if (!k || !livre(c.G, c.playerID) || !Number.isInteger(x) || !Number.isInteger(y)) return INVALID_MOVE;
  const tipo = k.slice(2);
  if (!podeColocar(c.G.tab, x, y, tipo, !!girada)) return INVALID_MOVE;
  tirar(c, i);
  c.G.tab[chave(x, y)] = { tipo, girada: !!girada };
  registrar(c.G, { p: c.playerID, t: 'caminho', x, y });
  verificarMetas(c);
  concluir(c);
};

const quebrar = (c: Ctxt, i: number, alvo: string) => {
  const k = carta(c, i, 'q');
  if (!k || !c.G.quebradas[alvo] || alvo === c.playerID) return INVALID_MOVE;
  const f = k.slice(2) as Ferramenta;
  if (c.G.quebradas[alvo][f]) return INVALID_MOVE;
  tirar(c, i);
  c.G.quebradas[alvo][f] = true;
  registrar(c.G, { p: c.playerID, t: 'quebra', alvo, ferr: f });
  concluir(c);
};

const consertar = (c: Ctxt, i: number, alvo: string, f: Ferramenta) => {
  const k = carta(c, i, 'c') ?? carta(c, i, 'c2');
  if (!k || !c.G.quebradas[alvo] || !FERRAMENTAS.includes(f)) return INVALID_MOVE;
  if (!k.slice(k.indexOf(':') + 1).split('+').includes(f) || !c.G.quebradas[alvo][f]) return INVALID_MOVE;
  tirar(c, i);
  c.G.quebradas[alvo][f] = false;
  registrar(c.G, { p: c.playerID, t: 'conserta', alvo, ferr: f });
  concluir(c);
};

const desabar = (c: Ctxt, i: number, x: number, y: number) => {
  if (c.G.mao[c.playerID][i] !== 'desaba' || c.G.etapa !== 'jogo') return INVALID_MOVE;
  const k = chave(x, y);
  if (!c.G.tab[k] || k === '0,0') return INVALID_MOVE;
  tirar(c, i);
  delete c.G.tab[k];
  registrar(c.G, { p: c.playerID, t: 'desaba', x, y });
  concluir(c);
};

const mapa = (c: Ctxt, i: number, meta: number) => {
  if (c.G.mao[c.playerID][i] !== 'mapa' || c.G.etapa !== 'jogo' || !c.G.metas[meta]) return INVALID_MOVE;
  tirar(c, i);
  if (!c.G.espiou[c.playerID].includes(meta)) c.G.espiou[c.playerID].push(meta);
  registrar(c.G, { p: c.playerID, t: 'mapa' });
  concluir(c);
};

const descartar = (c: Ctxt, i: number) => {
  if (c.G.etapa !== 'jogo' || !c.G.mao[c.playerID][i]) return INVALID_MOVE;
  tirar(c, i);
  registrar(c.G, { p: c.playerID, t: 'descarte' });
  concluir(c);
};

const proxima = ({ G, ctx, playerID, random, events }: Ctxt) => {
  if (G.etapa !== 'fimRodada' || playerID !== ctx.currentPlayer) return INVALID_MOVE;
  G.rodada += 1;
  novaRodada(G, ctx, random);
  events.endTurn({ next: ctx.playOrder[(G.rodada - 1) % ctx.playOrder.length] });
};

export const SaboteurGame: Game<SaboteurState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }) => {
    const G = { ouro: {}, rodada: 1, seq: 0 } as SaboteurState;
    for (const p of ctx.playOrder) G.ouro[p] = 0;
    novaRodada(G, ctx, random as Random);
    return G;
  },

  moves: { jogarCaminho: jogarCaminho as any, quebrar: quebrar as any, consertar: consertar as any, desabar: desabar as any, mapa: mapa as any, descartar: descartar as any, proxima: proxima as any },

  endIf: ({ G, ctx }) => {
    if (G.etapa !== 'fimRodada' || G.rodada < RODADAS) return;
    const max = Math.max(...ctx.playOrder.map((p) => G.ouro[p]));
    const vencedores = ctx.playOrder.filter((p) => G.ouro[p] === max);
    return { winner: vencedores[0], vencedores, pontos: G.ouro };
  },

  // Informacao oculta: maos alheias, baralho, papeis (ate o fim da rodada) e ouro das metas nao reveladas.
  playerView: ({ G, ctx, playerID }) => {
    const fim = G.etapa === 'fimRodada';
    const mao: Record<string, string[]> = {};
    const papel: Record<string, Papel> = {};
    const espiou: Record<string, number[]> = {};
    for (const p of Object.keys(G.mao)) {
      mao[p] = p === playerID ? G.mao[p] : G.mao[p].map(() => 'x');
      papel[p] = fim || p === playerID ? G.papel[p] : 'x';
      espiou[p] = p === playerID ? G.espiou[p] : [];
    }
    const sabe = (i: number) => G.metas[i].aberta || fim || (playerID != null && G.espiou[playerID]?.includes(i));
    const metas = G.metas.map((m, i) => ({ ...m, ouro: sabe(i) ? m.ouro : null }));
    void ctx;
    return { ...G, baralho: G.baralho.map(() => 'x'), mao, papel, espiou, metas };
  },
};
