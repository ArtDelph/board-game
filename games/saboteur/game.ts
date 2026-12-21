import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';

// Saboteur (Frederic Moyersoen): anoes mineradores abrem caminho ate o ouro; saboteiros atrapalham. 3 rodadas.
export type Ferramenta = 'pica' | 'lanterna' | 'carrinho';
export const FERRAMENTAS: Ferramenta[] = ['pica', 'lanterna', 'carrinho'];
/** Papeis: o/s (jogo base); az/vd (mineradores azul/verde), chefe, aprov (aproveitador), geo (geologo) so na expansao Saboteur 2. x = oculto. */
export type Papel = 'o' | 's' | 'az' | 'vd' | 'chefe' | 'aprov' | 'geo' | 'x';
export type Dir = 'N' | 'E' | 'S' | 'W';

export interface Tipo {
  /** Grupos de bordas ligadas entre si dentro da carta (beco sem saida = cada borda sozinha). */
  g: string[];
  n: number;
  /** So existe na expansao Saboteur 2. */
  s2?: boolean;
  cr?: boolean; // cristal
  porta?: 'az' | 'vd'; // porta de equipe
  esc?: boolean; // escada: sempre ligada ao inicio e as outras escadas
}
const lig = (a: string, n: number, extra: Partial<Tipo> = {}): Tipo => ({ g: [a], n, ...extra });
const beco = (a: string, n: number): Tipo => ({ g: [...a], n });
/** Cartas de caminho. */
export const TIPOS: Record<string, Tipo> = {
  cruz: lig('NESW', 5),
  tNES: lig('NES', 5),
  tESW: lig('ESW', 5),
  retaV: lig('NS', 4),
  retaH: lig('EW', 3),
  curvaNE: lig('NE', 5),
  curvaES: lig('ES', 4),
  xCruz: beco('NESW', 1),
  xNES: beco('NES', 1),
  xESW: beco('ESW', 1),
  xNS: beco('NS', 1),
  xEW: beco('EW', 1),
  xNE: beco('NE', 1),
  xES: beco('ES', 1),
  xN: beco('N', 1),
  xE: beco('E', 1),
  // Saboteur 2 (30 cartas): portas, escadas, ponte, curvas duplas e 16 caminhos (10 com cristal).
  dAz1: lig('EW', 1, { s2: true, porta: 'az' }), dAz2: lig('SW', 1, { s2: true, porta: 'az' }), dAz3: lig('NS', 1, { s2: true, porta: 'az' }),
  dVd1: lig('EW', 1, { s2: true, porta: 'vd' }), dVd2: lig('ES', 1, { s2: true, porta: 'vd' }), dVd3: lig('NS', 1, { s2: true, porta: 'vd' }),
  esc1: lig('NW', 1, { s2: true, esc: true }), esc2: lig('S', 1, { s2: true, esc: true }), esc3: lig('NE', 1, { s2: true, esc: true }), esc4: lig('W', 1, { s2: true, esc: true }),
  ponte: { g: ['NS', 'EW'], n: 2, s2: true },
  dcA: { g: ['SW', 'NE'], n: 1, s2: true },
  dcB: { g: ['NW', 'ES'], n: 1, s2: true },
  o1: { g: ['NE', 'S'], n: 1, s2: true },
  o2: { g: ['NS', 'W', 'E'], n: 1, s2: true },
  o3: { g: ['EW', 'N', 'S'], n: 1, s2: true },
  o4: { g: ['NS', 'E'], n: 1, s2: true },
  o5: { g: ['N', 'ES'], n: 2, s2: true },
  o6: { g: ['W'], n: 1, s2: true, cr: true },
  o7: { g: ['S'], n: 1, s2: true, cr: true },
  o8: lig('ESW', 1, { s2: true, cr: true }),
  o9: lig('ESW', 1, { s2: true, cr: true }),
  o10: lig('NS', 1, { s2: true, cr: true }),
  o11: lig('NESW', 1, { s2: true, cr: true }),
  o12: lig('NESW', 1, { s2: true, cr: true }),
  o13: lig('ESW', 1, { s2: true, cr: true }),
  o14: lig('ESW', 1, { s2: true, cr: true }),
  o15: lig('ESW', 1, { s2: true, cr: true }),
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
export type Estado = 'jogo' | 'roubo' | 'fimRodada';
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
  resultado: null | { venceu: 'o' | 's' | 'az' | 'vd' | 'ambas' | 'chefe'; por: string; ganhos: Record<string, number>; cartas: number[] };
  /** Expansao Saboteur 2 (papeis de equipe, Preso!, Roubo...). */
  exp: boolean;
  /** Papeis sobressalentes (Trocar chapeus). */
  sobra: Papel[];
  preso: Record<string, boolean>;
  roubo: Record<string, boolean>;
  /** Ordem em que as cartas de Roubo foram jogadas. */
  ordemRoubo: string[];
  /** Fila de quem ainda vai roubar no fim da rodada. */
  fila: string[];
  /** Inspecao: observador -> alvo -> papel visto. */
  visto: Record<string, Record<string, Papel>>;
  log: LogItem[];
  seq: number;
  /** Quem encerrou a rodada. */
  ultimo?: string;
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { endTurn: (a?: { next: string }) => void };
type Ctxt = { G: SaboteurState; ctx: Ctx; playerID: string; random: Random; events: Events };

export const chave = (x: number, y: number) => `${x},${y}`;
const gira = (a: string, girada: boolean) => (girada ? [...a].map((d) => OPOS[d]).join('') : a);
/** Todas as bordas abertas da carta (apos girar). */
export function bordas(tipo: string, girada: boolean): string {
  return gira(TIPOS[tipo].g.join(''), girada);
}
/** Grupos de bordas ligadas entre si (apos girar). */
export const grupos = (tipo: string, girada: boolean): string[] => TIPOS[tipo].g.map((g) => gira(g, girada));
const grupoDe = (c: Celula, borda: string): number => grupos(c.tipo, c.girada).findIndex((g) => g.includes(borda));

/**
 * Nos (celula#grupo) ligados ao inicio. Escadas sao sempre ligadas. `bloqueia`: ignora portas dessa cor
 * (usado para saber que equipe consegue chegar ao ouro).
 */
export function alcancaveis(tab: Record<string, Celula>, bloqueia?: 'az' | 'vd'): Set<string> {
  const vis = new Set<string>(['0,0#0']);
  const fila = ['0,0#0'];
  const nos = (k: string) => grupos(tab[k].tipo, tab[k].girada).map((_, i) => `${k}#${i}`);
  for (const k of Object.keys(tab)) if (TIPOS[tab[k].tipo].esc && TIPOS[tab[k].tipo].porta !== bloqueia) for (const n of nos(k)) if (!vis.has(n)) { vis.add(n); fila.push(n); }
  while (fila.length) {
    const no = fila.pop()!;
    const [k, gi] = no.split('#');
    const [x, y] = k.split(',').map(Number);
    for (const d of grupos(tab[k].tipo, tab[k].girada)[+gi]) {
      const nk = chave(x + DELTA[d][0], y + DELTA[d][1]);
      const v = tab[nk];
      if (!v || (bloqueia && TIPOS[v.tipo].porta && TIPOS[v.tipo].porta === (bloqueia === 'az' ? 'vd' : 'az'))) continue;
      const gj = grupoDe(v, OPOS[d]);
      if (gj < 0 || vis.has(`${nk}#${gj}`)) continue;
      vis.add(`${nk}#${gj}`);
      fila.push(`${nk}#${gj}`);
    }
  }
  return vis;
}

export function podeColocar(tab: Record<string, Celula>, x: number, y: number, tipo: string, girada: boolean): boolean {
  if (!TIPOS[tipo] || Math.abs(x) > LIMX || Math.abs(y) > LIMY || tab[chave(x, y)]) return false;
  if (METAS_POS.some(([mx, my]) => mx === x && my === y)) return false;
  const esc = !!TIPOS[tipo].esc;
  // Escada nao pode ficar ao lado de uma carta de destino.
  if (esc && METAS_POS.some(([mx, my]) => Math.abs(mx - x) + Math.abs(my - y) === 1)) return false;
  const b = bordas(tipo, girada);
  const alc = alcancaveis(tab);
  let liga = false;
  for (const d of 'NESW') {
    const nk = chave(x + DELTA[d][0], y + DELTA[d][1]);
    const v = tab[nk];
    if (!v) continue;
    const meu = b.includes(d);
    if (meu !== bordas(v.tipo, v.girada).includes(OPOS[d])) return false;
    if (esc) liga = true; // escada pode ficar ao lado de qualquer carta (as bordas ainda tem que casar)
    if (meu) {
      const gj = grupoDe(v, OPOS[d]);
      if (esc || alc.has(`${nk}#${gj}`)) liga = true;
    }
  }
  return liga;
}

const livre = (G: SaboteurState, p: string) => FERRAMENTAS.every((f) => !G.quebradas[p][f]);
const registrar = (G: SaboteurState, item: Omit<LogItem, 'n'>) => {
  G.seq += 1;
  G.log.push({ n: G.seq, ...item });
  if (G.log.length > 40) G.log.shift();
};

function montarBaralho(random: Random, exp: boolean): string[] {
  const c: string[] = [];
  for (const [t, v] of Object.entries(TIPOS)) if (!v.s2 || exp) for (let i = 0; i < v.n; i++) c.push(`p:${t}`);
  for (const f of FERRAMENTAS) for (let i = 0; i < 3; i++) c.push(`q:${f}`);
  for (const f of FERRAMENTAS) for (let i = 0; i < 2; i++) c.push(`c:${f}`);
  c.push('c2:pica+lanterna', 'c2:pica+carrinho', 'c2:lanterna+carrinho');
  for (let i = 0; i < 3; i++) c.push('desaba');
  for (let i = 0; i < 6; i++) c.push('mapa');
  if (exp) {
    const novas: [string, number][] = [['preso', 3], ['livre', 4], ['roubo', 4], ['maosfora', 3], ['trocar', 2], ['inspecao', 2], ['chapeus', 2], ['desaba', 1]];
    for (const [k, n] of novas) for (let i = 0; i < n; i++) c.push(k);
  }
  return random.Shuffle(c);
}

const MAO: Record<number, number> = { 3: 6, 4: 6, 5: 6, 6: 5, 7: 5, 8: 4, 9: 4, 10: 4 };
const SABOTEIROS: Record<number, number> = { 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };

function novaRodada(G: SaboteurState, ctx: Ctx, random: Random) {
  const n = ctx.playOrder.length;
  G.tab = { '0,0': { tipo: 'cruz', girada: false } };
  const pos = random.Shuffle([0, 1, 2])[0];
  G.metas = METAS_POS.map(([x, y], i) => ({ x, y, ouro: i === pos, aberta: false }));
  G.baralho = montarBaralho(random, G.exp);
  if (G.exp) G.baralho.splice(0, 10); // 10 cartas fora de jogo, sem olhar
  let pool: Papel[];
  if (G.exp) {
    pool = random.Shuffle<Papel>([...Array(4).fill('az'), ...Array(4).fill('vd'), 'chefe', 'aprov', 'geo', 'geo', ...Array(3).fill('s')]);
  } else {
    const s = SABOTEIROS[n];
    pool = random.Shuffle<Papel>([...Array(s).fill('s'), ...Array(n + 1 - s).fill('o')]);
  }
  G.sobra = pool.slice(n);
  G.preso = {};
  G.roubo = {};
  G.ordemRoubo = [];
  G.fila = [];
  G.visto = {};
  G.mao = {};
  G.papel = {};
  G.quebradas = {};
  G.espiou = {};
  ctx.playOrder.forEach((p, i) => {
    G.papel[p] = pool[i];
    G.mao[p] = G.baralho.splice(0, G.exp ? 6 : MAO[n]);
    G.preso[p] = false;
    G.roubo[p] = false;
    G.quebradas[p] = { pica: false, lanterna: false, carrinho: false };
    G.espiou[p] = [];
  });
  G.etapa = 'jogo';
  G.resultado = null;
  G.log = [];
}

/** Alguma borda aberta de carta ligada ao inicio encosta na meta (opcionalmente ignorando portas de uma equipe). */
export function metaAlcancada(tab: Record<string, Celula>, m: { x: number; y: number }, bloqueia?: 'az' | 'vd'): boolean {
  const alc = alcancaveis(tab, bloqueia);
  return [...'NESW'].some((d) => {
    const k = chave(m.x + DELTA[d][0], m.y + DELTA[d][1]);
    const v = tab[k];
    return !!v && alc.has(`${k}#${grupoDe(v, OPOS[d])}`);
  });
}
const contarCristais = (tab: Record<string, Celula>) => Object.values(tab).filter((c) => TIPOS[c.tipo].cr).length;

/**
 * Pagamento da expansao: equipes azul/verde (portas bloqueiam a outra equipe), Chefe (-1), Especulador (-2),
 * Geologo (1 por cristal visivel, dividido entre geologos); presos nao ganham.
 */
/** Pepitas de cada saboteiro: 1 saboteiro 4, 2-3 saboteiros 3, 4 saboteiros 2. */
const pagaSab = (k: number) => (k === 1 ? 4 : k <= 3 ? 3 : 2);

function encerrarExp(G: SaboteurState, ctx: Ctx, caminho: boolean, por: string) {
  const ps = ctx.playOrder;
  const ok = (p: string) => !G.preso[p];
  const ganhos: Record<string, number> = {};
  let times: ('az' | 'vd')[] = [];
  let venceu: 'az' | 'vd' | 'ambas' | 'chefe' | 's';
  if (caminho) {
    const ouro = G.metas.find((m) => m.ouro)!;
    const A = (['az', 'vd'] as const).filter((t) => metaAlcancada(G.tab, ouro, t));
    const r = G.papel[por];
    times = (r === 'az' || r === 'vd') && A.includes(r) ? [r] : A; // so o time de quem fechou o caminho, se nao estiver bloqueado
    venceu = times.length === 2 ? 'ambas' : times.length === 1 ? times[0] : 'chefe';
  } else venceu = 's';
  if (venceu === 's') {
    const sabs = ps.filter((p) => G.papel[p] === 's');
    const v = pagaSab(sabs.length);
    for (const p of sabs.filter(ok)) ganhos[p] = v;
    // Especulador: 2 a menos que os saboteiros; sozinho (sem saboteiros) leva 3.
    for (const p of ps.filter((q) => G.papel[q] === 'aprov' && ok(q))) ganhos[p] = sabs.length ? Math.max(v - 2, 0) : 3;
  } else {
    const ganha = ps.filter((p) => ok(p) && (times.includes(G.papel[p] as 'az' | 'vd') || G.papel[p] === 'chefe' || G.papel[p] === 'aprov'));
    const parte = Math.max(6 - ganha.length, 1);
    for (const p of ganha) ganhos[p] = G.papel[p] === 'chefe' ? Math.max(parte - 1, 0) : G.papel[p] === 'aprov' ? Math.max(parte - 2, 0) : parte;
  }
  const geos = ps.filter((p) => G.papel[p] === 'geo');
  if (geos.length) {
    const cada = Math.floor(contarCristais(G.tab) / geos.length);
    for (const p of geos.filter(ok)) ganhos[p] = (ganhos[p] ?? 0) + cada;
  }
  for (const p of Object.keys(ganhos)) G.ouro[p] = (G.ouro[p] ?? 0) + ganhos[p];
  G.resultado = { venceu, por, ganhos, cartas: [] };
  // Roubo: quem jogou a carta por ultimo rouba primeiro, depois no sentido horario; quem esta preso nao rouba.
  const u = G.ordemRoubo[G.ordemRoubo.length - 1];
  const i0 = u ? ps.indexOf(u) : 0;
  G.fila = ps.map((_, i) => ps[(i0 + i) % ps.length]).filter((p) => G.roubo[p] && ok(p));
  G.etapa = G.fila.length ? 'roubo' : 'fimRodada';
}

function encerrar(G: SaboteurState, ctx: Ctx, random: Random, venceu: 'o' | 's', por: string) {
  G.ultimo = por; // quem jogou a ultima carta: a esquerda dele comeca a proxima rodada
  if (G.exp) { encerrarExp(G, ctx, venceu === 'o', por); return; }
  const n = ctx.playOrder.length;
  const ganhos: Record<string, number> = {};
  let cartas: number[] = [];
  if (venceu === 'o') {
    // Quem achou o ouro (ou o 1o minerador a sua direita, se foi um saboteiro) escolhe primeiro; o resto segue no sentido anti-horario.
    const ip = ctx.playOrder.indexOf(por);
    const ordem = Array.from({ length: n }, (_, i) => ctx.playOrder[(ip - i + n) % n]).filter((p) => G.papel[p] === 'o');
    // Tantas cartas de ouro quantos mineradores na rodada.
    const valores = random.Shuffle([...Array(16).fill(1), ...Array(8).fill(2), ...Array(4).fill(3)]).slice(0, ordem.length).sort((a, b) => b - a);
    cartas = valores;
    valores.forEach((v, i) => { const p = ordem[i % ordem.length]; ganhos[p] = (ganhos[p] ?? 0) + v; });
  } else {
    const sabs = ctx.playOrder.filter((p) => G.papel[p] === 's');
    for (const p of sabs) ganhos[p] = pagaSab(sabs.length);
  }
  for (const p of Object.keys(ganhos)) G.ouro[p] = (G.ouro[p] ?? 0) + ganhos[p];
  G.resultado = { venceu, por, ganhos, cartas };
  G.etapa = 'fimRodada';
}

/** Depois de uma jogada: compra, verifica o fim e passa a vez. */
function concluir(c: Ctxt, extra = 0) {
  const { G, ctx, playerID, random, events } = c;
  for (let i = 0; i < 1 + extra && G.baralho.length; i++) G.mao[playerID].push(G.baralho.shift()!);
  if (G.etapa === 'roubo') { events.endTurn({ next: G.fila[0] }); return; }
  if (G.etapa === 'fimRodada') return;
  const o = ctx.playOrder;
  for (let i = 1; i <= o.length; i++) {
    const p = o[(o.indexOf(playerID) + i) % o.length];
    if (G.mao[p].length) { events.endTurn({ next: p }); return; }
  }
  encerrar(G, ctx, random, 's', playerID); // ninguem tem cartas: ouro nao encontrado
  if ((G.etapa as Estado) === 'roubo') events.endTurn({ next: G.fila[0] });
}

function verificarMetas(c: Ctxt) {
  const { G, ctx, random, playerID } = c;
  const alc = alcancaveis(G.tab);
  for (const m of G.metas) {
    if (m.aberta) continue;
    for (const d of 'NESW') {
      const k = chave(m.x + DELTA[d][0], m.y + DELTA[d][1]);
      const v = G.tab[k];
      if (v && alc.has(`${k}#${grupoDe(v, OPOS[d])}`)) {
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
  if (!k || !livre(c.G, c.playerID) || c.G.preso[c.playerID] || !Number.isInteger(x) || !Number.isInteger(y)) return INVALID_MOVE;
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

// ---- Expansao Saboteur 2 ----
const exato = (c: Ctxt, i: number, k: string) => c.G.exp && c.G.etapa === 'jogo' && Number.isInteger(i) && c.G.mao[c.playerID][i] === k;
const existe = (c: Ctxt, p: string) => typeof p === 'string' && !!c.G.mao[p];

const preso = (c: Ctxt, i: number, alvo: string) => {
  if (!exato(c, i, 'preso') || !existe(c, alvo) || alvo === c.playerID || c.G.preso[alvo]) return INVALID_MOVE;
  tirar(c, i);
  c.G.preso[alvo] = true;
  registrar(c.G, { p: c.playerID, t: 'preso', alvo });
  concluir(c);
};
const livreCarta = (c: Ctxt, i: number, alvo: string) => {
  if (!exato(c, i, 'livre') || !existe(c, alvo) || !c.G.preso[alvo]) return INVALID_MOVE;
  tirar(c, i);
  c.G.preso[alvo] = false;
  registrar(c.G, { p: c.playerID, t: 'livre', alvo });
  concluir(c);
};
const roubo = (c: Ctxt, i: number) => {
  if (!exato(c, i, 'roubo') || c.G.roubo[c.playerID]) return INVALID_MOVE;
  tirar(c, i);
  c.G.roubo[c.playerID] = true;
  c.G.ordemRoubo.push(c.playerID);
  registrar(c.G, { p: c.playerID, t: 'roubo' });
  concluir(c);
};
const maosFora = (c: Ctxt, i: number, alvo: string) => {
  if (!exato(c, i, 'maosfora') || !existe(c, alvo) || !c.G.roubo[alvo]) return INVALID_MOVE;
  tirar(c, i);
  c.G.roubo[alvo] = false;
  c.G.ordemRoubo = c.G.ordemRoubo.filter((p) => p !== alvo);
  registrar(c.G, { p: c.playerID, t: 'maosfora', alvo });
  concluir(c);
};
const trocarMao = (c: Ctxt, i: number, alvo: string) => {
  if (!exato(c, i, 'trocar') || !existe(c, alvo) || alvo === c.playerID) return INVALID_MOVE;
  tirar(c, i);
  const t = c.G.mao[c.playerID];
  c.G.mao[c.playerID] = c.G.mao[alvo];
  c.G.mao[alvo] = t;
  if (c.G.baralho.length) c.G.mao[alvo].push(c.G.baralho.shift()!);
  registrar(c.G, { p: c.playerID, t: 'trocar', alvo });
  concluir(c);
};
const inspecao = (c: Ctxt, i: number, alvo: string) => {
  if (!exato(c, i, 'inspecao') || !existe(c, alvo) || alvo === c.playerID) return INVALID_MOVE;
  tirar(c, i);
  (c.G.visto[c.playerID] ??= {})[alvo] = c.G.papel[alvo];
  registrar(c.G, { p: c.playerID, t: 'inspecao', alvo });
  concluir(c);
};
const chapeus = (c: Ctxt, i: number, alvo: string) => {
  if (!exato(c, i, 'chapeus') || !existe(c, alvo) || !c.G.sobra.length) return INVALID_MOVE;
  tirar(c, i);
  const novo = c.G.sobra.shift()!;
  c.G.sobra.push(c.G.papel[alvo]);
  c.G.papel[alvo] = novo;
  for (const o of Object.keys(c.G.visto)) delete c.G.visto[o][alvo];
  delete c.G.visto[alvo];
  registrar(c.G, { p: c.playerID, t: 'chapeus', alvo });
  concluir(c);
};
/** Passar descartando 1 a 3 cartas (compra a mesma quantidade). */
const descartarVarias = (c: Ctxt, idxs: number[]) => {
  const { G, playerID } = c;
  if (!G.exp || G.etapa !== 'jogo' || !Array.isArray(idxs) || idxs.length < 1 || idxs.length > 3) return INVALID_MOVE;
  const u = [...new Set(idxs)];
  if (u.length !== idxs.length || u.some((i) => !Number.isInteger(i) || !G.mao[playerID][i])) return INVALID_MOVE;
  G.mao[playerID] = G.mao[playerID].filter((_, i) => !u.includes(i));
  registrar(G, { p: playerID, t: 'descarte' });
  concluir(c, u.length - 1);
};
/** Descartar 2 cartas para remover um efeito diante de voce: 'ferr:<f>' | 'preso' | 'roubo'. */
const removerComDois = (c: Ctxt, i: number, j: number, efeito: string) => {
  const { G, playerID } = c;
  if (!G.exp || G.etapa !== 'jogo' || i === j || !G.mao[playerID][i] || !G.mao[playerID][j]) return INVALID_MOVE;
  if (efeito === 'preso') { if (!G.preso[playerID]) return INVALID_MOVE; G.preso[playerID] = false; }
  else if (efeito === 'roubo') { if (!G.roubo[playerID]) return INVALID_MOVE; G.roubo[playerID] = false; G.ordemRoubo = G.ordemRoubo.filter((p) => p !== playerID); }
  else if (efeito.startsWith('ferr:') && FERRAMENTAS.includes(efeito.slice(5) as Ferramenta) && G.quebradas[playerID][efeito.slice(5) as Ferramenta]) G.quebradas[playerID][efeito.slice(5) as Ferramenta] = false;
  else return INVALID_MOVE;
  G.mao[playerID] = G.mao[playerID].filter((_, k) => k !== i && k !== j);
  registrar(G, { p: playerID, t: 'remove2' });
  concluir(c);
};
/** Fim da rodada: cada ladrao (na ordem) rouba 1 pepita de alguem ou desiste (alvo vazio). */
const roubar = ({ G, playerID, events }: Ctxt, alvo: string | null) => {
  if (G.etapa !== 'roubo' || G.fila[0] !== playerID) return INVALID_MOVE;
  if (alvo) {
    if (alvo === playerID || !G.mao[alvo] || (G.ouro[alvo] ?? 0) < 1) return INVALID_MOVE;
    G.ouro[alvo] -= 1;
    G.ouro[playerID] += 1;
    registrar(G, { p: playerID, t: 'roubou', alvo });
  }
  G.fila.shift();
  if (G.fila.length) { events.endTurn({ next: G.fila[0] }); return; }
  G.etapa = 'fimRodada';
};

const proxima = ({ G, ctx, playerID, random, events }: Ctxt) => {
  if (G.etapa !== 'fimRodada' || playerID !== ctx.currentPlayer) return INVALID_MOVE;
  G.rodada += 1;
  novaRodada(G, ctx, random);
  events.endTurn({ next: ctx.playOrder[(ctx.playOrder.indexOf(G.ultimo ?? ctx.currentPlayer) + 1) % ctx.playOrder.length] });
};

export const SaboteurGame: Game<SaboteurState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { expansao?: string }) => {
    const exp = setupData?.expansao === 's2';
    if (ctx.numPlayers > 10 && !exp) throw new Error('Mais de 10 jogadores exige a expansao Saboteur 2');
    const G = { ouro: {}, rodada: 1, seq: 0, exp } as SaboteurState;
    for (const p of ctx.playOrder) G.ouro[p] = 0;
    novaRodada(G, ctx, random as Random);
    return G;
  },

  moves: { jogarCaminho: jogarCaminho as any, quebrar: quebrar as any, consertar: consertar as any, desabar: desabar as any, mapa: mapa as any, descartar: descartar as any, proxima: proxima as any,
    preso: preso as any, livre: livreCarta as any, roubo: roubo as any, maosFora: maosFora as any, trocarMao: trocarMao as any, inspecao: inspecao as any, chapeus: chapeus as any, descartarVarias: descartarVarias as any, removerComDois: removerComDois as any, roubar: roubar as any },

  endIf: ({ G, ctx }) => {
    if (G.etapa !== 'fimRodada' || G.rodada < RODADAS) return;
    const max = Math.max(...ctx.playOrder.map((p) => G.ouro[p]));
    const vencedores = ctx.playOrder.filter((p) => G.ouro[p] === max);
    return { winner: vencedores[0], vencedores, pontos: G.ouro };
  },

  // Informacao oculta: maos alheias, baralho, papeis (ate o fim da rodada) e ouro das metas nao reveladas.
  playerView: ({ G, ctx, playerID }) => {
    const fim = G.etapa !== 'jogo';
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
    const visto = playerID != null && G.visto[playerID] ? { [playerID]: G.visto[playerID] } : {};
    return { ...G, baralho: G.baralho.map(() => 'x'), mao, papel, espiou, metas, sobra: G.sobra.map(() => 'x' as Papel), visto };
  },
};
