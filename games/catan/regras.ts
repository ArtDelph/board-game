// Regras do jogo base. Cada jogada devolve false quando e invalida.
import { CENARIOS, type Cenario } from './mar';
import * as CK from './cidades';
import * as MB from './mercadores';
import * as EX from './exploradores';
import {
  CUSTOS, NOME, PRODUTO, RECURSOS, anotar, geoDe, maoValida, qtd, somar, tem, transferir,
  type Carta, type Estado, type Mao, type Recurso,
} from './estado';

export interface Rnd { D6: (n?: number) => number[] | number; Die: (n: number) => number }
export interface Cx {
  G: Estado;
  eu: string;
  atual: string;
  ordem: string[];
  dado: () => number;
  /** Sorteia inteiro em [0, n). */
  sorteio: (n: number) => number;
  passarPara: (p: string) => void;
}

export const prox = (ordem: string[], p: string, d = 1) => ordem[(ordem.indexOf(p) + d + ordem.length) % ordem.length];
const minhaVez = (c: Cx) => c.eu === c.atual;

// ---------- Construcao ----------

export function regraDistancia(G: Estado, v: number) {
  return !G.pv[v] && geoDe(G).verts[v].adj.every((w) => !G.pv[w]);
}

/** A aresta toca terra (estradas nao vao pelo mar aberto). */
export function arestaDeTerra(G: Estado, e: number) {
  return geoDe(G).arestas[e].hexes.some((h) => G.tiles[h].t !== 'mar' && G.tiles[h].t !== 'nevoa');
}
export function verticeDeTerra(G: Estado, v: number) {
  return geoDe(G).verts[v].hexes.some((h) => G.tiles[h].t !== 'mar' && G.tiles[h].t !== 'nevoa');
}

export type Via = 'estrada' | 'navio';
const tipoVia = (k: 'estrada' | 'navio' | 'ponte'): Via => (k === 'navio' ? 'navio' : 'estrada');
export const arestaDeMar = (G: Estado, e: number) => geoDe(G).arestas[e].hexes.some((h) => G.tiles[h].t === 'mar');
export const juntoAoPirata = (G: Estado, e: number) => G.pirata !== null && geoDe(G).arestas[e].hexes.includes(G.pirata);

/** A peca se liga a outra minha do mesmo tipo (ou a minha vila) sem atravessar construcao alheia. */
export function liga(G: Estado, p: string, e: number, via: Via, fora = -1) {
  const g = geoDe(G);
  const { a, b } = g.arestas[e];
  return [a, b].some((v) => {
    const c = G.pv[v];
    if (c) return c.p === p;
    if (G.cav[v] && G.cav[v].p !== p) return false;
    return g.verts[v].arestas.some((o) => o !== e && o !== fora && G.pa[o]?.p === p && tipoVia(G.pa[o].k) === via);
  });
}

export function podeEstrada(G: Estado, p: string, e: number) {
  return Number.isInteger(e) && !!geoDe(G).arestas[e] && !G.pa[e] && !MB.ehPonte(G, e) && arestaDeTerra(G, e) && liga(G, p, e, 'estrada');
}
export function podeNavio(G: Estado, p: string, e: number, fora = -1) {
  return G.cfg.expansao === 'mar' && Number.isInteger(e) && !!geoDe(G).arestas[e] && !G.pa[e] && arestaDeMar(G, e) && !juntoAoPirata(G, e) && liga(G, p, e, 'navio', fora);
}
export const naviosLivres = (G: Estado, p: string) => geoDe(G).arestas.map((_, e) => e).filter((e) => podeNavio(G, p, e));
/** Ainda ha onde por uma peca de graca. */
const sobraVia = (G: Estado, p: string) => (G.jog[p].estoque.estrada > 0 && arestasLivres(G, p).length > 0) || (G.jog[p].estoque.navio > 0 && naviosLivres(G, p).length > 0);

