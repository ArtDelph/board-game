import type { Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { INICIAL, PECAS, borda, girados, type Tipo } from './pecas';

export interface Posta { t: number; r: number }
export type Tab = Record<string, Posta>;
export interface Marca { casa: string; seg: number; p: string }
export interface Ganho { quem: string[]; pts: number; t: Tipo }
export interface BeiraRioState {
  tab: Tab;
  /** Peça da vez; null = acabou o monte. */
  atual: number | null;
  monte: number[];
  marcas: Marca[];
  reserva: Record<string, number>;
  pontos: Record<string, number>;
  ultima: string;
  ganhos: Ganho[];
  fim: boolean;
}

export const CHAPEUS = 6;
export const DESVIO = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const chave = (x: number, y: number) => `${x},${y}`;
export const xy = (k: string) => k.split(',').map(Number) as [number, number];
const vizinha = (k: string, lado: number) => { const [x, y] = xy(k); return chave(x + DESVIO[lado][0], y + DESVIO[lado][1]); };

/** A peça cabe: casa vazia, ao menos um vizinho e todas as bordas vizinhas iguais. */
export function encaixa(tab: Tab, k: string, t: number, r: number): boolean {
  if (tab[k]) return false;
  let vizinhos = 0;
  for (let l = 0; l < 4; l++) {
    const v = tab[vizinha(k, l)];
    if (!v) continue;
    if (borda(v.t, v.r, (l + 2) % 4) !== borda(t, r, l)) return false;
    vizinhos++;
  }
  return vizinhos > 0;
}

/** Casas vazias encostadas em alguma peça. */
export const fronteira = (tab: Tab) => [...new Set(Object.keys(tab).flatMap((k) => [0, 1, 2, 3].map((l) => vizinha(k, l))).filter((k) => !tab[k]))];
export const cabeEmAlgum = (tab: Tab, t: number) => fronteira(tab).some((k) => [0, 1, 2, 3].some((r) => encaixa(tab, k, t, r)));

/** Região contínua que passa pelo trecho `seg` da peça em `k`. */
export function regiao(tab: Tab, k: string, seg: number) {
  const inicio = girados(tab[k].t, tab[k].r)[seg];
  const nos: [string, number][] = [[k, seg]];
  const vistos = new Set([`${k}/${seg}`]);
  const casas = new Set<string>();
  let fechada = true, bonus = 0;
  for (let i = 0; i < nos.length; i++) {
    const [c, s] = nos[i];
    const trecho = girados(tab[c].t, tab[c].r)[s];
    casas.add(c);
    if (trecho.bonus) bonus++;
    for (const l of trecho.lados) {
      const v = vizinha(c, l);
      if (!tab[v]) { fechada = false; continue; }
      const j = girados(tab[v].t, tab[v].r).findIndex((o) => o.lados.includes((l + 2) % 4));
      if (j >= 0 && !vistos.has(`${v}/${j}`)) { vistos.add(`${v}/${j}`); nos.push([v, j]); }
    }
  }
  return { t: inicio.t, nos, vistos, casas, fechada, bonus };
}
type Regiao = ReturnType<typeof regiao>;

/** Fechada: vila 3 por peça + 2 por coreto; rio 2 por peça + 1 por cardume; estrada 2 por peça. Aberta no fim: 1 por peça. */
export function valor({ t, casas, bonus, fechada }: Pick<Regiao, 't' | 'casas' | 'bonus' | 'fechada'>): number {
  const n = casas.size;
  if (!fechada) return n;
  return t === 'v' ? 3 * n + 2 * bonus : t === 'r' ? 2 * n + bonus : 2 * n;
}

export const ocupada = (marcas: Marca[], reg: Regiao) => marcas.some((m) => reg.vistos.has(`${m.casa}/${m.seg}`));

/** Paga quem tem mais chapéus na região (empate: todos) e devolve os chapéus. */
function pagar(G: BeiraRioState, reg: Regiao) {
  const dentro = G.marcas.filter((m) => reg.vistos.has(`${m.casa}/${m.seg}`));
  if (!dentro.length) return;
  const n: Record<string, number> = {};
  for (const m of dentro) { n[m.p] = (n[m.p] ?? 0) + 1; G.reserva[m.p]++; }
  const max = Math.max(...Object.values(n));
  const quem = Object.keys(n).filter((p) => n[p] === max);
  const pts = valor(reg);
  for (const p of quem) G.pontos[p] += pts;
  G.ganhos.push({ quem, pts, t: reg.t });
  G.marcas = G.marcas.filter((m) => !reg.vistos.has(`${m.casa}/${m.seg}`));
}

/** Compra a próxima peça que cabe em algum lugar; sem nenhuma, pontua o que ficou aberto e encerra. */
export function sacar(G: BeiraRioState) {
  while (G.monte.length) {
    const t = G.monte.pop()!;
    if (cabeEmAlgum(G.tab, t)) { G.atual = t; return; }
  }
  G.atual = null;
  while (G.marcas.length) pagar(G, regiao(G.tab, G.marcas[0].casa, G.marcas[0].seg));
  G.fim = true;
}

export const BeiraRioGame: Game<BeiraRioState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }) => {
    const zero = (v: number) => Object.fromEntries(ctx.playOrder.map((p) => [p, v]));
    const G: BeiraRioState = {
      tab: { '0,0': { t: INICIAL, r: 0 } }, atual: null, monte: random.Shuffle(PECAS.flatMap((p, i) => Array<number>(p.qtd).fill(i))),
      marcas: [], reserva: zero(CHAPEUS), pontos: zero(0), ultima: '0,0', ganhos: [], fim: false,
    };
    sacar(G);
    return G;
  },
  moves: {
    // client: false porque a compra depende do monte, que o navegador não vê.
    jogar: {
      client: false,
      move: ({ G, ctx, events }, x: unknown, y: unknown, r: unknown, seg: unknown) => {
        const p = ctx.currentPlayer;
        if (G.atual === null || !Number.isInteger(x) || !Number.isInteger(y) || ![0, 1, 2, 3].includes(r as number)) return INVALID_MOVE;
        const k = chave(x as number, y as number), t = G.atual;
        if (!encaixa(G.tab, k, t, r as number)) return INVALID_MOVE;
        const tab = { ...G.tab, [k]: { t, r: r as number } };
        const s = seg as number;
        if (seg !== null && (!Number.isInteger(seg) || s < 0 || s >= PECAS[t].trechos.length || G.reserva[p] < 1 || ocupada(G.marcas, regiao(tab, k, s)))) return INVALID_MOVE;
        G.tab[k] = tab[k];
        G.ultima = k;
        G.ganhos = [];
        if (seg !== null) { G.marcas.push({ casa: k, seg: s, p }); G.reserva[p]--; }
        const pagas = new Set<string>();
        PECAS[t].trechos.forEach((_, i) => {
          if (pagas.has(`${k}/${i}`)) return;
          const reg = regiao(G.tab, k, i);
          reg.vistos.forEach((v) => pagas.add(v));
          if (reg.fechada) pagar(G, reg);
        });
        sacar(G);
        events.endTurn();
      },
    },
  },
  endIf: ({ G, ctx }) => {
    if (!G.fim) return;
    const max = Math.max(...Object.values(G.pontos));
    const vencedores = ctx.playOrder.filter((p) => G.pontos[p] === max);
    return vencedores.length === ctx.numPlayers ? { draw: true } : { winner: vencedores[0], vencedores };
  },
  playerView: ({ G }) => ({ ...G, monte: G.monte.map(() => -1) }),
};
