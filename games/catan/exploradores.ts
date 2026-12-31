// Exploradores e Piratas: modulo separado (turno com fase de movimento, navios com carga, missoes).
// Regras dos manuais oficiais; mapa e numeros dos covis sao proprios (docs/catan.md).
import { geo, linhas } from './geo';
import { RECURSOS, anotar, geoDe, maoValida, qtd, tem, transferir, type Estado, type Mao, type Recurso, type Terreno, type Tile } from './estado';
import { vermelho, type Misturar } from './mapas';
import { conferirVitoria, prox, type Cx } from './regras';

// Só o 3 e o 5 aparecem nos manuais (exemplos de covil tomado); 4, 6, 8 e 9 não estão confirmados.
export const FICHAS_COVIL = [3, 4, 5, 6, 8, 9];
export type CenarioEP = 'terra' | 'covis' | 'peixe' | 'especiarias' | 'completo';
export type Missao = 'covis' | 'peixe' | 'especiaria';
export const CENARIOS_EP: Record<CenarioEP, { nome: string; meta: number; missoes: Missao[] }> = {
  terra: { nome: 'Terra à Vista', meta: 8, missoes: [] },
  covis: { nome: 'Covis Piratas', meta: 12, missoes: ['covis'] },
  peixe: { nome: 'Peixe para o Conselho', meta: 15, missoes: ['covis', 'peixe'] },
  especiarias: { nome: 'Especiarias', meta: 15, missoes: ['peixe', 'especiaria'] },
  completo: { nome: 'Exploradores e Piratas', meta: 17, missoes: ['covis', 'peixe', 'especiaria'] },
};
/** Pontos de cada casa da trilha (casa 0 = partida). */
export const TRILHA: Record<Missao, number[]> = {
  covis: [0, 1, 1, 2, 2, 2, 3, 3],
  peixe: [0, 1, 1, 2, 2, 2, 3, 3],
  especiaria: [0, 1, 1, 2, 2, 3, 3],
};

export type Peca = 'colono' | 'tripulante' | 'peixe' | 'especiaria';
export const TAMANHO: Record<Peca, number> = { colono: 2, peixe: 2, tripulante: 1, especiaria: 1 };

export const CUSTO_EP = {
  estrada: { barro: 1, madeira: 1 },
  vila: { barro: 1, madeira: 1, la: 1, trigo: 1 },
  porto: { trigo: 2, ferro: 2 },
  navio: { madeira: 1, la: 1 },
  colono: { barro: 1, madeira: 1, la: 1, trigo: 1 },
  tripulante: { la: 1, ferro: 1 },
} satisfies Record<string, Mao>;

export interface Navio {
  id: number;
  p: string;
  e: number;
  carga: Peca[];
  /** Passos que restam nesta vez. */
  mov: number;
  moveu: boolean;
  veloz: boolean;
  tentou: boolean;
  pagou: boolean;
}

export interface Explorar {
  /** Terreno verdadeiro dos hexes encobertos. */
  oculto: Record<number, Terreno>;
  regiao: Record<number, 0 | 1>;
  discos: [number[], number[]];
  inicial: number[];
  conselho: number;
  covis: Record<number, { n: number; trip: Record<string, number>; tomado: boolean }>;
  fichasCovil: number[];
  cardumes: Record<number, number>;
  fardos: number[];
  fazendas: Record<number, { bonus: 'vento' | 'pirata' | 'ouro'; dado?: number; sacos: number; quem: string[] }>;
  navios: Navio[];
  proximo: number;
  carga: Record<number, Peca[]>;
  ouro: Record<string, number>;
  estoque: Record<string, { colono: number; tripulante: number }>;
  trilhas: Record<Missao, Record<string, { casa: number; quando: number }>>;
  passo: number;
  pirata: string | null;
  compras: number;
  ligeiro: number;
  ativo: number | null;
  pescou: boolean;
  voltaPirata: 'acao' | 'movimento';
  oferta: { dar: Mao; pede: Mao; aceitos: string[] } | null;
}

// ---------- Preparacao ----------

const rep = <T,>(x: T, n: number): T[] => Array(n).fill(x);