/** Navios que ficam entre duas construcoes minhas (rota fechada). */
function fechados(G: Estado, p: string) {
  const g = geoDe(G);
  const out = new Set<number>();
  const meus = Object.keys(G.pv).map(Number).filter((v) => G.pv[v].p === p);
  for (const ini of meus) {
    const trilha: number[] = [];
    const vistos = new Set([ini]);
    const andar = (v: number) => {
      for (const e of g.verts[v].arestas) {
        if (G.pa[e]?.p !== p || G.pa[e].k !== 'navio') continue;
        const w = g.arestas[e].a === v ? g.arestas[e].b : g.arestas[e].a;
        if (vistos.has(w)) continue;
        trilha.push(e);
        if (G.pv[w]?.p === p) trilha.forEach((x) => out.add(x));
        else {
          vistos.add(w);
          andar(w);
          vistos.delete(w);
        }
        trilha.pop();
      }
    };
    andar(ini);
  }
  return out;
}

/** Navios que podem ser movidos agora (ponta aberta, rota aberta, longe do pirata, nao recem-feito). */
export function naviosMoveis(G: Estado, p: string): number[] {
  if (G.moveuNavio) return [];
  const g = geoDe(G);
  const presos = fechados(G, p);
  return Object.keys(G.pa).map(Number).filter((e) => {
    if (G.pa[e].p !== p || G.pa[e].k !== 'navio' || presos.has(e) || G.novos.includes(e) || juntoAoPirata(G, e)) return false;
    const { a, b } = g.arestas[e];
    return [a, b].some((v) => G.pv[v]?.p !== p && !g.verts[v].arestas.some((o) => o !== e && G.pa[o]?.p === p && G.pa[o].k === 'navio'));
  });
}
export const destinosDoNavio = (G: Estado, p: string, de: number) => geoDe(G).arestas.map((_, e) => e).filter((e) => e !== de && podeNavio(G, p, e, de));

/** Revela os hexes de neblina tocados pela aresta e paga a descoberta. */
function descobrir(G: Estado, p: string, e: number) {
  const g = geoDe(G);
  const { a, b } = g.arestas[e];
  for (const h of [...g.verts[a].hexes, ...g.verts[b].hexes]) {
    if (G.tiles[h].t !== 'nevoa') continue;
    const x = G.nevoa.pop();
    G.tiles[h].t = x?.t ?? 'mar';
    G.tiles[h].n = x?.n ?? 0;
    anotar(G, `{${p}} descobriu um lugar novo.`);
    const r = PRODUTO[G.tiles[h].t];
    if (r && G.banco[r]! > 0) transferir(G.banco, G.jog[p].res, { [r]: 1 });
    else if (G.tiles[h].t === 'ouro') pedirOuro(G, { [p]: 1 });
  }
}

function pedirOuro(G: Estado, quem: Record<string, number>) {
  if (!RECURSOS.some((r) => G.banco[r])) return;
  for (const [p, n] of Object.entries(quem)) G.ouro[p] = (G.ouro[p] ?? 0) + n;
  if (qtd(G.ouro) && G.fase !== 'ouro') {
    G.aposOuro = G.fase;
    G.fase = 'ouro';
  }
}

export function escolherOuro(c: Cx, cartas: Mao) {
  const { G, eu } = c;
  const n = G.ouro[eu];
  const sobra = RECURSOS.reduce((s, r) => s + (G.banco[r] ?? 0), 0);
  if (G.fase !== 'ouro' || !n || !maoValida(cartas) || qtd(cartas) !== Math.min(n, sobra) || !tem(G.banco, cartas)) return false;
  transferir(G.banco, G.jog[eu].res, cartas);
  delete G.ouro[eu];
  if (!RECURSOS.some((r) => G.banco[r])) G.ouro = {};
  if (!Object.keys(G.ouro).length) G.fase = G.aposOuro;
  anotar(G, `{${eu}} escolheu no garimpo.`);
  return true;
}

/** Coloca a peca e resolve novidades (navio novo, neblina, Maior Caminho). */
function assentarVia(G: Estado, p: string, e: number, via: Via) {
  G.pa[e] = { p, k: via };
  G.jog[p].estoque[via]--;
  if (via === 'navio') G.novos.push(e);
  if (G.nevoa.length) descobrir(G, p, e);
}

