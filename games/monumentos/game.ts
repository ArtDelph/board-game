import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { BASICOS, CARTAS, CIDADES, MARAVILHAS, RAMOS, carta, type Efeito, type Rec, type Tipo } from './cartas';

export type Modo = 'construir' | 'etapa' | 'vender' | 'graca';
/** Moedas pagas ao vizinho da esquerda e ao da direita. */
export interface Pago { esq: number; dir: number }
export interface Escolha { id: string; modo: Modo; pago: Pago }
export interface Jog {
  cidade: number;
  /** Indice em MARAVILHAS (so na versao Maravilhas). */
  arte?: number;
  moedas: number;
  feitas: string[];
  /** Etapas prontas do monumento. */
  etapas: number;
  /** Resultado dos confrontos: pontos ganhos e perdidos. */
  guerra: number[];
  /** Era em que usou a construcao gratis (0 = nunca). */
  graca: number;
}
export interface MonState {
  era: number;
  /** 1 a 6 dentro da era. */
  rodada: number;
  jog: Record<string, Jog>;
  /** Maos alheias chegam ao navegador como '?'. */
  maos: Record<string, string[]>;
  /** Escolha alheia chega como `true`. */
  escolhas: Record<string, Escolha | true>;
  /** O que cada um fez na rodada anterior (a carta vendida ou usada no monumento fica secreta). */
  ultima: Record<string, { modo: Modo; id: string | null }>;
  placar: Record<string, Placar> | null;
  vencedores: string[] | null;
  log: { n: number; t: string }[];
  seq: number;
}
export interface Placar { guerra: number; tesouro: number; monumento: number; cultura: number; comercio: number; saber: number; festa: number; total: number }

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = { setActivePlayers: (a: any) => void };
type Ctxt = { G: MonState; ctx: Ctx; playerID: string; random: Random; events: Events };
type Ordem = { playOrder: string[] };

export const MAO = 7;
export const VENDA = 3;
export const MOEDAS_INICIO = 4;
export const PRECO = 2;
/** Vitoria em cada confronto, por era; derrota custa 1. */
export const VITORIA = [0, 1, 3, 5];
export const SABER_CONJUNTO = 8;
/** 1 igual = 1, 2 = 3, 3 = 6, 4 = 10... */
export const saberIguais = (n: number) => (n * (n + 1)) / 2;

const anotar = (G: MonState, t: string) => { G.log.push({ n: ++G.seq, t }); if (G.log.length > 40) G.log.shift(); };

export const esquerda = (ctx: Ordem, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.playOrder.length];
export const direita = (ctx: Ordem, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + ctx.playOrder.length - 1) % ctx.playOrder.length];
/** Com 2 jogadores os dois lados sao a mesma pessoa, que conta uma vez so. */
export const vizinhos = (ctx: Ordem, p: string) => [...new Set([esquerda(ctx, p), direita(ctx, p)])];

export const efeitosDe = (j: Jog): Efeito[] => [...j.feitas.map((id) => carta(id).ef), ...CIDADES[j.cidade].etapas.slice(0, j.etapas).map((e) => e.ef)];
export const escudos = (j: Jog) => efeitosDe(j).reduce((s, e) => s + (e.esc ?? 0), 0);
export const contar = (j: Jog, o: Tipo | 'etapa') => (o === 'etapa' ? j.etapas : j.feitas.filter((id) => carta(id).tipo === o).length);
/** Unidades por turno; `venda` = so o que os vizinhos podem comprar. */
export const producao = (j: Jog, venda = false): string[] => [CIDADES[j.cidade].rec, ...efeitosDe(j).filter((e) => !venda || e.vende !== false).flatMap((e) => e.prod ?? [])];