/** Mapa proprio: ilha inicial a oeste, um canal e duas regioes encobertas (norte e sul). */
export function mapaEP(cenario: CenarioEP, misturar: Misturar) {
  const larg = [7, 8, 9, 10, 9, 8, 7];
  const coords = linhas(larg);
  const tiles: Tile[] = coords.map((c) => ({ ...c, t: 'mar', n: 0 }));
  const missoes = CENARIOS_EP[cenario].missoes;
  const inicial: number[] = [];
  const regioes: [number[], number[]] = [[], []];
  let conselho = -1;
  let h = 0;
  larg.forEach((n, i) => {
    const linha = Array.from({ length: n }, () => h++);
    inicial.push(...linha.slice(0, 2));
    if (i < 3) regioes[0].push(...linha.slice(3));
    else if (i > 3) regioes[1].push(...linha.slice(3));
    else conselho = linha[3];
  });

  const terra = misturar<Terreno>([...rep<Terreno>('serra', 3), ...rep<Terreno>('mata', 4), ...rep<Terreno>('pasto', 3), ...rep<Terreno>('barreiro', 2), ...rep<Terreno>('roca', 2)]);
  inicial.forEach((x, i) => (tiles[x].t = terra[i]));
  const g = geo(tiles);
  for (let k = 0; ; k++) {
    const ns = misturar([3, 3, 4, 4, 5, 6, 6, 8, 8, 9, 10, 10, 11, 11]);
    inicial.forEach((x, i) => (tiles[x].n = ns[i]));
    if (k > 500 || !inicial.some((x) => vermelho(tiles[x].n) && g.hexes[x].viz.some((o) => vermelho(tiles[o].n)))) break;
  }
  if (missoes.length) tiles[conselho].t = 'conselho';

  const oculto: Explorar['oculto'] = {};
  const regiao: Explorar['regiao'] = {};
  const cardumes: Explorar['cardumes'] = {};
  const fazendas: Explorar['fazendas'] = {};
  regioes.forEach((hs, r) => {
    const lista: (Terreno | 'vento' | 'pirata' | 'ouro_f' | number)[] = [
      ...(r === 0 ? (['barreiro', 'mata', 'pasto', 'roca', 'serra', 'serra'] as Terreno[]) : (['barreiro', 'mata', 'pasto', 'roca', 'roca', 'serra'] as Terreno[])),
      ...(missoes.includes('covis') ? rep<Terreno>('ouro', 3) : []),
      ...(missoes.includes('peixe') ? (r === 0 ? [1, 2, 3] : [4, 5, 6]) : []),
      ...(missoes.includes('especiaria') ? (['vento', 'pirata', 'ouro_f'] as const) : []),
    ];
    while (lista.length < hs.length) lista.push('mar');
    const fila = misturar(lista);
    hs.forEach((x, i) => {
      const t = fila[i];
      regiao[x] = r as 0 | 1;
      tiles[x].t = 'nevoa';
      if (typeof t === 'number') {
        oculto[x] = 'cardume';
        cardumes[x] = t;
      } else if (t === 'vento' || t === 'pirata' || t === 'ouro_f') {
        oculto[x] = 'fazenda';
        fazendas[x] = { bonus: t === 'ouro_f' ? 'ouro' : t, sacos: 0, quem: [], ...(t === 'pirata' ? { dado: r === 0 ? 5 : 4 } : {}) };
      } else oculto[x] = t;
    });
  });
  return { tiles, oculto, regiao, inicial, conselho, cardumes, fazendas, discos: [misturar([3, 4, 5, 6, 9, 10]), misturar([4, 5, 8, 9, 10, 11])] as [number[], number[]], fichasCovil: misturar([...FICHAS_COVIL]) };
}

export function novoExplorar(ordem: string[], mapa: ReturnType<typeof mapaEP>): Explorar {
  const { tiles: _, ...m } = mapa;
  return {
    ...m, covis: {}, fardos: [], navios: [], proximo: 1, carga: {}, pirata: null,
    ouro: Object.fromEntries(ordem.map((p) => [p, 2])),
    estoque: Object.fromEntries(ordem.map((p) => [p, { colono: 2, tripulante: 9 }])),
    trilhas: { covis: {}, peixe: {}, especiaria: {} },
    passo: 0, compras: 0, ligeiro: 0, ativo: null, pescou: false, voltaPirata: 'acao', oferta: null,
  };
}

// ---------- Consultas ----------

const ex = (G: Estado) => G.ex!;
const missoes = (G: Estado) => CENARIOS_EP[G.cfg.cenario as CenarioEP].missoes;
const TERRAS: Terreno[] = ['mata', 'barreiro', 'pasto', 'roca', 'serra', 'ouro', 'fazenda'];
const AGUAS: Terreno[] = ['mar', 'cardume', 'conselho'];
export const vertsDaAresta = (G: Estado, e: number) => [geoDe(G).arestas[e].a, geoDe(G).arestas[e].b];
const semNevoa = (G: Estado, hs: number[]) => hs.every((h) => G.tiles[h].t !== 'nevoa');

/** Pode erguer ali: terra explorada, sem covil ativo e, em fazenda, com tripulante proprio. */
function hexAberto(G: Estado, p: string, h: number) {
  const t = G.tiles[h].t;
  if (t === 'ouro') return !!ex(G).covis[h]?.tomado;
  if (t === 'fazenda') return ex(G).fazendas[h].quem.includes(p);
  return true;
}
const pontoDeObra = (G: Estado, p: string, hs: number[]) => semNevoa(G, hs) && hs.some((h) => TERRAS.includes(G.tiles[h].t)) && hs.every((h) => hexAberto(G, p, h));

export function podeVilaEP(G: Estado, p: string, v: number) {
  const vx = geoDe(G).verts[v];
  return !!vx && !G.pv[v] && pontoDeObra(G, p, vx.hexes) && vx.adj.every((o) => !G.pv[o]);
}
const temEstradaEm = (G: Estado, p: string, v: number) => geoDe(G).verts[v].arestas.some((e) => G.pa[e]?.p === p);
export function podeEstradaEP(G: Estado, p: string, e: number) {
  const a = geoDe(G).arestas[e];
  if (!a || G.pa[e] || !pontoDeObra(G, p, a.hexes)) return false;
  return [a.a, a.b].some((v) => G.pv[v]?.p === p || (!G.pv[v] && temEstradaEm(G, p, v)));
}
export const vilasLivresEP = (G: Estado, p: string) => geoDe(G).verts.map((_, v) => v).filter((v) => podeVilaEP(G, p, v) && temEstradaEm(G, p, v));
export const estradasLivresEP = (G: Estado, p: string) => geoDe(G).arestas.map((_, e) => e).filter((e) => podeEstradaEP(G, p, e));
export const costeiro = (G: Estado, v: number) => geoDe(G).verts[v].hexes.some((h) => AGUAS.includes(G.tiles[h].t));