export function moverNavio(c: Cx, de: number, para: number) {
  const { G, eu } = c;
  if (G.fase !== 'acao' || c.eu !== c.atual || !naviosMoveis(G, eu).includes(de) || !destinosDoNavio(G, eu, de).includes(para)) return false;
  delete G.pa[de];
  G.pa[para] = { p: eu, k: 'navio' };
  G.moveuNavio = true;
  anotar(G, `{${eu}} moveu um navio.`);
  if (G.nevoa.length) descobrir(G, eu, para);
  atualizarCaminho(G);
  return true;
}
export function podeVila(G: Estado, p: string, v: number, inicial = false) {
  const g = geoDe(G);
  if (!Number.isInteger(v) || !g.verts[v] || !verticeDeTerra(G, v) || !regraDistancia(G, v)) return false;
  if (inicial && G.areaInicial.length && !g.verts[v].hexes.some((h) => G.areaInicial.includes(h) && G.tiles[h].t !== 'mar')) return false;
  if (inicial && g.verts[v].hexes.some((h) => G.tiles[h].t === 'nevoa')) return false;
  if (G.cav[v]) return false;
  return inicial || g.verts[v].arestas.some((e) => G.pa[e]?.p === p);
}

export const arestasLivres = (G: Estado, p: string) => geoDe(G).arestas.map((_, e) => e).filter((e) => podeEstrada(G, p, e));
export const vilasPossiveis = (G: Estado, p: string, inicial = false) => geoDe(G).verts.map((_, v) => v).filter((v) => podeVila(G, p, v, inicial));

// ---------- Maior caminho / comitiva / pontos ----------

/** Maior trilha sem repetir aresta; construcao alheia interrompe. */
export function caminhoDe(G: Estado, p: string): number {
  const g = geoDe(G);
  const minhas = Object.keys(G.pa).map(Number).filter((e) => G.pa[e].p === p);
  const usadas = new Set<number>();
  let melhor = 0;
  const andar = (v: number, n: number, via: Via | null) => {
    if (n > melhor) melhor = n;
    const dono = G.pv[v]?.p ?? G.cav[v]?.p;
    if (n > 0 && dono && dono !== p) return;
    for (const e of g.verts[v].arestas) {
      if (usadas.has(e) || G.pa[e]?.p !== p) continue;
      // Estrada e navio so se emendam numa construcao minha.
      if (via && tipoVia(G.pa[e].k) !== via && G.pv[v]?.p !== p) continue;
      usadas.add(e);
      const { a, b } = g.arestas[e];
      // Caravanas: estrada com camelo vale 2.
      andar(a === v ? b : a, n + (G.camelos?.[e] !== undefined ? 2 : 1), tipoVia(G.pa[e].k));
      usadas.delete(e);
    }
  };
  const inicios = new Set<number>();
  for (const e of minhas) inicios.add(g.arestas[e].a).add(g.arestas[e].b);
  for (const v of inicios) andar(v, 0, null);
  return melhor;
}

export function atualizarCaminho(G: Estado) {
  const lens = Object.keys(G.jog).map((p) => [p, caminhoDe(G, p)] as const);
  const max = Math.max(...lens.map((l) => l[1]));
  const lideres = lens.filter((l) => l[1] === max).map((l) => l[0]);
  const antes = G.caminho;
  if (max < 5) G.caminho = null;
  else if (!antes || !lideres.includes(antes)) G.caminho = lideres.length === 1 ? lideres[0] : null;
  if (G.caminho !== antes) anotar(G, G.caminho ? `{${G.caminho}} tem o Maior Caminho (${max}).` : 'O Maior Caminho ficou sem dono.');
}

function atualizarComitiva(G: Estado, p: string) {
  const n = G.jog[p].vaq;
  if (n >= 3 && p !== G.comitiva && (!G.comitiva || n > G.jog[G.comitiva].vaq)) {
    G.comitiva = p;
    anotar(G, `{${p}} tem a Maior Comitiva.`);
  }
}