const alvos = (G: MonState, ctx: Ordem, p: string, de: 'eu' | 'viz' | 'todos') => [...(de === 'viz' ? [] : [p]), ...(de === 'eu' ? [] : vizinhos(ctx, p))].map((q) => G.jog[q]);
const somaPor = (G: MonState, ctx: Ordem, p: string, e: Efeito) => (e.por ? alvos(G, ctx, p, e.por.de).reduce((s, j) => s + contar(j, e.por!.o), 0) : 0);

export function precoDe(j: Jog, r: Rec, lado: 'esq' | 'dir') {
  const tipo = BASICOS.includes(r) ? 'basicos' : 'finos';
  return efeitosDe(j).some((e) => e.barato && e.barato.recs === tipo && (e.barato.lado === 'ambos' || e.barato.lado === lado)) ? 1 : PRECO;
}

/** Formas de pagar o custo, sem as que sao piores em tudo; a mais barata primeiro. Vazio = nao da. */
export function pagamentos(G: MonState, ctx: Ordem, p: string, custo: string, moedas = 0): Pago[] {
  const j = G.jog[p], sobra = j.moedas - moedas;
  if (sobra < 0) return [];
  // Estado: recursos que faltam -> pagamentos possiveis.
  let est = new Map<string, Pago[]>([[[...custo].sort().join(''), [{ esq: 0, dir: 0 }]]]);
  const juntar = (m: Map<string, Pago[]>, k: string, novo: Pago) => {
    const a = m.get(k) ?? [];
    if (a.some((x) => x.esq <= novo.esq && x.dir <= novo.dir)) return;
    m.set(k, [...a.filter((x) => !(novo.esq <= x.esq && novo.dir <= x.dir)), novo]);
  };
  const usar = (unidade: string, lado?: 'esq' | 'dir') => {
    const m = new Map<string, Pago[]>(est);
    for (const [k, v] of est) for (const r of unidade) {
      if (!k.includes(r)) continue;
      const preco = lado ? precoDe(j, r as Rec, lado) : 0;
      for (const x of v) {
        const novo = lado ? { ...x, [lado]: x[lado] + preco } : x;
        if (novo.esq + novo.dir <= sobra) juntar(m, k.replace(r, ''), novo);
      }
    }
    est = m;
  };
  for (const u of producao(j)) usar(u);
  if (!est.has('')) {
    const e = esquerda(ctx, p), d = direita(ctx, p);
    for (const u of producao(G.jog[e], true)) usar(u, 'esq');
    if (d !== e) for (const u of producao(G.jog[d], true)) usar(u, 'dir');
  }
  return (est.get('') ?? []).sort((a, b) => a.esq + a.dir - b.esq - b.dir || a.esq - b.esq);
}

export const temGraca = (G: MonState, p: string) => G.jog[p].graca !== G.era && efeitosDe(G.jog[p]).some((e) => e.graca);
export const repetida = (j: Jog, id: string) => j.feitas.includes(id);
export const encadeada = (j: Jog, id: string) => { const g = carta(id).gratis; return !!g && j.feitas.includes(g); };

/** Pagamentos aceitos para a acao; vazio = proibida. */
export function opcoes(G: MonState, ctx: Ordem, p: string, id: string, modo: Modo): Pago[] {
  const j = G.jog[p], c = carta(id), zero = [{ esq: 0, dir: 0 }];
  switch (modo) {
    case 'vender': return zero;
    case 'graca': return temGraca(G, p) && !repetida(j, id) ? zero : [];
    case 'construir': return repetida(j, id) ? [] : encadeada(j, id) ? zero : pagamentos(G, ctx, p, c.custo, c.moedas);
    case 'etapa': { const e = CIDADES[j.cidade].etapas[j.etapas]; return e ? pagamentos(G, ctx, p, e.custo) : []; }
    default: return [];
  }
}