/** Aresta navegavel: toca agua e nenhum hex encoberto. */
export function arestaNavio(G: Estado, e: number) {
  const a = geoDe(G).arestas[e];
  return !!a && semNevoa(G, a.hexes) && a.hexes.some((h) => AGUAS.includes(G.tiles[h].t));
}
export const naviosNa = (G: Estado, e: number) => ex(G).navios.filter((n) => n.e === e).length;
export const meusNavios = (G: Estado, p: string) => ex(G).navios.filter((n) => n.p === p);
export const portosDe = (G: Estado, p: string) => Object.entries(G.pv).filter(([, c]) => c.p === p && c.k === 'cidade').map(([v]) => Number(v));
/** Portos proprios numa ponta do navio. */
export const portosDoNavio = (G: Estado, n: Navio) => vertsDaAresta(G, n.e).filter((v) => G.pv[v]?.p === n.p && G.pv[v].k === 'cidade');
export const hexesDoNavio = (G: Estado, n: Navio) => [...new Set(vertsDaAresta(G, n.e).flatMap((v) => geoDe(G).verts[v].hexes))];
export const locaisNavio = (G: Estado, p: string) => geoDe(G).arestas.map((_, e) => e).filter((e) => arestaNavio(G, e) && naviosNa(G, e) < 2 && vertsDaAresta(G, e).some((v) => G.pv[v]?.p === p && G.pv[v].k === 'cidade'));
export const cabe = (carga: Peca[]) => carga.reduce((s, x) => s + TAMANHO[x], 0) <= 2;

// ---------- Pontos ----------

export function bonusDe(G: Estado, m: Missao) {
  const t = Object.entries(G.ex!.trilhas[m]).filter(([, x]) => x.casa > 0);
  t.sort(([, a], [, b]) => b.casa - a.casa || a.quando - b.quando);
  return t[0]?.[0] ?? null;
}
export function pontosMissao(G: Estado, p: string) {
  if (!G.ex) return 0;
  return missoes(G).reduce((s, m) => s + TRILHA[m][G.ex!.trilhas[m][p]?.casa ?? 0] + (bonusDe(G, m) === p ? 1 : 0), 0);
}
function avancar(G: Estado, m: Missao, p: string) {
  if (!missoes(G).includes(m)) return;
  const casa = ex(G).trilhas[m][p]?.casa ?? 0;
  if (casa >= TRILHA[m].length - 1) return;
  ex(G).trilhas[m][p] = { casa: casa + 1, quando: ++ex(G).passo };
}

// ---------- Explorar ----------

function revelar(c: Cx, h: number, p: string) {
  const { G } = c;
  const x = ex(G);
  const t = x.oculto[h];
  delete x.oculto[h];
  G.tiles[h].t = t;
  const recurso = ({ mata: 'madeira', barreiro: 'barro', pasto: 'la', roca: 'trigo', serra: 'ferro' } as Partial<Record<Terreno, Recurso>>)[t];
  if (recurso) {
    G.tiles[h].n = x.discos[x.regiao[h]].pop() ?? 0;
    if (G.banco[recurso]! > 0) transferir(G.banco, G.jog[p].res, { [recurso]: 1 });
    else x.ouro[p] += 2;
  } else {
    x.ouro[p] += 2;
    if (t === 'ouro') x.covis[h] = { n: x.fichasCovil.pop()!, trip: {}, tomado: false };
    if (t === 'fazenda') x.fazendas[h].sacos = G.n;
  }
  anotar(G, `{${p}} descobriu uma terra nova.`);
}

/** Revela o que encosta nas pontas; true se descobriu algo (o navio para). */
function explorar(c: Cx, n: Navio) {
  const novos = hexesDoNavio(c.G, n).filter((h) => c.G.tiles[h].t === 'nevoa');
  for (const h of novos) revelar(c, h, n.p);
  if (novos.length) n.mov = 0;
  return novos.length > 0;
}

// ---------- Turno ----------

function prepararMovimento(G: Estado, p: string) {
  const x = ex(G);
  const extra = Object.values(x.fazendas).filter((f) => f.bonus === 'vento' && f.quem.includes(p)).length;
  for (const n of meusNavios(G, p)) Object.assign(n, { mov: 4 + extra, moveu: false, veloz: false, tentou: false, pagou: false });
  x.ativo = null;
  x.pescou = false;
}

const souEu = (c: Cx) => c.eu === c.atual;
const emAcao = (c: Cx) => souEu(c) && c.G.fase === 'acao';
const emMov = (c: Cx) => souEu(c) && c.G.fase === 'movimento';
const navio = (c: Cx, id: number) => ex(c.G).navios.find((n) => n.id === id && n.p === c.eu);

// ---------- Preparacao em jogo ----------

/** Ordem: portos (horario), vilas (inverso), depois estrada e navio de cada um. */
export function etapaInicial(G: Estado) {
  const i = G.inicio!.i;
  if (i < G.n) return 'porto';
  if (i < 2 * G.n) return 'vila';
  return G.inicio!.vila === null ? 'estrada' : 'navio';
}

/** Porto: ponto costeiro da ilha inicial, virado para o canal. */
export function locaisIniciais(G: Estado, p: string): { v?: number[]; e?: number[] } {
  const g = geoDe(G);
  const ini = ex(G).inicial;
  const et = etapaInicial(G);
  const naIlha = (hs: number[]) => hs.some((h) => ini.includes(h));
  const vaga = (v: number) => !G.pv[v] && g.verts[v].adj.every((o) => !G.pv[o]);
  if (et === 'porto') return { v: g.verts.map((_, v) => v).filter((v) => naIlha(g.verts[v].hexes) && g.verts[v].hexes.some((h) => !ini.includes(h)) && g.verts[v].hexes.length === 3 && vaga(v)) };
  if (et === 'vila') return { v: g.verts.map((_, v) => v).filter((v) => naIlha(g.verts[v].hexes) && vaga(v)) };
  const minhas = Object.entries(G.pv).filter(([, c]) => c.p === p);
  const vila = Number(minhas.find(([, c]) => c.k === 'vila')![0]);
  const porto = Number(minhas.find(([, c]) => c.k === 'cidade')![0]);
  if (et === 'estrada') return { e: g.verts[vila].arestas.filter((e) => !G.pa[e] && naIlha(g.arestas[e].hexes)) };
  return { e: g.verts[porto].arestas.filter((e) => arestaNavio(G, e) && naviosNa(G, e) < 2) };
}