/** Pontos visiveis; com `tudo`, soma os marcos escondidos. */
export function pontos(G: Estado, p: string, tudo = true): number {
  let n = 0;
  for (const c of Object.values(G.pv)) if (c.p === p) n += c.k === 'cidade' ? 2 : 1;
  if (G.caminho === p) n += 2;
  if (G.comitiva === p) n += 2;
  n += CK.TRILHAS.filter((t) => G.metro[t]?.p === p).length * 2 + (G.mascate?.p === p ? 1 : 0) + G.jog[p].vp;
  if (G.cfg.expansao === 'mar') n += (G.premios[p]?.length ?? 0) * CENARIOS[G.cfg.cenario as Cenario].bonus;
  n += MB.pontosExtra(G, p) + EX.pontosMissao(G, p);
  if (tudo) n += G.jog[p].dev.filter((d) => d.c === 'marco').length;
  return n;
}

/** Vence quem tiver a meta na propria vez (inclusive como jogador 2). */
export function conferirVitoria(G: Estado, atual: string) {
  if (G.vencedor || G.fase === 'inicio') return;
  if (pontos(G, atual) >= MB.metaDe(G, atual)) {
    G.vencedor = atual;
    anotar(G, `{${atual}} venceu com ${pontos(G, atual)} pontos!`);
  }
}

// ---------- Preparacao ----------

export function porVila(c: Cx, v: number) {
  const { G, eu } = c;
  const ini = G.inicio;
  if (G.fase !== 'inicio' || !ini || !minhaVez(c) || ini.vila !== null || !podeVila(G, eu, v, true)) return false;
  // Cidades e Cavaleiros: a segunda construcao ja e uma cidade.
  const k = CK.ehCK(G) && ini.i >= G.n ? 'cidade' : 'vila';
  G.pv[v] = { p: eu, k };
  G.jog[eu].estoque[k]--;
  if (G.ilha.length) (G.casa[eu] ??= []).push(...geoDe(G).verts[v].hexes.map((h) => G.ilha[h]).filter((i) => i >= 0));
  ini.vila = v;
  MB.moedaPorObra(G, eu, 'vila', v);
  MB.atualizarMestre(G);
  if (ini.i >= G.n && G.peixes) {
    const perto = G.pesqueiros!.some((q) => q.v.includes(v)) || geoDe(G).verts[v].hexes.includes(G.lago!);
    if (perto) MB.fichaInicial(c);
  }
  if (ini.i >= G.n) {
    const ganho: Mao = {};
    for (const h of geoDe(G).verts[v].hexes) {
      const r = PRODUTO[G.tiles[h].t];
      if (r && G.banco[r]! > (ganho[r] ?? 0)) ganho[r] = (ganho[r] ?? 0) + 1;
    }
    transferir(G.banco, G.jog[eu].res, ganho);
  }
  anotar(G, `{${eu}} fundou uma ${k}.`);
  return true;
}

export function porEstrada(c: Cx, e: number, via: Via = 'estrada') {
  const { G, eu } = c;
  const ini = G.inicio;
  if (G.fase !== 'inicio' || !ini || !minhaVez(c) || ini.vila === null) return false;
  if (G.pa[e] || !geoDe(G).verts[ini.vila].arestas.includes(e) || MB.ehPonte(G, e)) return false;
  if (via === 'navio' ? G.cfg.expansao !== 'mar' || !arestaDeMar(G, e) || juntoAoPirata(G, e) : via !== 'estrada' || !arestaDeTerra(G, e)) return false;
  // Na preparacao nada se encosta na neblina.
  const pontas = geoDe(G).arestas[e];
  if ([pontas.a, pontas.b].some((v) => geoDe(G).verts[v].hexes.some((h) => G.tiles[h].t === 'nevoa'))) return false;
  assentarVia(G, eu, e, via);
  MB.moedaPorObra(G, eu, 'estrada', e);
  ini.vila = null;
  ini.i++;
  if (ini.i >= ini.ordem.length) {
    G.inicio = null;
    G.fase = 'rolar';
    G.novos = [];
    G.p1 = ini.ordem[0];
    c.passarPara(G.p1);
  } else c.passarPara(ini.ordem[ini.i]);
  return true;
}

// ---------- Producao e onca ----------

