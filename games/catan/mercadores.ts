// Mercadores e Barbaros: variantes (onca amiga, capitao dos portos) e cenarios Pesca, Rios e Caravanas.
import { geo, linhas } from './geo';
import { RECURSOS, anotar, geoDe, maoValida, qtd, tem, transferir, type Estado, type Mao, type Recurso, type Terreno, type Tile } from './estado';
import { FICHAS_BASE, PORTOS_BASE, distribuirPortos, vermelho, type Misturar } from './mapas';
import * as R from './regras';
import type { Cx } from './regras';

export type CenarioTB = 'pesca' | 'rios' | 'caravanas';
export const CENARIOS_TB: Record<CenarioTB, { nome: string; meta: number }> = {
  pesca: { nome: 'Pescaria', meta: 10 },
  rios: { nome: 'Os Rios', meta: 10 },
  caravanas: { nome: 'Caravanas', meta: 12 },
};

export interface Mercadores {
  peixes?: { saco: number[]; descarte: number[]; maos: Record<string, number[]>; nMaos?: Record<string, number> };
  bota?: string | null;
  pesqueiros?: { v: number[]; n: number }[];
  lago?: number;
  /** Rios */
  rio?: number[];
  pontes?: number[];
  moedas?: Record<string, number>;
  compras?: number;
  duplo?: number;
  /** Caravanas */
  oasis?: number;
  camelos?: Record<number, number>;
  cabecas?: (number | null)[];
  partidas?: number[];
  voto?: { ordem: string[]; i: number; lances: Record<string, { n: number; e: number }> } | null;
  ergueu?: boolean;
}

// ---------- Preparacao ----------

function fichasSem68(tiles: Tile[], quem: number[], fichas: number[], misturar: Misturar) {
  const g = geo(tiles);
  for (let k = 0; ; k++) {
    const fila = misturar(fichas);
    quem.forEach((h, i) => (tiles[h].n = fila[i]));
    if (k > 500 || !quem.some((h) => vermelho(tiles[h].n) && g.hexes[h].viz.some((o) => vermelho(tiles[o].n)))) return;
  }
}

const rep = <T,>(x: T, n: number): T[] => Array(n).fill(x);