export function inicial(c: Cx, id: number) {
  const { G, eu } = c;
  const ini = G.inicio;
  if (G.fase !== 'inicio' || !ini || eu !== c.atual) return false;
  const et = etapaInicial(G);
  const l = locaisIniciais(G, eu);
  if (!(l.v ?? l.e)!.includes(id)) return false;
  const x = ex(G);
  const n = G.n;
  if (et === 'porto' || et === 'vila') {
    const k = et === 'porto' ? 'cidade' : 'vila';
    G.pv[id] = { p: eu, k };
    G.jog[eu].estoque[k]--;
    if (et === 'vila') {
      const ganho: Mao = {};
      for (const h of geoDe(G).verts[id].hexes) {
        const r = ({ mata: 'madeira', barreiro: 'barro', pasto: 'la', roca: 'trigo', serra: 'ferro' } as Partial<Record<Terreno, Recurso>>)[G.tiles[h].t];
        if (r) ganho[r] = (ganho[r] ?? 0) + 1;
      }
      transferir(G.banco, G.jog[eu].res, ganho);
    }
    ini.i++;
    // Portos em ordem horaria, vilas na ordem inversa (ja prontas em ini.ordem).
    if (ini.i < 2 * n) c.passarPara(ini.ordem[ini.i]);
    else c.passarPara(G.p1);
  } else if (et === 'estrada') {
    G.pa[id] = { p: eu, k: 'estrada' };
    G.jog[eu].estoque.estrada--;
    ini.vila = id;
  } else {
    x.navios.push({ id: x.proximo++, p: eu, e: id, carga: ['colono'], mov: 0, moveu: false, veloz: false, tentou: false, pagou: false });
    G.jog[eu].estoque.navio--;
    x.estoque[eu].colono--;
    ini.vila = null;
    ini.i++;
    if (ini.i === 3 * n) {
      G.inicio = null;
      G.fase = 'rolar';
      G.turno = 1;
      c.passarPara(G.p1);
    } else c.passarPara(ini.ordem[ini.i - 2 * n]);
  }
  return true;
}

// ---------- Producao ----------

export function producao(G: Estado, soma: number) {
  const g = geoDe(G);
  const x = ex(G);
  const devido: Record<string, Mao> = {};
  G.tiles.forEach((t, h) => {
    const r = ({ mata: 'madeira', barreiro: 'barro', pasto: 'la', roca: 'trigo', serra: 'ferro' } as Partial<Record<Terreno, Recurso>>)[t.t];
    const covil = t.t === 'ouro' && x.covis[h]?.tomado ? x.covis[h].n : 0;
    if (!(r && t.n === soma) && covil !== soma) return;
    for (const v of g.hexes[h].v) {
      const c = G.pv[v];
      if (!c) continue;
      // Porto rende como vila.
      if (r) (devido[c.p] ??= {})[r] = (devido[c.p]?.[r] ?? 0) + 1;
      else x.ouro[c.p] += 2;
    }
  });
  const recebeu = new Set<string>();
  for (const r of RECURSOS) {
    const quem = Object.keys(devido).filter((p) => devido[p][r]);
    const total = quem.reduce((s, p) => s + devido[p][r]!, 0);
    const tenho = G.banco[r] ?? 0;
    if (!total || (total > tenho && quem.length > 1)) continue;
    for (const p of quem) {
      const n = Math.min(devido[p][r]!, tenho);
      if (n) {
        transferir(G.banco, G.jog[p].res, { [r]: n });
        recebeu.add(p);
      }
    }
  }
  for (const p of Object.keys(G.jog)) if (!recebeu.has(p)) x.ouro[p] += 1;
}

export function rolar(c: Cx) {
  const { G } = c;
  if (G.fase !== 'rolar' || !souEu(c)) return false;
  const a = c.dado();
  const b = c.dado();
  G.dados = [a, b];
  anotar(G, `{${c.eu}} rolou ${a + b}.`);
  if (a + b !== 7) {
    producao(G, a + b);
    G.fase = 'acao';
    return true;
  }
  G.descartar = {};
  for (const [p, j] of Object.entries(G.jog)) if (qtd(j.res) > 7) G.descartar[p] = Math.floor(qtd(j.res) / 2);
  if (Object.keys(G.descartar).length) G.fase = 'descarte';
  else abrirPirata(G, 'acao');
  return true;
}

/** Sem covis (Terra a Vista) nao ha pirata. */
function abrirPirata(G: Estado, volta: 'acao' | 'movimento') {
  ex(G).voltaPirata = volta;
  G.fase = G.cfg.cenario !== 'terra' && locaisPirata(G).length ? 'onca' : volta;
}

export function descartar(c: Cx, cartas: Mao) {
  const { G, eu } = c;
  const n = G.descartar[eu];
  if (G.fase !== 'descarte' || !n || !maoValida(cartas) || qtd(cartas) !== n || !tem(G.jog[eu].res, cartas)) return false;
  transferir(G.jog[eu].res, G.banco, cartas);
  delete G.descartar[eu];
  if (!Object.keys(G.descartar).length) abrirPirata(G, 'acao');
  return true;
}