export function producao(G: Estado, soma: number) {
  const g = geoDe(G);
  const devido: Record<string, Mao> = {};
  const garimpo: Record<string, number> = {};
  G.tiles.forEach((t, h) => {
    if (t.t === 'ouro' && t.n === soma && G.onca !== h) for (const v of g.hexes[h].v) {
      const c = G.pv[v];
      if (c) garimpo[c.p] = (garimpo[c.p] ?? 0) + (c.k === 'cidade' ? 2 : 1);
    }
    const r = PRODUTO[t.t];
    if (!r || (t.n !== soma && !(soma === 2 && G.duplo === h)) || G.onca === h) return;
    for (const v of g.hexes[h].v) {
      const c = G.pv[v];
      if (!c) continue;
      somar((devido[c.p] ??= {}), CK.ehCK(G) ? CK.rendimento(c.k, r) : { [r]: c.k === 'cidade' ? 2 : 1 });
    }
  });
  const receberam = new Set<string>();
  for (const r of CK.chavesDe(G)) {
    const quem = Object.keys(devido).filter((p) => devido[p][r]);
    const total = quem.reduce((s, p) => s + devido[p][r]!, 0);
    if (total > G.banco[r]! && quem.length > 1) {
      for (const p of quem) delete devido[p][r];
      anotar(G, `A reserva de ${NOME[r]} não dá para todos: ninguém recebe.`);
    } else if (total > G.banco[r]!) devido[quem[0]][r] = G.banco[r];
  }
  for (const [p, d] of Object.entries(devido)) {
    if (!qtd(d)) continue;
    receberam.add(p);
    transferir(G.banco, G.jog[p].res, d);
    anotar(G, `{${p}} recebeu ${Object.entries(d).filter(([, n]) => n).map(([r, n]) => `${n} ${NOME[r]}`).join(', ')}.`);
  }
  if (qtd(garimpo)) pedirOuro(G, garimpo);
  // Aqueduto (Ciencia 3): quem nao recebeu nada escolhe 1 recurso.
  if (CK.ehCK(G)) {
    const secos = Object.keys(G.jog).filter((p) => G.jog[p].nivel.ciencia >= 3 && !receberam.has(p));
    if (secos.length) pedirOuro(G, Object.fromEntries(secos.map((p) => [p, 1])));
  }
}

export function rolar(c: Cx) {
  const { G, eu } = c;
  if (G.fase !== 'rolar' || !minhaVez(c)) return false;
  if (CK.ehCK(G)) {
    CK.rolar(c);
    return true;
  }
  const a = c.dado();
  const b = c.dado();
  G.dados = [a, b];
  anotar(G, `{${eu}} tirou ${a + b}.`);
  if (a + b !== 7) {
    G.fase = 'acao';
    producao(G, a + b);
    MB.pescar(c, a + b);
    return true;
  }
  G.volta = 'acao';
  G.aposDescarte = 'onca';
  G.descartar = {};
  for (const [p, j] of Object.entries(G.jog)) {
    const n = qtd(j.res);
    if (n > 7) G.descartar[p] = Math.floor(n / 2);
  }
  G.fase = qtd(G.descartar) ? 'descarte' : 'onca';
  return true;
}

export function descartar(c: Cx, cartas: Mao) {
  const { G, eu } = c;
  const n = G.descartar[eu];
  if (G.fase !== 'descarte' || !n || !maoValida(cartas, CK.chavesDe(G)) || qtd(cartas) !== n || !tem(G.jog[eu].res, cartas)) return false;
  transferir(G.jog[eu].res, G.banco, cartas);
  delete G.descartar[eu];
  anotar(G, `{${eu}} descartou ${n} cartas.`);
  if (!Object.keys(G.descartar).length) G.fase = G.aposDescarte;
  return true;
}

export function vitimas(G: Estado, hex: number, eu: string): string[] {
  const out = new Set<string>();
  if (G.tiles[hex]?.t === 'mar') {
    for (const e of geoDe(G).hexes[hex].e) {
      const n = G.pa[e];
      const j = n && G.jog[n.p];
      if (n?.k === 'navio' && n.p !== eu && (j!.nRes ?? qtd(j!.res)) > 0) out.add(n.p);
    }
    return [...out];
  }
  for (const v of geoDe(G).hexes[hex]?.v ?? []) {
    const c = G.pv[v];
    if (c && MB.protegido(G, c.p)) continue;
    const j = c && G.jog[c.p];
    if (c && c.p !== eu && (j!.nRes ?? qtd(j!.res)) > 0) out.add(c.p);
  }
  return [...out];
}