export function pontosSaber(j: Jog) {
  const n = { astros: 0, ervas: 0, maquinas: 0 };
  let livres = 0;
  for (const e of efeitosDe(j)) if (e.saber === '*') livres++; else if (e.saber) n[e.saber]++;
  const vale = (l: number): number => l
    ? Math.max(...RAMOS.map((r) => { n[r]++; const v = vale(l - 1); n[r]--; return v; }))
    : RAMOS.reduce((s, r) => s + saberIguais(n[r]), 0) + SABER_CONJUNTO * Math.min(...RAMOS.map((r) => n[r]));
  return vale(livres);
}

export function pontuar(G: MonState, ctx: Ordem, p: string): Placar {
  const j = G.jog[p];
  const de = (t: Tipo) => j.feitas.map(carta).filter((c) => c.tipo === t).reduce((s, c) => s + (c.ef.pts ?? 0) + (c.ef.por?.pts ?? 0) * somaPor(G, ctx, p, c.ef), 0);
  const r = {
    guerra: j.guerra.reduce((s, x) => s + x, 0), tesouro: Math.floor(j.moedas / 3),
    monumento: CIDADES[j.cidade].etapas.slice(0, j.etapas).reduce((s, e) => s + (e.ef.pts ?? 0), 0),
    cultura: de('cultura'), comercio: de('comercio'), saber: pontosSaber(j), festa: de('festa'),
  };
  return { ...r, total: Object.values(r).reduce((s, x) => s + x, 0) };
}

/** 7 cartas por pessoa: um jogo completo de 21 a cada 3 jogadores e o resto sorteado. */
export function baralho(era: number, n: number, random: Random): string[] {
  const base = CARTAS.filter((c) => c.era === era).map((c) => c.id);
  const inteiros = Array.from({ length: Math.floor(n / 3) }, () => base).flat();
  return random.Shuffle([...inteiros, ...random.Shuffle(base).slice(0, (n % 3) * MAO)]);
}

function novaEra(G: MonState, ctx: Ordem, random: Random) {
  G.era++;
  G.rodada = 1;
  const m = baralho(G.era, ctx.playOrder.length, random);
  ctx.playOrder.forEach((p, i) => { G.maos[p] = m.slice(i * MAO, (i + 1) * MAO); });
  anotar(G, `Começou a era ${G.era}.`);
}

function guerrear(G: MonState, ctx: Ordem) {
  const forca = Object.fromEntries(ctx.playOrder.map((p) => [p, escudos(G.jog[p])]));
  for (const p of ctx.playOrder) {
    const r = vizinhos(ctx, p).map((q) => (forca[p] > forca[q] ? VITORIA[G.era] : forca[p] < forca[q] ? -1 : 0));
    G.jog[p].guerra.push(...r);
    const s = r.reduce((a, b) => a + b, 0);
    anotar(G, `Confronto da era ${G.era}: {${p}} fez ${s > 0 ? '+' : ''}${s}.`);
  }
}