/** Hexes de agua que nao encostam na ilha inicial. */
export function locaisPirata(G: Estado) {
  const g = geoDe(G);
  const ini = ex(G).inicial;
  return G.tiles.map((_, h) => h).filter((h) => h !== G.pirata && (G.tiles[h].t === 'mar' || G.tiles[h].t === 'cardume') && !g.hexes[h].viz.some((o) => ini.includes(o)));
}
export const vitimasPirata = (G: Estado, h: number, p: string) => [...new Set(ex(G).navios.filter((n) => n.p !== p && geoDe(G).arestas[n.e].hexes.includes(h) && (qtd(G.jog[n.p].res) > 0 || (G.jog[n.p].nRes ?? 0) > 0 || ex(G).ouro[n.p] > 0)).map((n) => n.p))];

export function moverPirata(c: Cx, h: number, alvo?: string) {
  const { G, eu } = c;
  if (G.fase !== 'onca' || !souEu(c) || !locaisPirata(G).includes(h)) return false;
  const vit = vitimasPirata(G, h, eu);
  if (vit.length && !vit.includes(alvo!)) return false;
  const x = ex(G);
  G.pirata = h;
  x.pirata = eu;
  x.fardos = x.fardos.filter((f) => f !== h);
  if (vit.length) {
    const res = G.jog[alvo!].res;
    const cartas = RECURSOS.flatMap((r) => rep(r, res[r] ?? 0));
    if (cartas.length) transferir(res, G.jog[eu].res, { [cartas[c.sorteio(cartas.length)]]: 1 });
    else {
      x.ouro[alvo!]--;
      x.ouro[eu]++;
    }
  }
  anotar(G, `{${eu}} posicionou o navio pirata.`);
  G.fase = x.voltaPirata;
  return true;
}

// ---------- Acao ----------

function pagar(G: Estado, p: string, custo: Mao) {
  if (!tem(G.jog[p].res, custo)) return false;
  transferir(G.jog[p].res, G.banco, custo);
  return true;
}

export function construir(c: Cx, tipo: 'estrada' | 'vila' | 'porto', id: number) {
  const { G, eu } = c;
  if (!emAcao(c) || !Number.isInteger(id)) return false;
  const est = G.jog[eu].estoque;
  if (tipo === 'estrada') {
    if (!est.estrada || !podeEstradaEP(G, eu, id) || !pagar(G, eu, CUSTO_EP.estrada)) return false;
    G.pa[id] = { p: eu, k: 'estrada' };
    est.estrada--;
  } else if (tipo === 'vila') {
    if (!est.vila || !vilasLivresEP(G, eu).includes(id) || !pagar(G, eu, CUSTO_EP.vila)) return false;
    G.pv[id] = { p: eu, k: 'vila' };
    est.vila--;
  } else if (tipo === 'porto') {
    const v = G.pv[id];
    if (!est.cidade || v?.p !== eu || v.k !== 'vila' || !costeiro(G, id) || !pagar(G, eu, CUSTO_EP.porto)) return false;
    v.k = 'cidade';
    est.cidade--;
    est.vila++;
  } else return false;
  anotar(G, `{${eu}} construiu.`);
  return true;
}

function devolver(G: Estado, p: string, peca: Peca) {
  if (peca === 'colono' || peca === 'tripulante') ex(G).estoque[p][peca]++;
}

export function construirNavio(c: Cx, e: number, desmontar?: number) {
  const { G, eu } = c;
  if (!emAcao(c) || !locaisNavio(G, eu).includes(e) || !tem(G.jog[eu].res, CUSTO_EP.navio)) return false;
  const x = ex(G);
  if (!G.jog[eu].estoque.navio) {
    const velho = navio(c, desmontar!);
    if (!velho) return false;
    for (const peca of velho.carga) devolver(G, eu, peca);
    x.navios = x.navios.filter((n) => n !== velho);
    G.jog[eu].estoque.navio++;
  }
  pagar(G, eu, CUSTO_EP.navio);
  const n: Navio = { id: x.proximo++, p: eu, e, carga: [], mov: 0, moveu: false, veloz: false, tentou: false, pagou: false };
  x.navios.push(n);
  G.jog[eu].estoque.navio--;
  anotar(G, `{${eu}} lançou um navio.`);
  explorar(c, n);
  return true;
}

/** Colono ou tripulante num porto, ou num navio encostado em porto. `tirar` libera espaco. */
export function recrutarPeca(c: Cx, tipo: 'colono' | 'tripulante', onde: { v?: number; navio?: number }, tirar?: number) {
  const { G, eu } = c;
  if (!emAcao(c) || (tipo !== 'colono' && tipo !== 'tripulante') || !onde || (tipo === 'tripulante' && !missoes(G).length)) return false;
  const x = ex(G);
  let carga: Peca[];
  if (onde.navio !== undefined) {
    const n = navio(c, onde.navio);
    if (!n || !portosDoNavio(G, n).length) return false;
    carga = n.carga;
  } else {
    if (G.pv[onde.v!]?.p !== eu || G.pv[onde.v!].k !== 'cidade') return false;
    carga = x.carga[onde.v!] ?? [];
  }
  const nova = [...carga];
  let fora: Peca | undefined;
  if (tirar !== undefined) {
    // So se nenhum porto nem navio encostado tiver lugar.
    const vagas = [...portosDe(G, eu).map((v) => x.carga[v] ?? []), ...meusNavios(G, eu).filter((n) => portosDoNavio(G, n).length).map((n) => n.carga)];
    if (vagas.some((l) => cabe([...l, tipo]))) return false;
    if (!Number.isInteger(tirar) || tirar < 0 || tirar >= nova.length) return false;
    fora = nova.splice(tirar, 1)[0];
  }
  nova.push(tipo);
  if (!cabe(nova) || !(x.estoque[eu][tipo] + (fora === tipo ? 1 : 0)) || !pagar(G, eu, CUSTO_EP[tipo])) return false;
  if (fora) devolver(G, eu, fora);
  x.estoque[eu][tipo]--;
  if (onde.navio !== undefined) navio(c, onde.navio)!.carga = nova;
  else x.carga[onde.v!] = nova;
  return true;
}