/** Mapas dos cenarios (3-4 jogadores). */
export function mapaTB(cenario: CenarioTB, misturar: Misturar) {
  const coords = linhas([3, 4, 5, 4, 3]);
  const tiles: Tile[] = coords.map((c) => ({ ...c, t: 'mata', n: 0 }));
  const g = geo(tiles);
  const centro = 9;
  const por = (hs: number[], ts: Terreno[]) => hs.forEach((h, i) => (tiles[h].t = ts[i]));
  const todos = coords.map((_, i) => i);
  const extra: Mercadores = {};

  if (cenario === 'rios') {
    // Um rio de 3 hexes e um de 4, cada um saindo de um pantano e desaguando no mar.
    const rios = [[1, 5, 2], [17, 13, 12, 7]];
    const margem = rios.flat();
    por([rios[0][0], rios[1][0]], ['pantano', 'pantano']);
    por(margem.filter((h) => h !== rios[0][0] && h !== rios[1][0]), misturar<Terreno>(['serra', 'serra', 'barreiro', 'barreiro', 'pasto']));
    const resto = todos.filter((h) => !margem.includes(h));
    por(resto, misturar<Terreno>([...rep<Terreno>('mata', 4), ...rep<Terreno>('roca', 4), ...rep<Terreno>('pasto', 2), 'barreiro', 'serra']));
    fichasSem68(tiles, todos.filter((h) => tiles[h].t !== 'pantano'), FICHAS_BASE.filter((n) => n !== 2), misturar);
    const pontes: number[] = [];
    for (const rio of rios) {
      rio.slice(1).forEach((h, i) => pontes.push(g.hexes[rio[i]].e.find((e) => g.arestas[e].hexes.includes(h))!));
      const foz = rio[rio.length - 1];
      pontes.push(g.hexes[foz].e.find((e) => g.arestas[e].hexes.length === 1)!);
    }
    Object.assign(extra, { rio: margem, pontes, moedas: {}, compras: 0, duplo: tiles.findIndex((t) => t.n === 12) });
    return { tiles, portos: distribuirPortos(tiles, misturar(PORTOS_BASE)), onca: margem[0], extra };
  }

  const terrenos: Terreno[] = [...rep<Terreno>('mata', 4), ...rep<Terreno>('pasto', 4), ...rep<Terreno>('roca', 4), ...rep<Terreno>('barreiro', 3), ...rep<Terreno>('serra', 3)];
  // Pesca: a lagoa fica no miolo; caravanas: o oasis no centro.
  const miolo = [4, 5, 8, 9, 10, 13, 14];
  const especial = cenario === 'pesca' ? miolo[misturar([0, 1, 2, 3, 4, 5, 6])[0]] : centro;
  tiles[especial].t = cenario === 'pesca' ? 'lago' : 'oasis';
  const resto = todos.filter((h) => h !== especial);
  por(resto, misturar(terrenos));
  fichasSem68(tiles, resto, FICHAS_BASE, misturar);
  const portos = distribuirPortos(tiles, misturar(PORTOS_BASE));

  if (cenario === 'pesca') {
    // Intersecoes da costa em ordem angular; cada pesqueiro cobre 3 seguidas.
    const costa = g.verts.map((v, i) => ({ v, i })).filter(({ v }) => v.hexes.length < 3).sort((a, b) => Math.atan2(a.v.y, a.v.x) - Math.atan2(b.v.y, b.v.x)).map((x) => x.i);
    const ns = misturar([4, 5, 6, 8, 9, 10]);
    const pesqueiros = ns.map((n, k) => ({ n, v: [0, 1, 2].map((d) => costa[(k * 5 + d) % costa.length]) }));
    const saco = misturar([...rep(1, 11), ...rep(2, 10), ...rep(3, 8), 0]);
    Object.assign(extra, { pesqueiros, lago: especial, bota: null, peixes: { saco, descarte: [], maos: {} } });
    return { tiles, portos, onca: -1, extra };
  }
  const partidas = [0, 2, 4].map((i) => g.hexes[especial].v[i]);
  Object.assign(extra, { oasis: especial, camelos: {}, cabecas: [null, null, null], partidas, voto: null, ergueu: false });
  return { tiles, portos, onca: -1, extra };
}

// ---------- Variantes ----------

export function pontosDePorto(G: Estado, p: string) {
  const g = geoDe(G);
  return G.portos.reduce((s, porto) => {
    const { a, b } = g.arestas[porto.e];
    return s + [a, b].reduce((t, v) => t + (G.pv[v]?.p === p ? (G.pv[v].k === 'cidade' ? 2 : 1) : 0), 0);
  }, 0);
}

export function atualizarMestre(G: Estado) {
  if (!G.cfg.portosFortes) return;
  for (const p of Object.keys(G.jog)) {
    const n = pontosDePorto(G, p);
    if (n >= 3 && p !== G.mestre && (!G.mestre || n > pontosDePorto(G, G.mestre))) {
      G.mestre = p;
      anotar(G, `{${p}} é o Capitão dos Portos.`);
    }
  }
}

/** Com a onca amiga, ninguem com so 2 pontos e incomodado. */
export const protegido = (G: Estado, p: string) => !!G.cfg.amigavel && R.pontos(G, p, false) <= 2;

export const ermo = (t: Terreno) => ['sertao', 'pantano', 'lago', 'oasis'].includes(t);