export function roubar(c: Cx, alvo: string) {
  const { G, eu } = c;
  const mao = G.jog[alvo].res;
  const cartas = Object.entries(mao).flatMap(([k, n]) => Array<string>(n ?? 0).fill(k));
  if (!cartas.length) return;
  const x = cartas[c.sorteio(cartas.length)];
  transferir(mao, G.jog[eu].res, { [x]: 1 });
  anotar(G, `{${eu}} roubou 1 carta de {${alvo}}.`);
}

export function moverOnca(c: Cx, hex: number, alvo?: string) {
  const { G, eu } = c;
  if (G.fase !== 'onca' || !minhaVez(c) || !Number.isInteger(hex)) return false;
  const t = G.tiles[hex];
  // Com o mar, mar = navio pirata (-1 tira o pirata do tabuleiro).
  const pirata = G.cfg.expansao === 'mar' && (hex === -1 || t?.t === 'mar');
  if (pirata) {
    if (hex === (G.pirata ?? -1)) return false;
  } else if (!t || t.t === 'mar' || t.t === 'nevoa' || !MB.hexAmigavel(G, hex)) return false;
  else if (hex === G.onca && !(G.cfg.amigavel && MB.ermo(t.t))) return false;
  const v = hex < 0 ? [] : vitimas(G, hex, eu);
  if (v.length ? !alvo || !v.includes(alvo) : !!alvo) return false;
  if (pirata) G.pirata = hex < 0 ? null : hex;
  else G.onca = hex;
  anotar(G, `{${eu}} moveu ${pirata ? 'o navio pirata' : 'a onça'}.`);
  if (alvo) roubar(c, alvo);
  G.fase = G.volta;
  return true;
}

// ---------- Fase de acao ----------

const naAcao = (c: Cx) => c.G.fase === 'acao' && minhaVez(c);

function pagar(G: Estado, p: string, custo: Mao) {
  if (!tem(G.jog[p].res, custo)) return false;
  transferir(G.jog[p].res, G.banco, custo);
  return true;
}

export function construir(c: Cx, tipo: 'estrada' | 'vila' | 'cidade' | 'navio', id: number) {
  const { G, eu } = c;
  if (!['estrada', 'vila', 'cidade', 'navio'].includes(tipo)) return false;
  const j = G.jog[eu];
  const via = tipo === 'estrada' || tipo === 'navio';
  const gratis = via && G.gratis > 0 && minhaVez(c) && (G.fase === 'acao' || G.fase === 'rolar');
  if (!gratis && !naAcao(c)) return false;
  if (j.estoque[tipo] <= 0 && !(tipo === 'cidade' && G.pv[id]?.tombada)) return false;
  if (tipo === 'estrada' && !podeEstrada(G, eu, id)) return false;
  if (tipo === 'navio' && !podeNavio(G, eu, id)) return false;
  if (tipo === 'vila' && !podeVila(G, eu, id)) return false;
  if (tipo === 'cidade' && !(G.pv[id]?.p === eu && G.pv[id].k === 'vila')) return false;
  // Cidade tombada tem de ser reerguida antes de qualquer outra.
  if (tipo === 'cidade' && !G.pv[id].tombada && Object.values(G.pv).some((v) => v.p === eu && v.tombada)) return false;
  if (gratis) G.gratis--;
  else if (!pagar(G, eu, CUSTOS[tipo])) return false;
  anotar(G, `{${eu}} construiu ${{ estrada: 'uma estrada', navio: 'um navio', vila: 'uma vila', cidade: 'uma cidade' }[tipo]}.`);
  if (tipo === 'estrada' || tipo === 'navio') assentarVia(G, eu, id, tipo);
  else if (tipo === 'cidade') virarCidade(G, eu, id);
  else {
    j.estoque.vila--;
    G.pv[id] = { p: eu, k: 'vila' };
    premiarIlha(G, eu, id);
  }
  if (tipo === 'vila' || tipo === 'estrada') MB.moedaPorObra(G, eu, tipo, id);
  if (tipo === 'vila' || tipo === 'cidade') G.ergueu = true;
  MB.atualizarMestre(G);
  if (G.gratis && !sobraVia(G, eu)) G.gratis = 0;
  atualizarCaminho(G);
  return true;
}