export function trocarReserva(c: Cx, dar: Recurso, pede: Recurso | 'ouro') {
  const { G, eu } = c;
  if (!emAcao(c) || !RECURSOS.includes(dar) || (G.jog[eu].res[dar] ?? 0) < 3) return false;
  if (pede === 'ouro') ex(G).ouro[eu]++;
  else if (RECURSOS.includes(pede) && pede !== dar && G.banco[pede]! > 0) transferir(G.banco, G.jog[eu].res, { [pede]: 1 });
  else return false;
  transferir(G.jog[eu].res, G.banco, { [dar]: 3 });
  return true;
}

export function comprarComOuro(c: Cx, r: Recurso) {
  const { G, eu } = c;
  const x = ex(G);
  if (!emAcao(c) || x.compras >= 2 || x.ouro[eu] < 2 || !RECURSOS.includes(r) || !(G.banco[r]! > 0)) return false;
  x.ouro[eu] -= 2;
  x.compras++;
  transferir(G.banco, G.jog[eu].res, { [r]: 1 });
  return true;
}

export const vezesOuroRapido = (G: Estado, p: string) => Object.values(ex(G).fazendas).filter((f) => f.bonus === 'ouro' && f.quem.includes(p)).length;
export function ouroRapido(c: Cx, r: Recurso) {
  const { G, eu } = c;
  const x = ex(G);
  if (!emAcao(c) || x.ligeiro >= vezesOuroRapido(G, eu) || !RECURSOS.includes(r) || !(G.jog[eu].res[r]! > 0)) return false;
  transferir(G.jog[eu].res, G.banco, { [r]: 1 });
  x.ouro[eu]++;
  x.ligeiro++;
  return true;
}

// Troca entre jogadores: recursos e moedas.
const CHAVES_TROCA = [...RECURSOS, 'ouro'];
const posse = (G: Estado, p: string): Mao => ({ ...G.jog[p].res, ouro: ex(G).ouro[p] });

export function propor(c: Cx, dar: Mao, pede: Mao) {
  const { G, eu } = c;
  if (!emAcao(c) || !maoValida(dar, CHAVES_TROCA) || !maoValida(pede, CHAVES_TROCA) || !qtd(dar) || !qtd(pede) || !tem(posse(G, eu), dar)) return false;
  if (Object.keys(dar).some((k) => (dar as Record<string, number>)[k] > 0 && (pede as Record<string, number>)[k] > 0)) return false;
  ex(G).oferta = { dar, pede, aceitos: [] };
  return true;
}
export function aceitar(c: Cx) {
  const { G, eu } = c;
  const o = ex(G).oferta;
  if (G.fase !== 'acao' || !o || eu === c.atual || o.aceitos.includes(eu) || !tem(posse(G, eu), o.pede)) return false;
  o.aceitos.push(eu);
  return true;
}
export function fechar(c: Cx, com: string) {
  const { G, eu } = c;
  const x = ex(G);
  const o = x.oferta;
  if (!emAcao(c) || !o || !o.aceitos.includes(com) || !tem(posse(G, eu), o.dar) || !tem(posse(G, com), o.pede)) return false;
  const passar = (de: string, para: string, m: Mao) => {
    const { ouro = 0, ...res } = m as Mao & { ouro?: number };
    transferir(G.jog[de].res, G.jog[para].res, res as Mao);
    x.ouro[de] -= ouro;
    x.ouro[para] += ouro;
  };
  passar(eu, com, o.dar);
  passar(com, eu, o.pede);
  x.oferta = null;
  anotar(G, `{${eu}} trocou com {${com}}.`);
  return true;
}

export function irMovimento(c: Cx) {
  if (!emAcao(c)) return false;
  ex(c.G).oferta = null;
  prepararMovimento(c.G, c.eu);
  c.G.fase = 'movimento';
  return true;
}

// ---------- Movimento ----------

const juntoPirata = (G: Estado, e: number, p: string) => G.pirata !== null && ex(G).pirata !== p && geoDe(G).arestas[e].hexes.includes(G.pirata);

/** Destinos ao alcance: aresta -> { passos, tributo }. Parar em terra nova encerra o caminho. */
export function destinos(G: Estado, n: Navio): Map<number, { passos: number; tributo: boolean }> {
  const out = new Map<number, { passos: number; tributo: boolean }>();
  if (n.mov <= 0) return out;
  const g = geoDe(G);
  const podePagar = n.pagou || ex(G).ouro[n.p] >= 1;
  // Primeiro os caminhos sem tributo, depois os que pagam.
  for (const comTributo of [false, true]) {
    if (comTributo && !podePagar) break;
    const deve = (e: number) => !n.pagou && juntoPirata(G, e, n.p);
    if (!comTributo && deve(n.e)) continue;
    const dist = new Map([[n.e, 0]]);
    const fila = [n.e];
    for (let i = 0; i < fila.length; i++) {
      const e = fila[i];
      const d = dist.get(e)!;
      const nevoa = vertsDaAresta(G, e).some((v) => g.verts[v].hexes.some((h) => G.tiles[h].t === 'nevoa'));
      if (d >= n.mov || (e !== n.e && nevoa)) continue;
      for (const v of vertsDaAresta(G, e)) {
        for (const o of g.verts[v].arestas) {
          if (dist.has(o) || !arestaNavio(G, o) || (!comTributo && deve(o))) continue;
          dist.set(o, d + 1);
          fila.push(o);
        }
      }
    }
    for (const [e, passos] of dist) if (e !== n.e && naviosNa(G, e) < 2 && !out.has(e)) out.set(e, { passos, tributo: comTributo });
  }
  return out;
}