export function hexAmigavel(G: Estado, h: number) {
  if (!G.cfg.amigavel) return true;
  const ok = (x: number) => !geoDe(G).hexes[x].v.some((v) => G.pv[v] && protegido(G, G.pv[v].p));
  if (ok(h)) return true;
  // Sem lugar valido, ela vai para o sertao.
  const validos = G.tiles.map((_, x) => x).filter((x) => x !== G.onca && G.tiles[x].t !== 'mar' && G.tiles[x].t !== 'nevoa' && ok(x));
  return !validos.length && ermo(G.tiles[h].t);
}

// ---------- Pontos ----------

export const moedasDe = (G: Estado, p: string) => G.moedas?.[p] ?? 0;
export function pontosExtra(G: Estado, p: string) {
  let n = G.mestre === p ? 2 : 0;
  if (G.moedas && G.fase !== 'inicio') {
    const todas = Object.keys(G.jog).map((q) => moedasDe(G, q));
    const meu = moedasDe(G, p);
    if (meu === Math.max(...todas) && todas.filter((x) => x === meu).length === 1) n += 1;
    if (meu === Math.min(...todas)) n -= 2;
  }
  if (G.camelos) {
    const g = geoDe(G);
    for (const [v, c] of Object.entries(G.pv)) if (c.p === p && g.verts[Number(v)].arestas.filter((e) => G.camelos![e] !== undefined).length >= 2) n += 1;
  }
  return n;
}
export const metaDe = (G: Estado, p: string) => G.cfg.meta + (G.bota === p ? 1 : 0);

// ---------- Peixes ----------

function tirarFicha(c: Cx, p: string) {
  const { G } = c;
  const px = G.peixes!;
  const mao = (px.maos[p] ??= []);
  // Com 7 fichas, troca uma de 1 peixe por outra.
  if (mao.length >= 7) {
    const fraca = mao.indexOf(Math.min(...mao));
    px.descarte.push(...mao.splice(fraca, 1));
  }
  if (!px.saco.length) {
    // Embaralha as fichas usadas de volta.
    while (px.descarte.length) px.saco.push(...px.descarte.splice(c.sorteio(px.descarte.length), 1));
  }
  const f = px.saco.pop();
  if (f === undefined) return;
  if (f === 0) {
    G.bota = p;
    anotar(G, `{${p}} pescou a botina velha!`);
  } else mao.push(f);
}

export const fichaInicial = (c: Cx) => tirarFicha(c, c.eu);

export function pescar(c: Cx, soma: number) {
  const { G } = c;
  if (!G.peixes) return;
  const ordem = c.ordem.map((_, i) => R.prox(c.ordem, c.atual, i));
  const g = geoDe(G);
  const devidas: Record<string, number> = {};
  const contar = (vs: number[]) => {
    for (const v of vs) {
      const c = G.pv[v];
      if (c) devidas[c.p] = (devidas[c.p] ?? 0) + (c.k === 'cidade' ? 2 : 1);
    }
  };
  for (const q of G.pesqueiros!) if (q.n === soma) contar(q.v);
  if ([2, 3, 11, 12].includes(soma) && G.onca !== G.lago) contar(g.hexes[G.lago!].v);
  const total = Object.values(devidas).reduce((a, b) => a + b, 0);
  if (!total) return;
  if (total > G.peixes.saco.length + G.peixes.descarte.length) return anotar(G, 'Não há peixe para todos: ninguém recebe.');
  for (const p of ordem) for (let i = 0; i < (devidas[p] ?? 0); i++) tirarFicha(c, p);
  anotar(G, 'Os pescadores voltaram com peixe.');
}

export const somaPeixes = (fichas: number[]) => fichas.reduce((a, b) => a + b, 0);
export const CUSTO_PEIXE = { onca: 2, roubar: 3, recurso: 4, estrada: 5, carta: 7 } as const;