export function virarCidade(G: Estado, p: string, v: number) {
  const c = G.pv[v];
  if (c.tombada) delete c.tombada;
  else {
    G.jog[p].estoque.cidade--;
    G.jog[p].estoque.vila++;
  }
  c.k = 'cidade';
  MB.atualizarMestre(G);
}

function premiarIlha(G: Estado, p: string, v: number) {
  if (G.cfg.expansao !== 'mar' || !CENARIOS[G.cfg.cenario as Cenario].bonus) return;
  for (const h of geoDe(G).verts[v].hexes) {
    const ilha = G.ilha[h];
    if (ilha < 0 || G.casa[p]?.includes(ilha) || (G.premios[p] ??= []).includes(ilha)) continue;
    G.premios[p].push(ilha);
    anotar(G, `{${p}} ganhou ${CENARIOS[G.cfg.cenario as Cenario].bonus} pontos por povoar uma ilha nova.`);
  }
}

export function comprarCarta(c: Cx) {
  const { G, eu } = c;
  if (!naAcao(c) || !G.baralho.length || !pagar(G, eu, CUSTOS.carta)) return false;
  G.jog[eu].dev.push({ c: G.baralho.pop()!, turno: G.turno });
  anotar(G, `{${eu}} comprou uma carta.`);
  return true;
}

export interface ArgCarta { r?: Recurso; rs?: Mao }

export function jogarCarta(c: Cx, carta: Carta, arg: ArgCarta = {}) {
  const { G, eu } = c;
  if (!minhaVez(c) || (G.fase !== 'acao' && G.fase !== 'rolar') || G.jogouDev || carta === 'marco') return false;
  const j = G.jog[eu];
  const i = j.dev.findIndex((d) => d.c === carta && d.turno < G.turno);
  if (i < 0) return false;
  if (carta === 'vaqueiro') {
    j.vaq++;
    G.volta = G.fase;
    G.fase = 'onca';
    atualizarComitiva(G, eu);
  } else if (carta === 'estradas') {
    if (!sobraVia(G, eu)) return false;
    G.gratis = Math.min(2, j.estoque.estrada + j.estoque.navio);
  } else if (carta === 'fartura') {
    const rs = arg.rs;
    if (!maoValida(rs) || qtd(rs) !== Math.min(2, qtd(G.banco)) || !tem(G.banco, rs)) return false;
    transferir(G.banco, j.res, rs);
  } else if (carta === 'atravessador') {
    const r = arg.r;
    if (!r || !RECURSOS.includes(r)) return false;
    let total = 0;
    for (const [p, o] of Object.entries(G.jog)) {
      const n = o.res[r] ?? 0;
      if (p === eu || !n) continue;
      transferir(o.res, j.res, { [r]: n });
      total += n;
    }
    anotar(G, `{${eu}} juntou ${total} de ${NOME[r]}.`);
  } else return false;
  j.dev.splice(i, 1);
  G.jogouDev = true;
  anotar(G, `{${eu}} jogou ${({ vaqueiro: 'Vaqueiro', estradas: 'Estradas Novas', fartura: 'Fartura', atravessador: 'Atravessador' } as Record<string, string>)[carta]}.`);
  return true;
}

// ---------- Trocas ----------

export function taxa(G: Estado, p: string, r: string): number {
  let t = 4;
  for (const porto of G.portos) {
    const { a, b } = geoDe(G).arestas[porto.e];
    if (G.pv[a]?.p !== p && G.pv[b]?.p !== p) continue;
    if (porto.t === '3') t = Math.min(t, 3);
    else if (porto.t === r) t = 2;
  }
  return Math.min(t, CK.taxaExtra(G, p, r));
}