/** Trocar de navio encerra o movimento do anterior. */
function ativar(G: Estado, n: Navio) {
  const x = ex(G);
  if (x.ativo !== null && x.ativo !== n.id) {
    const a = x.navios.find((o) => o.id === x.ativo);
    if (a) a.mov = 0;
  }
  x.ativo = n.id;
}

export function navegar(c: Cx, id: number, e: number) {
  const { G, eu } = c;
  const n = emMov(c) ? navio(c, id) : undefined;
  if (!n) return false;
  const d = destinos(G, n).get(e);
  if (!d) return false;
  ativar(G, n);
  if (d.tributo) {
    ex(G).ouro[eu]--;
    n.pagou = true;
    anotar(G, `{${eu}} pagou tributo ao pirata.`);
  }
  n.e = e;
  n.mov -= d.passos;
  n.moveu = true;
  explorar(c, n);
  return true;
}

export function acelerar(c: Cx, id: number) {
  const n = emMov(c) ? navio(c, id) : undefined;
  if (!n || n.veloz || (n.moveu && ex(c.G).ativo !== id) || !pagar(c.G, c.eu, { la: 1 })) return false;
  n.veloz = true;
  n.mov += 2;
  return true;
}

export const prontoParaExpulsar = (G: Estado, n: Navio) => G.pirata !== null && ex(G).pirata !== n.p && !n.moveu && !n.tentou && hexesDoNavio(G, n).includes(G.pirata);
export function expulsar(c: Cx, id: number) {
  const { G, eu } = c;
  const n = emMov(c) ? navio(c, id) : undefined;
  if (!n || !prontoParaExpulsar(G, n)) return false;
  n.tentou = true;
  const d = c.dado();
  const vale = [6, ...Object.values(ex(G).fazendas).filter((f) => f.bonus === 'pirata' && f.quem.includes(eu)).map((f) => f.dado!)];
  anotar(G, `{${eu}} atacou o pirata e tirou ${d}.`);
  if (vale.includes(d)) {
    ex(G).pirata = null;
    abrirPirata(G, 'movimento');
  }
  return true;
}

/** Sobe e desce pecas entre o navio e o porto encostado (indices em cada carga). */
export function carregar(c: Cx, id: number, v: number, sobem: number[], descem: number[]) {
  const { G, eu } = c;
  const n = emMov(c) || emAcao(c) ? navio(c, id) : undefined;
  if (!n || !portosDoNavio(G, n).includes(v) || !Array.isArray(sobem) || !Array.isArray(descem) || !(sobem.length + descem.length)) return false;
  const porto = ex(G).carga[v] ?? [];
  const ok = (l: number[], a: Peca[]) => new Set(l).size === l.length && l.every((i) => Number.isInteger(i) && i >= 0 && i < a.length);
  if (!ok(sobem, porto) || !ok(descem, n.carga)) return false;
  const noNavio = [...n.carga.filter((_, i) => !descem.includes(i)), ...porto.filter((_, i) => sobem.includes(i))];
  const noPorto = [...porto.filter((_, i) => !sobem.includes(i)), ...n.carga.filter((_, i) => descem.includes(i))];
  if (!cabe(noNavio) || !cabe(noPorto)) return false;
  n.carga = noNavio;
  ex(G).carga[v] = noPorto;
  return true;
}

export const locaisDesembarque = (G: Estado, n: Navio) => (n.carga.includes('colono') && G.jog[n.p].estoque.vila ? vertsDaAresta(G, n.e).filter((v) => podeVilaEP(G, n.p, v)) : []);
export function desembarcar(c: Cx, id: number, v: number) {
  const { G, eu } = c;
  const n = emMov(c) ? navio(c, id) : undefined;
  if (!n || !locaisDesembarque(G, n).includes(v)) return false;
  for (const peca of n.carga) devolver(G, eu, peca);
  ex(G).navios = ex(G).navios.filter((o) => o !== n);
  G.jog[eu].estoque.navio++;
  G.pv[v] = { p: eu, k: 'vila' };
  G.jog[eu].estoque.vila--;
  anotar(G, `{${eu}} fundou uma vila em terra nova.`);
  return true;
}

export const covisAoAlcance = (G: Estado, n: Navio) => hexesDoNavio(G, n).filter((h) => ex(G).covis[h] && !ex(G).covis[h].tomado && qtd(ex(G).covis[h].trip) < 3);
export function atacar(c: Cx, id: number, h: number) {
  const { G, eu } = c;
  const n = emMov(c) ? navio(c, id) : undefined;
  if (!n || !covisAoAlcance(G, n).includes(h) || !n.carga.includes('tripulante')) return false;
  const covil = ex(G).covis[h];
  while (n.carga.includes('tripulante') && qtd(covil.trip) < 3) {
    n.carga.splice(n.carga.indexOf('tripulante'), 1);
    covil.trip[eu] = (covil.trip[eu] ?? 0) + 1;
  }
  return true;
}