export function usarPeixe(c: Cx, acao: keyof typeof CUSTO_PEIXE, fichas: number[], arg?: string) {
  const { G, eu } = c;
  if (!G.peixes || eu !== c.atual || G.fase !== 'acao' || !Object.hasOwn(CUSTO_PEIXE, acao) || !Array.isArray(fichas)) return false;
  const mao = G.peixes.maos[eu] ?? [];
  if (!fichas.length || new Set(fichas).size !== fichas.length || !fichas.every((i) => Number.isInteger(i) && i >= 0 && i < mao.length)) return false;
  if (somaPeixes(fichas.map((i) => mao[i])) < CUSTO_PEIXE[acao]) return false;
  if (acao === 'onca') {
    if (G.onca < 0) return false;
    G.onca = -1;
  } else if (acao === 'roubar') {
    if (!arg || arg === eu || !Object.hasOwn(G.jog, arg) || !qtd(G.jog[arg].res)) return false;
    R.roubar(c, arg);
  } else if (acao === 'recurso') {
    const r = arg as Recurso;
    if (!RECURSOS.includes(r) || !(G.banco[r]! > 0)) return false;
    transferir(G.banco, G.jog[eu].res, { [r]: 1 });
  } else if (acao === 'estrada') {
    if (G.gratis || !G.jog[eu].estoque.estrada || !R.arestasLivres(G, eu).length) return false;
    G.gratis = 1;
  } else {
    if (!G.baralho.length) return false;
    G.jog[eu].dev.push({ c: G.baralho.pop()!, turno: G.turno });
  }
  const usadas = [...fichas].sort((a, b) => b - a).map((i) => mao.splice(i, 1)[0]);
  G.peixes.descarte.push(...usadas);
  anotar(G, `{${eu}} gastou peixe.`);
  return true;
}

export function passarBota(c: Cx, alvo: string) {
  const { G, eu } = c;
  if (G.bota !== eu || eu !== c.atual || G.fase !== 'acao' || alvo === eu || !Object.hasOwn(G.jog, alvo) || R.pontos(G, alvo, false) < R.pontos(G, eu, false)) return false;
  G.bota = alvo;
  anotar(G, `{${eu}} deu a botina velha para {${alvo}}.`);
  return true;
}

// ---------- Rios ----------

const naMargem = (G: Estado, hexes: number[]) => hexes.some((h) => G.rio?.includes(h));
export const ehPonte = (G: Estado, e: number) => !!G.pontes?.includes(e);

/** Moeda por estrada ou vila na beira do rio. */
export function moedaPorObra(G: Estado, p: string, tipo: 'vila' | 'estrada', id: number) {
  if (!G.moedas) return;
  const g = geoDe(G);
  if (naMargem(G, tipo === 'vila' ? g.verts[id].hexes : g.arestas[id].hexes)) G.moedas[p] = moedasDe(G, p) + 1;
}

export const podePonte = (G: Estado, p: string, e: number) => ehPonte(G, e) && !G.pa[e] && R.liga(G, p, e, 'estrada');
export const CUSTO_PONTE: Mao = { barro: 2, madeira: 1 };

export function ponte(c: Cx, e: number) {
  const { G, eu } = c;
  const minhas = Object.values(G.pa).filter((x) => x.p === eu && x.k === 'ponte').length;
  if (!G.pontes || G.fase !== 'acao' || eu !== c.atual || G.gratis || minhas >= 3 || !podePonte(G, eu, e) || !tem(G.jog[eu].res, CUSTO_PONTE)) return false;
  transferir(G.jog[eu].res, G.banco, CUSTO_PONTE);
  G.pa[e] = { p: eu, k: 'ponte' };
  G.moedas![eu] = moedasDe(G, eu) + 3;
  anotar(G, `{${eu}} construiu uma ponte.`);
  R.atualizarCaminho(G);
  return true;
}