export function trocarBanco(c: Cx, dar: Recurso, quer: Recurso) {
  const { G, eu } = c;
  if (!naAcao(c) || dar === quer || !CK.chavesDe(G).includes(dar) || !CK.chavesDe(G).includes(quer)) return false;
  const n = taxa(G, eu, dar);
  if ((G.jog[eu].res[dar] ?? 0) < n || !(G.banco[quer]! > 0)) return false;
  transferir(G.jog[eu].res, G.banco, { [dar]: n });
  transferir(G.banco, G.jog[eu].res, { [quer]: 1 });
  G.oferta = null;
  anotar(G, `{${eu}} trocou ${n} ${NOME[dar]} por 1 ${NOME[quer]}.`);
  return true;
}

/** Sem doacao e sem o mesmo recurso nos dois lados. */
export function trocaValida(dar: unknown, quer: unknown, chaves: readonly string[] = RECURSOS) {
  if (!maoValida(dar, chaves) || !maoValida(quer, chaves) || !qtd(dar) || !qtd(quer)) return false;
  return Object.entries(dar).every(([k, n]) => !n || !quer[k]);
}

export function ofertar(c: Cx, dar: Mao, quer: Mao) {
  const { G, eu } = c;
  if (!naAcao(c) || G.par || !trocaValida(dar, quer, CK.chavesDe(G)) || !tem(G.jog[eu].res, dar)) return false;
  G.oferta = { dar, quer, resp: {} };
  return true;
}

export function responder(c: Cx, r: 'sim' | 'nao' | { dar: Mao; quer: Mao }) {
  const { G, eu } = c;
  const o = G.oferta;
  if (!o || G.fase !== 'acao' || eu === c.atual) return false;
  if (r === 'sim') {
    if (!tem(G.jog[eu].res, o.quer)) return false;
  } else if (r !== 'nao') {
    if (!r || !trocaValida(r.dar, r.quer, CK.chavesDe(G)) || !tem(G.jog[eu].res, r.dar)) return false;
    r = { dar: r.dar, quer: r.quer };
  }
  o.resp[eu] = r;
  return true;
}

export function fecharTroca(c: Cx, com: string) {
  const { G, eu } = c;
  const o = G.oferta;
  const r = o?.resp[com];
  if (!o || !r || r === 'nao' || !naAcao(c)) return false;
  // Contraproposta e escrita do ponto de vista de quem respondeu.
  const dou = r === 'sim' ? o.dar : r.quer;
  const recebo = r === 'sim' ? o.quer : r.dar;
  if (!tem(G.jog[eu].res, dou) || !tem(G.jog[com].res, recebo)) return false;
  transferir(G.jog[eu].res, G.jog[com].res, dou);
  transferir(G.jog[com].res, G.jog[eu].res, recebo);
  G.oferta = null;
  anotar(G, `{${eu}} trocou com {${com}}.`);
  return true;
}

export function cancelarOferta(c: Cx) {
  if (!c.G.oferta || !minhaVez(c)) return false;
  c.G.oferta = null;
  return true;
}

// ---------- Fim da vez ----------

export function passar(c: Cx) {
  const { G } = c;
  if ((!naAcao(c) && !(G.fase === 'encerrar' && c.eu === c.atual)) || G.gratis || G.jog[c.eu].prog.length > 4) return false;
  // Caravanas: quem ergueu vila ou cidade abre uma votacao antes de passar.
  if (G.ergueu && G.fase === 'acao' && MB.vagasCamelo(G).size) {
    G.ergueu = false;
    G.oferta = null;
    MB.abrirVoto(G, c.ordem, c.atual);
    return true;
  }
  G.ergueu = false;
  if (G.fase === 'encerrar') G.fase = 'acao';
  if (G.moedas) G.compras = 0;
  G.frota = null;
  G.oferta = null;
  G.jogouDev = false;
  G.novos = [];
  G.moveuNavio = false;
  G.turno++;
  if (G.n > 4 && !G.par) {
    // Mesa de 5-6: o 3o a esquerda joga so a fase de acao.
    G.par = true;
    c.passarPara(prox(c.ordem, G.p1, 3));
    return true;
  }
  G.par = false;
  G.p1 = prox(c.ordem, G.p1);
  G.fase = 'rolar';
  G.dados = null;
  c.passarPara(G.p1);
  return true;
}

export { somar };