/** Todos escolheram: paga, constroi, recebe e passa as maos. */
function resolver(G: MonState, ctx: Ordem, random: Random) {
  const ordem = ctx.playOrder;
  const esc = G.escolhas as Record<string, Escolha>;
  const novos: [string, Efeito][] = [];
  G.ultima = {};
  // Pagamentos primeiro: o que se recebe agora so vale na proxima rodada.
  for (const p of ordem) {
    const { id, modo, pago } = esc[p], j = G.jog[p], c = carta(id);
    j.moedas -= pago.esq + pago.dir + (modo === 'construir' && !encadeada(j, id) ? c.moedas : 0);
  }
  for (const p of ordem) {
    const { id, modo, pago } = esc[p], j = G.jog[p], c = carta(id);
    G.jog[esquerda(ctx, p)].moedas += pago.esq;
    G.jog[direita(ctx, p)].moedas += pago.dir;
    G.maos[p].splice(G.maos[p].indexOf(id), 1);
    G.ultima[p] = { modo, id: modo === 'construir' || modo === 'graca' ? id : null };
    if (modo === 'vender') { j.moedas += VENDA; anotar(G, `{${p}} vendeu uma carta por ${VENDA} moedas.`); continue; }
    if (modo === 'etapa') {
      novos.push([p, CIDADES[j.cidade].etapas[j.etapas].ef]);
      j.etapas++;
      anotar(G, `{${p}} ergueu a etapa ${j.etapas} do monumento.`);
      continue;
    }
    if (modo === 'graca') j.graca = G.era;
    j.feitas.push(id);
    novos.push([p, c.ef]);
    anotar(G, `{${p}} construiu ${c.nome}.`);
  }
  for (const [p, e] of novos) G.jog[p].moedas += (e.moedas ?? 0) + (e.por?.moedas ?? 0) * somaPor(G, ctx, p, e);
  G.escolhas = {};

  if (G.rodada < MAO - 1) {
    G.rodada++;
    const antes = { ...G.maos };
    // Eras 1 e 3 passam para a esquerda; a 2, para a direita.
    for (const p of ordem) G.maos[G.era === 2 ? direita(ctx, p) : esquerda(ctx, p)] = antes[p];
    return;
  }
  for (const p of ordem) G.maos[p] = [];
  guerrear(G, ctx);
  if (G.era < 3) { novaEra(G, ctx, random); return; }
  G.placar = Object.fromEntries(ordem.map((p) => [p, pontuar(G, ctx, p)]));
  const nota = (p: string) => G.placar![p].total * 1000 + G.jog[p].moedas;
  const melhor = Math.max(...ordem.map(nota));
  G.vencedores = ordem.filter((p) => nota(p) === melhor);
}

const escolher = ({ G, ctx, playerID: p, random, events }: Ctxt, id: string, modo: Modo, qual = 0) => {
  if (G.vencedores || !G.jog[p] || G.escolhas[p] || typeof id !== 'string' || !G.maos[p].includes(id)) return INVALID_MOVE;
  if (!Number.isInteger(qual)) return INVALID_MOVE;
  const pago = opcoes(G, ctx, p, id, modo)[qual];
  if (!pago) return INVALID_MOVE;
  G.escolhas[p] = { id, modo, pago };
  let faltam = ctx.playOrder.filter((q) => !G.escolhas[q]);
  if (!faltam.length) { resolver(G, ctx, random); faltam = ctx.playOrder; }
  if (!G.vencedores) events.setActivePlayers({ value: Object.fromEntries(faltam.map((q) => [q, null])) });
};

export const MonumentosGame: Game<MonState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  setup: ({ ctx, random }: any, dados?: { visual?: unknown }) => {
    const cid = random.Shuffle(CIDADES.map((_, i) => i));
    const artes = dados?.visual === 'maravilhas' ? random.Shuffle(MARAVILHAS.map((_, i) => i)) : null;
    const G: MonState = {
      era: 0, rodada: 1, maos: {}, escolhas: {}, ultima: {}, placar: null, vencedores: null, log: [], seq: 0,
      jog: Object.fromEntries(ctx.playOrder.map((p: string, i: number) => [p, { cidade: cid[i], ...(artes ? { arte: artes[i] } : {}), moedas: MOEDAS_INICIO, feitas: [], etapas: 0, guerra: [], graca: 0 }])),
    };
    novaEra(G, ctx, random);
    return G;
  },
  turn: { activePlayers: { all: null as any } },
  // client: false: a ultima escolha revela maos que so o servidor conhece. redact: a escolha nao vai no historico alheio.
  moves: { escolher: { move: escolher as any, client: false, redact: true } },
  endIf: ({ G }) => (G.vencedores ? (G.vencedores.length === 1 ? { winner: G.vencedores[0], vencedores: G.vencedores } : { draw: true, vencedores: G.vencedores }) : undefined),
  playerView: ({ G, playerID }) => ({
    ...G,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : m.map(() => '?')])),
    escolhas: Object.fromEntries(Object.entries(G.escolhas).map(([p, e]) => [p, p === playerID ? e : true as const])),
  }),
};