/** 2 moedas por 1 recurso, ate 2 vezes por vez. */
export function gastarMoedas(c: Cx, r: Recurso) {
  const { G, eu } = c;
  if (!G.moedas || G.fase !== 'acao' || eu !== c.atual || G.compras! >= 2 || moedasDe(G, eu) < 2 || !RECURSOS.includes(r) || !(G.banco[r]! > 0)) return false;
  G.moedas[eu] -= 2;
  G.compras!++;
  transferir(G.banco, G.jog[eu].res, { [r]: 1 });
  anotar(G, `{${eu}} comprou um recurso com moedas.`);
  return true;
}

/** Vende recursos por 1 moeda na taxa da reserva/porto. */
export function comprarMoeda(c: Cx, r: Recurso) {
  const { G, eu } = c;
  if (!G.moedas || G.fase !== 'acao' || eu !== c.atual || !RECURSOS.includes(r)) return false;
  const n = R.taxa(G, eu, r);
  if ((G.jog[eu].res[r] ?? 0) < n) return false;
  transferir(G.jog[eu].res, G.banco, { [r]: n });
  G.moedas[eu] = moedasDe(G, eu) + 1;
  return true;
}

// ---------- Caravanas ----------

export const CAMELOS = 22;

/** Onde o proximo camelo pode ir: aresta -> [caravana, nova cabeca]. */
export function vagasCamelo(G: Estado): Map<number, [number, number]> {
  const out = new Map<number, [number, number]>();
  if (!G.camelos || Object.keys(G.camelos).length >= CAMELOS) return out;
  const g = geoDe(G);
  G.cabecas!.forEach((cab, c) => {
    const v = cab ?? G.partidas![c];
    for (const e of g.verts[v].arestas) {
      if (G.camelos![e] !== undefined) continue;
      // O primeiro camelo aponta para fora do oasis.
      if (cab === null && g.arestas[e].hexes.includes(G.oasis!)) continue;
      out.set(e, [c, g.arestas[e].a === v ? g.arestas[e].b : g.arestas[e].a]);
    }
  });
  return out;
}

export function porCamelo(G: Estado, e: number) {
  const vaga = vagasCamelo(G).get(e);
  if (!vaga) return;
  G.camelos![e] = vaga[0];
  G.cabecas![vaga[0]] = vaga[1];
  anotar(G, 'Um camelo entrou na caravana.');
  R.atualizarCaminho(G);
}

export function abrirVoto(G: Estado, ordem: string[], atual: string) {
  G.voto = { ordem: ordem.map((_, i) => R.prox(ordem, atual, i)), i: 0, lances: {} };
  G.fase = 'voto';
}

export function votar(c: Cx, cartas: Mao, e: number) {
  const { G, eu } = c;
  const v = G.voto;
  if (G.fase !== 'voto' || !v || v.ordem[v.i] !== eu || !maoValida(cartas, ['la', 'trigo']) || !tem(G.jog[eu].res, cartas) || !Number.isInteger(e) || !vagasCamelo(G).has(e)) return false;
  v.lances[eu] = { n: qtd(cartas), e };
  transferir(G.jog[eu].res, G.banco, cartas);
  anotar(G, `{${eu}} deu ${qtd(cartas)} voto(s).`);
  if (++v.i < v.ordem.length) return true;
  // Local mais votado; senao quem mais deu votos; senao quem esta na vez.
  const locais = new Map<number, number>();
  for (const l of Object.values(v.lances)) locais.set(l.e, (locais.get(l.e) ?? 0) + l.n);
  const maxL = Math.max(...locais.values());
  const topo = [...locais].filter(([, n]) => n === maxL);
  let alvo: number;
  if (maxL > 0 && topo.length === 1) alvo = topo[0][0];
  else {
    const maxP = Math.max(...Object.values(v.lances).map((l) => l.n));
    const quem = Object.keys(v.lances).filter((p) => v.lances[p].n === maxP);
    alvo = v.lances[maxP > 0 && quem.length === 1 ? quem[0] : v.ordem[0]].e;
  }
  G.voto = null;
  G.fase = 'encerrar';
  porCamelo(G, alvo);
  return true;
}