/** Tripulantes que sobraram num covil tomado voltam a bordo. */
export const tripulantesParaRecolher = (G: Estado, n: Navio) => (cabe([...n.carga, 'tripulante']) ? hexesDoNavio(G, n).filter((h) => ex(G).covis[h]?.tomado && ex(G).covis[h].trip[n.p] > 0) : []);
export function recolher(c: Cx, id: number, h: number) {
  const { G, eu } = c;
  const n = emMov(c) ? navio(c, id) : undefined;
  if (!n || !tripulantesParaRecolher(G, n).includes(h)) return false;
  ex(G).covis[h].trip[eu]--;
  n.carga.push('tripulante');
  return true;
}

export const fazendasAoAlcance = (G: Estado, n: Navio) => (n.carga.includes('tripulante') ? hexesDoNavio(G, n).filter((h) => { const f = G.tiles[h].t === 'fazenda' ? ex(G).fazendas[h] : null; return !!f && f.sacos > 0 && !f.quem.includes(n.p); }) : []);
export function especiaria(c: Cx, id: number, h: number) {
  const { G, eu } = c;
  const n = emMov(c) ? navio(c, id) : undefined;
  if (!n || !fazendasAoAlcance(G, n).includes(h)) return false;
  const f = ex(G).fazendas[h];
  n.carga.splice(n.carga.indexOf('tripulante'), 1, 'especiaria');
  f.quem.push(eu);
  f.sacos--;
  // Vento em popa vale ja nesta vez.
  if (f.bonus === 'vento') for (const o of meusNavios(G, eu)) if (o.mov > 0 || !o.moveu) o.mov++;
  anotar(G, `{${eu}} carregou especiaria.`);
  return true;
}

export function rolarPeixe(c: Cx) {
  const { G } = c;
  const x = ex(G);
  if (!emMov(c) || x.pescou || !missoes(G).includes('peixe')) return false;
  x.pescou = true;
  const d = c.dado();
  anotar(G, `Os cardumes: saiu ${d}.`);
  const h = Number(Object.keys(x.cardumes).find((k) => x.cardumes[Number(k)] === d && G.tiles[Number(k)].t === 'cardume') ?? -1);
  if (h >= 0 && h !== G.pirata && !x.fardos.includes(h) && x.fardos.length + x.navios.concat().flatMap((n) => n.carga).filter((p) => p === 'peixe').length + Object.values(x.carga).flat().filter((p) => p === 'peixe').length < 6) x.fardos.push(h);
  return true;
}

export const podePescar = (G: Estado, n: Navio) => cabe([...n.carga, 'peixe']) ? hexesDoNavio(G, n).find((h) => ex(G).fardos.includes(h)) : undefined;
export function pescar(c: Cx, id: number) {
  const n = emMov(c) ? navio(c, id) : undefined;
  const h = n && podePescar(c.G, n);
  if (!n || h === undefined) return false;
  ex(c.G).fardos = ex(c.G).fardos.filter((f) => f !== h);
  n.carga.push('peixe');
  return true;
}

export const noConselho = (G: Estado, n: Navio) => G.tiles[ex(G).conselho].t === 'conselho' && hexesDoNavio(G, n).includes(ex(G).conselho);
export function entregar(c: Cx, id: number) {
  const { G, eu } = c;
  const n = emMov(c) ? navio(c, id) : undefined;
  if (!n || !noConselho(G, n) || !n.carga.some((x) => x === 'peixe' || x === 'especiaria')) return false;
  for (const x of n.carga) if (x === 'peixe' || x === 'especiaria') avancar(G, x, eu);
  n.carga = n.carga.filter((x) => x !== 'peixe' && x !== 'especiaria');
  anotar(G, `{${eu}} entregou ao Conselho.`);
  return true;
}

/** Covis com 3 tripulantes caem no fim do movimento. */
function resolverCovis(c: Cx) {
  const { G } = c;
  for (const covil of Object.values(ex(G).covis)) {
    if (covil.tomado || qtd(covil.trip) < 3) continue;
    covil.tomado = true;
    const quem = c.ordem.map((_, i) => prox(c.ordem, c.atual, i)).filter((p) => covil.trip[p]);
    for (const p of quem) {
      ex(G).ouro[p] += 2;
      avancar(G, 'covis', p);
    }
    let empate = quem;
    for (let k = 0; empate.length > 1 && k < 50; k++) {
      const nota = empate.map((p) => c.dado() + (k ? 0 : covil.trip[p]));
      let melhores = empate.filter((_, i) => nota[i] === Math.max(...nota));
      // Empate: quem pos mais tripulantes.
      if (!k && melhores.length > 1) {
        const mais = Math.max(...melhores.map((p) => covil.trip[p]));
        melhores = melhores.filter((p) => covil.trip[p] === mais);
      }
      empate = melhores;
    }
    const heroi = empate[0];
    avancar(G, 'covis', heroi);
    covil.trip[heroi]--;
    ex(G).estoque[heroi].tripulante++;
    anotar(G, `Um covil caiu! {${heroi}} foi o herói.`);
  }
}

export function passar(c: Cx) {
  const { G, eu } = c;
  if (!emMov(c) && !emAcao(c)) return false;
  const x = ex(G);
  resolverCovis(c);
  // Um covil tomado agora pode dar a vitoria a quem esta na vez.
  conferirVitoria(G, eu);
  if (G.vencedor) return true;
  Object.assign(x, { compras: 0, ligeiro: 0, ativo: null, pescou: false, oferta: null });
  G.turno++;
  G.fase = 'rolar';
  G.dados = null;
  c.passarPara(prox(c.ordem, eu, 1));
  return true;
}
