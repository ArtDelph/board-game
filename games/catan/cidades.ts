// Cidades e Cavaleiros: mercadorias, melhorias, cavaleiros, barbaros e cartas de progresso.
import {
  NOME, PRODUTO, RECURSOS, anotar, geoDe, maoValida, qtd, somar, tem, transferir,
  type Estado, type Mao, type Recurso,
} from './estado';
import * as R from './regras';
import * as MB from './mercadores';
import type { Cx } from './regras';

export const MERCADORIAS = ['papel', 'pano', 'moeda'] as const;
export type Trilha = 'ciencia' | 'comercio' | 'politica';
export const TRILHAS: Trilha[] = ['ciencia', 'comercio', 'politica'];
export const NOME_TRILHA: Record<Trilha, string> = { ciencia: 'Ciência', comercio: 'Comércio', politica: 'Política' };
export const MOEDA_DA_TRILHA: Record<Trilha, string> = { ciencia: 'papel', comercio: 'pano', politica: 'moeda' };
/** O que a cidade rende alem de 1 recurso. */
const DA_CIDADE: Partial<Record<Recurso, string>> = { madeira: 'papel', la: 'pano', ferro: 'moeda' };
export const TRILHA_BARBAROS = 7;

export const CUSTO_CK = {
  muralha: { barro: 2 } as Mao,
  recrutar: { la: 1, ferro: 1 } as Mao,
  ativar: { trigo: 1 } as Mao,
  promover: { la: 1, ferro: 1 } as Mao,
};

export const PROGRESSO: Record<string, { t: Trilha; q: number; nome: string; texto: string }> = {
  alquimia: { t: 'ciencia', q: 2, nome: 'Alquimia', texto: 'Antes de rolar: você escolhe os dois dados de produção.' },
  guindaste: { t: 'ciencia', q: 2, nome: 'Guindaste', texto: '1 melhoria de cidade custa 1 mercadoria a menos.' },
  engenharia: { t: 'ciencia', q: 1, nome: 'Engenharia', texto: 'Erga 1 muralha de graça.' },
  invencao: { t: 'ciencia', q: 2, nome: 'Invenção', texto: 'Troque de lugar 2 fichas de número (menos 2, 6, 8 e 12).' },
  irrigacao: { t: 'ciencia', q: 2, nome: 'Irrigação', texto: '2 trigos para cada roça com construção sua.' },
  medicina: { t: 'ciencia', q: 2, nome: 'Medicina', texto: 'Vila vira cidade por 2 ferro e 1 trigo.' },
  mineracao: { t: 'ciencia', q: 2, nome: 'Mineração', texto: '2 ferros para cada serra com construção sua.' },
  estradas: { t: 'ciencia', q: 2, nome: 'Estradas Novas', texto: 'Construa 2 estradas de graça.' },
  ferraria: { t: 'ciencia', q: 2, nome: 'Ferraria', texto: 'Promova até 2 cavaleiros de graça.' },
  imprensa: { t: 'ciencia', q: 1, nome: 'Imprensa', texto: '1 ponto. Entra em jogo na hora.' },
  alfandega: { t: 'comercio', q: 2, nome: 'Porto Franco', texto: 'Ofereça 1 recurso a cada rival; ele devolve 1 mercadoria à escolha dele.' },
  guilda: { t: 'comercio', q: 2, nome: 'Dízimo da Guilda', texto: 'Veja a mão de quem tem mais pontos e leve 2 cartas.' },
  mascate: { t: 'comercio', q: 6, nome: 'Mascate', texto: 'Ponha o mascate num terreno seu: troque aquele recurso a 2:1. Vale 1 ponto.' },
  frota: { t: 'comercio', q: 2, nome: 'Frota Mercante', texto: 'Nesta vez, troque 1 tipo de carta a 2:1 quantas vezes quiser.' },
  atravessador: { t: 'comercio', q: 4, nome: 'Atravessador', texto: 'Diga um recurso: cada rival entrega 2 (ou o que tiver).' },
  cartel: { t: 'comercio', q: 2, nome: 'Cartel', texto: 'Diga uma mercadoria: cada rival entrega 1.' },
  diplomacia: { t: 'politica', q: 2, nome: 'Diplomacia', texto: 'Remova uma estrada de ponta solta. Se for sua, reconstrua 1 de graça.' },
  incentivo: { t: 'politica', q: 2, nome: 'Incentivo', texto: 'Ative todos os seus cavaleiros de graça.' },
  espionagem: { t: 'politica', q: 3, nome: 'Espionagem', texto: 'Veja as cartas de progresso de um rival e leve 1.' },
  intriga: { t: 'politica', q: 2, nome: 'Intriga', texto: 'Desaloje um cavaleiro rival que esteja na sua rede.' },
  sabotagem: { t: 'politica', q: 2, nome: 'Sabotagem', texto: 'Quem tem tantos pontos quanto você ou mais descarta metade da mão.' },
  tributo: { t: 'politica', q: 2, nome: 'Tributo', texto: 'Mova a onça e tome 1 carta de cada vizinho dela.' },
  traicao: { t: 'politica', q: 2, nome: 'Traição', texto: 'Um rival retira um cavaleiro; você pode colocar um igual ou menor.' },
  casamento: { t: 'politica', q: 2, nome: 'Casamento', texto: 'Quem tem mais pontos que você lhe dá 2 cartas.' },
  constituicao: { t: 'politica', q: 1, nome: 'Constituição', texto: '1 ponto. Entra em jogo na hora.' },
};
const DE_PONTO = ['imprensa', 'constituicao'];

export type Pendencia =
  | { p: string; tipo: 'saque' }
  | { p: string; tipo: 'sorteado' }
  | { p: string; tipo: 'excesso' }
  | { p: string; tipo: 'desalojado'; de: number; n: number; ativo: boolean }
  | { p: string; tipo: 'alfandega'; para: string; r: string }
  | { p: string; tipo: 'dar'; para: string; n: number }
  | { p: string; tipo: 'guilda'; alvo: string }
  | { p: string; tipo: 'espiar'; alvo: string }
  | { p: string; tipo: 'traido'; para: string }
  | { p: string; tipo: 'refugo'; n: number; ativo: boolean };

export const ehCK = (G: Estado) => G.cfg.expansao === 'cidades';
export const chavesDe = (G: Estado): readonly string[] => (ehCK(G) ? [...RECURSOS, ...MERCADORIAS] : RECURSOS);

export interface Cavaleiro { p: string; n: 1 | 2 | 3; ativo: boolean; desde: number; subiu: number }

// ---------- Escolhas pendentes ----------

export function pedir(G: Estado, ...itens: Pendencia[]) {
  if (!itens.length) return;
  G.pend.push(...itens);
  if (G.fase !== 'escolha') {
    G.aposEscolha = G.fase;
    G.fase = 'escolha';
  }
}

function resolvida(G: Estado, item: Pendencia) {
  G.pend.splice(G.pend.indexOf(item), 1);
  if (!G.pend.length && G.fase === 'escolha') G.fase = G.aposEscolha;
}

// ---------- Cartas de progresso ----------

export function baralhos(misturar: <T>(a: T[]) => T[]): Record<Trilha, string[]> {
  const um = (t: Trilha) => misturar(Object.entries(PROGRESSO).filter(([, c]) => c.t === t).flatMap(([id, c]) => Array<string>(c.q).fill(id)));
  return { ciencia: um('ciencia'), comercio: um('comercio'), politica: um('politica') };
}

export function comprarProgresso(G: Estado, p: string, t: Trilha, atual: string) {
  const c = G.decks[t].pop();
  if (!c) return;
  const j = G.jog[p];
  if (DE_PONTO.includes(c)) {
    j.vp++;
    anotar(G, `{${p}} revelou ${PROGRESSO[c].nome} (+1 ponto).`);
    return;
  }
  j.prog.push(c);
  anotar(G, `{${p}} ganhou uma carta de ${NOME_TRILHA[t]}.`);
  // Fora da propria vez o limite de 4 vale na hora.
  if (p !== atual && j.prog.length > 4) pedir(G, { p, tipo: 'excesso' });
}

const devolver = (G: Estado, c: string) => G.decks[PROGRESSO[c].t].unshift(c);

// ---------- Barbaros ----------

export const forca = (G: Estado, p: string) => Object.values(G.cav).filter((c) => c.p === p && c.ativo).reduce((s, c) => s + c.n, 0);
const temMetropole = (G: Estado, v: number) => TRILHAS.some((t) => G.metro[t]?.v === v);
export const cidadesSaqueaveis = (G: Estado, p: string) => Object.entries(G.pv).filter(([v, c]) => c.p === p && c.k === 'cidade' && !temMetropole(G, Number(v))).map(([v]) => Number(v));

function saquear(G: Estado, p: string, v: number) {
  const j = G.jog[p];
  const c = G.pv[v];
  if (c.muralha) j.estoque.muralha++;
  delete c.muralha;
  c.k = 'vila';
  if (j.estoque.vila > 0) {
    j.estoque.vila--;
    j.estoque.cidade++;
  } else c.tombada = true;
  anotar(G, `Os bárbaros saquearam uma cidade de {${p}}.`);
  R.atualizarCaminho(G);
  MB.atualizarMestre(G);
}

function ataque(G: Estado, atual: string, ordem: string[]) {
  const cidades = Object.values(G.pv).filter((c) => c.k === 'cidade').length;
  const defesa = Object.keys(G.jog).reduce((s, p) => s + forca(G, p), 0);
  anotar(G, `Bárbaros atacam: força ${cidades} contra defesa ${defesa}.`);
  const vez = ordem.map((_, i) => R.prox(ordem, atual, i));
  if (cidades > defesa) {
    const expostos = vez.filter((p) => cidadesSaqueaveis(G, p).length);
    const menor = Math.min(...expostos.map((p) => forca(G, p)));
    for (const p of expostos.filter((q) => forca(G, q) === menor)) {
      const cs = cidadesSaqueaveis(G, p);
      if (cs.length === 1) saquear(G, p, cs[0]);
      else pedir(G, { p, tipo: 'saque' });
    }
  } else {
    const maior = Math.max(...vez.map((p) => forca(G, p)));
    const tops = vez.filter((p) => forca(G, p) === maior);
    if (maior > 0 && tops.length === 1) {
      G.jog[tops[0]].vp++;
      anotar(G, `{${tops[0]}} é o defensor da sesmaria (+1 ponto).`);
    } else if (maior > 0) pedir(G, ...tops.map((p): Pendencia => ({ p, tipo: 'sorteado' })));
  }
  for (const c of Object.values(G.cav)) c.ativo = false;
  G.barbaro = 0;
  if (!G.atacou) {
    G.atacou = true;
    G.onca = G.tiles.findIndex((t) => t.t === 'sertao');
  }
}

// ---------- Rolagem ----------

export function rolar(c: Cx, fixos?: [number, number]) {
  const { G, eu } = c;
  const a = fixos?.[0] ?? c.dado();
  const b = fixos?.[1] ?? c.dado();
  const ev = c.dado();
  G.dados = [a, b];
  // 1-3 navio, 4-6 um portao de cada cor.
  G.evento = ev <= 3 ? 'navio' : TRILHAS[ev - 4];
  anotar(G, `{${eu}} tirou ${a + b}.`);
  G.fase = 'acao';
  G.depois = a + b;
  if (G.evento === 'navio') {
    G.barbaro++;
    if (G.barbaro >= TRILHA_BARBAROS) ataque(G, c.atual, c.ordem);
  } else {
    const t = G.evento;
    for (let i = 0; i < c.ordem.length; i++) {
      const p = R.prox(c.ordem, c.atual, i);
      const nivel = G.jog[p].nivel[t];
      // o dado vermelho e o primeiro
      if (nivel > 0 && a <= nivel + 1) comprarProgresso(G, p, t, c.atual);
    }
  }
  if (!G.pend.length) produzir(G);
}

/** Producao que ficou esperando as escolhas do evento. */
export function produzir(G: Estado) {
  const soma = G.depois;
  if (soma === null) return;
  G.depois = null;
  if (soma !== 7) return R.producao(G, soma);
  G.descartar = {};
  for (const [p, j] of Object.entries(G.jog)) {
    const n = qtd(j.res);
    const muralhas = 3 - j.estoque.muralha;
    if (n > 7 + 2 * muralhas) G.descartar[p] = Math.floor(n / 2);
  }
  G.volta = 'acao';
  G.aposDescarte = G.atacou ? 'onca' : 'acao';
  G.fase = qtd(G.descartar) ? 'descarte' : G.aposDescarte;
}

/** Rendimento de uma construcao num terreno de recurso. */
export function rendimento(k: 'vila' | 'cidade', r: Recurso): Mao {
  if (k === 'vila') return { [r]: 1 };
  const m = DA_CIDADE[r];
  return m ? { [r]: 1, [m]: 1 } : { [r]: 2 };
}

// ---------- Construcoes proprias da expansao ----------

const naAcao = (c: Cx) => ehCK(c.G) && c.G.fase === 'acao' && c.eu === c.atual;
const pagar = (G: Estado, p: string, custo: Mao) => {
  if (!tem(G.jog[p].res, custo)) return false;
  transferir(G.jog[p].res, G.banco, custo);
  return true;
};

export function muralha(c: Cx, v: number) {
  const { G, eu } = c;
  const cid = G.pv[v];
  const j = G.jog[eu];
  if (!naAcao(c) || cid?.p !== eu || cid.k !== 'cidade' || cid.muralha || !j.estoque.muralha || !pagar(G, eu, CUSTO_CK.muralha)) return false;
  cid.muralha = true;
  j.estoque.muralha--;
  anotar(G, `{${eu}} ergueu uma muralha.`);
  return true;
}

/** Cidades sem metropole onde caberia uma. */
export const cidadesLivres = (G: Estado, p: string) => cidadesSaqueaveis(G, p);

export function ganhaMetropole(G: Estado, p: string, t: Trilha, nivel: number) {
  const dono = G.metro[t];
  if (nivel < 4 || dono?.p === p) return false;
  if (!dono) return true;
  return nivel === 5 && G.jog[dono.p].nivel[t] < 5;
}

export const custoMelhoria = (G: Estado, p: string, t: Trilha, guindaste = false) => Math.max(0, G.jog[p].nivel[t] + 1 - (guindaste ? 1 : 0));

export function melhorar(c: Cx, t: Trilha, cidade?: number, guindaste = false) {
  const { G, eu } = c;
  if (!naAcao(c) || !TRILHAS.includes(t)) return false;
  const j = G.jog[eu];
  const nivel = j.nivel[t] + 1;
  if (nivel > 5 || !Object.values(G.pv).some((v) => v.p === eu && v.k === 'cidade')) return false;
  const metro = ganhaMetropole(G, eu, t, nivel);
  if (metro && (cidade === undefined || !cidadesLivres(G, eu).includes(cidade))) return false;
  // Sem cidade livre nao se compra o nivel que daria a metropole.
  if (guindaste && !j.prog.includes('guindaste')) return false;
  if (!pagar(G, eu, { [MOEDA_DA_TRILHA[t]]: custoMelhoria(G, eu, t, guindaste) })) return false;
  if (guindaste) devolver(G, j.prog.splice(j.prog.indexOf('guindaste'), 1)[0]);
  j.nivel[t] = nivel;
  anotar(G, `{${eu}} avançou em ${NOME_TRILHA[t]} (nível ${nivel}).`);
  if (metro) {
    G.metro[t] = { p: eu, v: cidade! };
    anotar(G, `{${eu}} ficou com a metrópole de ${NOME_TRILHA[t]}.`);
  }
  return true;
}

// ---------- Cavaleiros ----------

const meus = (G: Estado, p: string) => Object.entries(G.cav).filter(([, k]) => k.p === p).map(([v, k]) => [Number(v), k] as const);
export const temPeca = (G: Estado, p: string, n: number) => meus(G, p).filter(([, k]) => k.n === n).length < 2;
export const vagasCavaleiro = (G: Estado, p: string) =>
  geoDe(G).verts.map((_, v) => v).filter((v) => !G.pv[v] && !G.cav[v] && geoDe(G).verts[v].arestas.some((e) => G.pa[e]?.p === p));

export function recrutar(c: Cx, v: number) {
  const { G, eu } = c;
  if (!naAcao(c) || !temPeca(G, eu, 1) || !vagasCavaleiro(G, eu).includes(v) || !pagar(G, eu, CUSTO_CK.recrutar)) return false;
  G.cav[v] = { p: eu, n: 1, ativo: false, desde: 0, subiu: 0 };
  anotar(G, `{${eu}} recrutou um cavaleiro.`);
  R.atualizarCaminho(G);
  return true;
}

export function ativar(c: Cx, v: number) {
  const { G, eu } = c;
  const k = G.cav[v];
  if (!naAcao(c) || k?.p !== eu || k.ativo || !pagar(G, eu, CUSTO_CK.ativar)) return false;
  k.ativo = true;
  k.desde = G.turno;
  anotar(G, `{${eu}} ativou um cavaleiro.`);
  return true;
}

export function podePromover(G: Estado, p: string, v: number) {
  const k = G.cav[v];
  return !!k && k.p === p && k.n < 3 && k.subiu !== G.turno && temPeca(G, p, k.n + 1) && (k.n < 2 || G.jog[p].nivel.politica >= 3);
}

export function promover(c: Cx, v: number) {
  const { G, eu } = c;
  if (!naAcao(c) || !podePromover(G, eu, v) || !pagar(G, eu, CUSTO_CK.promover)) return false;
  G.cav[v].n++;
  G.cav[v].subiu = G.turno;
  anotar(G, `{${eu}} promoveu um cavaleiro.`);
  return true;
}

/** Intersecoes alcancaveis pelas rotas proprias, sem passar por pecas alheias. */
export function alcance(G: Estado, p: string, de: number): number[] {
  const g = geoDe(G);
  const vistos = new Set([de]);
  const fila = [de];
  while (fila.length) {
    const v = fila.pop()!;
    const dono = G.pv[v]?.p ?? G.cav[v]?.p;
    if (v !== de && dono && dono !== p) continue;
    for (const e of g.verts[v].arestas) {
      if (G.pa[e]?.p !== p) continue;
      const w = g.arestas[e].a === v ? g.arestas[e].b : g.arestas[e].a;
      if (!vistos.has(w)) {
        vistos.add(w);
        fila.push(w);
      }
    }
  }
  vistos.delete(de);
  return [...vistos];
}

/** So quem ja estava ativo antes desta vez pode agir. */
export const podeAgir = (G: Estado, p: string, v: number) => {
  const k = G.cav[v];
  return !!k && k.p === p && k.ativo && k.desde < G.turno;
};

export const destinos = (G: Estado, p: string, de: number) =>
  alcance(G, p, de).filter((v) => {
    if (G.pv[v]) return false;
    const outro = G.cav[v];
    return !outro || (outro.p !== p && outro.n < G.cav[de].n);
  });

function desalojar(G: Estado, v: number) {
  const k = G.cav[v];
  delete G.cav[v];
  if (alcance(G, k.p, v).some((w) => !G.pv[w] && !G.cav[w])) pedir(G, { p: k.p, tipo: 'desalojado', de: v, n: k.n, ativo: k.ativo });
  else anotar(G, `Um cavaleiro de {${k.p}} voltou para a reserva.`);
}

export function mover(c: Cx, de: number, para: number) {
  const { G, eu } = c;
  if (!naAcao(c) || !podeAgir(G, eu, de) || !destinos(G, eu, de).includes(para)) return false;
  const k = G.cav[de];
  delete G.cav[de];
  if (G.cav[para]) desalojar(G, para);
  G.cav[para] = { ...k, ativo: false };
  anotar(G, `{${eu}} moveu um cavaleiro.`);
  R.atualizarCaminho(G);
  return true;
}

export const podeAfugentar = (G: Estado, p: string, v: number) => G.atacou && podeAgir(G, p, v) && geoDe(G).verts[v].hexes.includes(G.onca);

export function afugentar(c: Cx, v: number) {
  const { G, eu } = c;
  if (!naAcao(c) || !podeAfugentar(G, eu, v)) return false;
  G.cav[v].ativo = false;
  G.volta = 'acao';
  G.fase = 'onca';
  anotar(G, `{${eu}} mandou um cavaleiro atrás da onça.`);
  return true;
}

// ---------- Trocas e mascate ----------

export function taxaExtra(G: Estado, p: string, r: string): number {
  if (!ehCK(G)) return 4;
  const mercadoria = (MERCADORIAS as readonly string[]).includes(r);
  if (mercadoria && G.jog[p].nivel.comercio >= 3) return 2;
  if (G.frota === r) return 2;
  if (G.mascate?.p === p && PRODUTO[G.tiles[G.mascate.h].t] === r) return 2;
  return 4;
}

export const hexesDoMascate = (G: Estado, p: string) =>
  G.tiles.map((_, h) => h).filter((h) => PRODUTO[G.tiles[h].t] && G.mascate?.h !== h && geoDe(G).hexes[h].v.some((v) => G.pv[v]?.p === p));

// ---------- Jogar carta de progresso ----------

/** Estrada com uma ponta sem estrada/construcao do dono e fora de ligacao entre duas pecas dele. */
export function estradasAbertas(G: Estado): number[] {
  const g = geoDe(G);
  const marco = (p: string, v: number) => G.pv[v]?.p === p || G.cav[v]?.p === p;
  const donos = Object.keys(G.jog);
  const presas = new Set<number>();
  for (const p of donos) {
    for (let v = 0; v < g.verts.length; v++) {
      if (!marco(p, v)) continue;
      const trilha: number[] = [];
      const vistos = new Set([v]);
      const andar = (x: number) => {
        for (const e of g.verts[x].arestas) {
          if (G.pa[e]?.p !== p) continue;
          const w = g.arestas[e].a === x ? g.arestas[e].b : g.arestas[e].a;
          if (vistos.has(w)) continue;
          trilha.push(e);
          if (marco(p, w)) trilha.forEach((y) => presas.add(y));
          else {
            vistos.add(w);
            andar(w);
            vistos.delete(w);
          }
          trilha.pop();
        }
      };
      andar(v);
    }
  }
  return Object.keys(G.pa).map(Number).filter((e) => {
    if (presas.has(e)) return false;
    const { p } = G.pa[e];
    const { a, b } = g.arestas[e];
    return [a, b].some((v) => G.pv[v]?.p !== p && !g.verts[v].arestas.some((o) => o !== e && G.pa[o]?.p === p));
  });
}

export interface ArgProg {
  d?: [number, number];
  r?: string;
  h?: number;
  h2?: number;
  v?: number;
  v2?: number;
  e?: number;
  alvo?: string;
}

export const trocaveis = (G: Estado) => G.tiles.map((_, h) => h).filter((h) => G.tiles[h].n && ![2, 6, 8, 12].includes(G.tiles[h].n));
const rivais = (c: Cx) => c.ordem.filter((p) => p !== c.eu);

/** Cavaleiros rivais ligados a alguma rota minha. */
export const intrigaveis = (G: Estado, p: string) =>
  Object.keys(G.cav).map(Number).filter((v) => G.cav[v].p !== p && geoDe(G).verts[v].arestas.some((e) => G.pa[e]?.p === p));

function aplicar(c: Cx, carta: string, a: ArgProg): boolean {
  const { G, eu } = c;
  const j = G.jog[eu];
  const porTerreno = (t: string) => geoDe(G).hexes.filter((h, i) => G.tiles[i].t === t && h.v.some((v) => G.pv[v]?.p === eu)).length;
  const colher = (t: string, r: Recurso) => {
    const n = Math.min(2 * porTerreno(t), G.banco[r] ?? 0);
    if (n) transferir(G.banco, j.res, { [r]: n });
    return true;
  };
  switch (carta) {
    case 'alquimia': {
      const d = a.d;
      if (!d || d.length !== 2 || !d.every((x) => Number.isInteger(x) && x >= 1 && x <= 6)) return false;
      rolar(c, [d[0], d[1]]);
      return true;
    }
    case 'engenharia': {
      const cid = G.pv[a.v!];
      if (cid?.p !== eu || cid.k !== 'cidade' || cid.muralha || !j.estoque.muralha) return false;
      cid.muralha = true;
      j.estoque.muralha--;
      return true;
    }
    case 'invencao': {
      const ok = trocaveis(G);
      if (!ok.includes(a.h!) || !ok.includes(a.h2!) || a.h === a.h2) return false;
      const n = G.tiles[a.h!].n;
      G.tiles[a.h!].n = G.tiles[a.h2!].n;
      G.tiles[a.h2!].n = n;
      return true;
    }
    case 'irrigacao': return colher('roca', 'trigo');
    case 'mineracao': return colher('serra', 'ferro');
    case 'medicina': {
      const v = G.pv[a.v!];
      if (v?.p !== eu || v.k !== 'vila' || (!v.tombada && !j.estoque.cidade) || !pagar(G, eu, { trigo: 1, ferro: 2 })) return false;
      R.virarCidade(G, eu, a.v!);
      return true;
    }
    case 'estradas': {
      if (!j.estoque.estrada || !R.arestasLivres(G, eu).length) return false;
      G.gratis = Math.min(2, j.estoque.estrada);
      return true;
    }
    case 'ferraria': {
      const escolhidos = [a.v, a.v2].filter((v): v is number => v !== undefined);
      if (!escolhidos.length) return false;
      for (const v of escolhidos) {
        if (!podePromover(G, eu, v)) return false;
        G.cav[v].n++;
        G.cav[v].subiu = G.turno;
      }
      return true;
    }
    case 'alfandega': {
      // Um recurso (o mesmo tipo) por rival, enquanto houver.
      const r = a.r as Recurso;
      if (!RECURSOS.includes(r) || !j.res[r]) return false;
      let tenho = j.res[r]!;
      pedir(G, ...rivais(c).filter((p) => MERCADORIAS.some((m) => G.jog[p].res[m]) && tenho-- > 0).map((p): Pendencia => ({ p, tipo: 'alfandega', para: eu, r })));
      return true;
    }
    case 'guilda': {
      if (!a.alvo || !rivais(c).includes(a.alvo) || R.pontos(G, a.alvo, false) <= R.pontos(G, eu, false) || !qtd(G.jog[a.alvo].res)) return false;
      pedir(G, { p: eu, tipo: 'guilda', alvo: a.alvo });
      return true;
    }
    case 'mascate': {
      if (!hexesDoMascate(G, eu).includes(a.h!)) return false;
      G.mascate = { p: eu, h: a.h! };
      return true;
    }
    case 'frota': {
      if (!a.r || !chavesDe(G).includes(a.r)) return false;
      G.frota = a.r;
      return true;
    }
    case 'atravessador':
    case 'cartel': {
      const lista: readonly string[] = carta === 'cartel' ? MERCADORIAS : RECURSOS;
      const r = a.r!;
      if (!lista.includes(r)) return false;
      for (const p of rivais(c)) {
        const n = Math.min(carta === 'cartel' ? 1 : 2, G.jog[p].res[r] ?? 0);
        if (n) transferir(G.jog[p].res, j.res, { [r]: n });
      }
      return true;
    }
    case 'diplomacia': {
      const e = a.e!;
      if (!estradasAbertas(G).includes(e)) return false;
      const dono = G.pa[e].p;
      delete G.pa[e];
      G.jog[dono].estoque.estrada++;
      if (dono === eu && R.arestasLivres(G, eu).length) G.gratis = 1;
      R.atualizarCaminho(G);
      return true;
    }
    case 'incentivo': {
      const parados = meus(G, eu).filter(([, k]) => !k.ativo);
      for (const [, k] of parados) {
        k.ativo = true;
        k.desde = G.turno;
      }
      return true;
    }
    case 'espionagem': {
      if (!a.alvo || !rivais(c).includes(a.alvo) || !G.jog[a.alvo].prog.length) return false;
      pedir(G, { p: eu, tipo: 'espiar', alvo: a.alvo });
      return true;
    }
    case 'intriga': {
      if (!intrigaveis(G, eu).includes(a.v!)) return false;
      desalojar(G, a.v!);
      R.atualizarCaminho(G);
      return true;
    }
    case 'sabotagem': {
      const meus_ = R.pontos(G, eu, false);
      G.descartar = {};
      for (const p of rivais(c)) {
        const n = Math.floor(qtd(G.jog[p].res) / 2);
        if (n && R.pontos(G, p, false) >= meus_) G.descartar[p] = n;
      }
      if (qtd(G.descartar)) {
        G.aposDescarte = 'acao';
        G.fase = 'descarte';
      }
      return true;
    }
    case 'tributo': {
      const h = a.h!;
      const t = G.tiles[h];
      if (!G.atacou || !t || h === G.onca || t.t === 'mar') return false;
      G.onca = h;
      for (const p of R.vitimas(G, h, eu)) R.roubar(c, p);
      return true;
    }
    case 'traicao': {
      if (!a.alvo || !rivais(c).includes(a.alvo) || !meus(G, a.alvo).length) return false;
      pedir(G, { p: a.alvo, tipo: 'traido', para: eu });
      return true;
    }
    case 'casamento': {
      const base = R.pontos(G, eu, false);
      pedir(G, ...rivais(c).filter((p) => R.pontos(G, p, false) > base && qtd(G.jog[p].res)).map((p): Pendencia => ({ p, tipo: 'dar', para: eu, n: Math.min(2, qtd(G.jog[p].res)) })));
      return true;
    }
    default: return false;
  }
}

export function jogarProgresso(c: Cx, carta: string, arg: ArgProg = {}) {
  const { G, eu } = c;
  if (!ehCK(G) || eu !== c.atual || !G.jog[eu].prog.includes(carta) || carta === 'guindaste') return false;
  // Alquimia so antes dos dados; as outras, na fase de acao.
  if (G.fase !== (carta === 'alquimia' ? 'rolar' : 'acao') || G.gratis) return false;
  if (!arg || typeof arg !== 'object') return false;
  // Sai da mao antes do efeito, para nao ser espiada/duplicada.
  G.jog[eu].prog.splice(G.jog[eu].prog.indexOf(carta), 1);
  anotar(G, `{${eu}} jogou ${PROGRESSO[carta].nome}.`);
  if (!aplicar(c, carta, arg)) return false;
  devolver(G, carta);
  return true;
}

export function descartarProgresso(c: Cx, carta: string) {
  const { G, eu } = c;
  const j = G.jog[eu];
  if (!ehCK(G) || !j?.prog.includes(carta) || j.prog.length <= 4) return false;
  const item = G.pend.find((x) => x.p === eu && x.tipo === 'excesso');
  if (!item && !naAcao(c)) return false;
  devolver(G, j.prog.splice(j.prog.indexOf(carta), 1)[0]);
  if (item && j.prog.length <= 4) resolvida(G, item);
  if (G.fase !== 'escolha') produzir(G);
  return true;
}

export interface Escolha { v?: number; t?: Trilha; cartas?: Mao; carta?: string; m?: string }

/** Resolve a pendencia de quem joga. */
export function escolher(c: Cx, a: Escolha) {
  const { G, eu } = c;
  if (G.fase !== 'escolha' || !a || typeof a !== 'object') return false;
  const item = G.pend.find((x) => x.p === eu && x.tipo !== 'excesso');
  if (!item) return false;
  const j = G.jog[eu];
  if (item.tipo === 'saque') {
    if (!cidadesSaqueaveis(G, eu).includes(a.v!)) return false;
    saquear(G, eu, a.v!);
  } else if (item.tipo === 'sorteado') {
    if (!TRILHAS.includes(a.t!) || (!G.decks[a.t!].length && TRILHAS.some((t) => G.decks[t].length))) return false;
    resolvida(G, item);
    comprarProgresso(G, eu, a.t!, c.atual);
    if (G.fase !== 'escolha') produzir(G);
    return true;
  } else if (item.tipo === 'desalojado') {
    if (!alcance(G, eu, item.de).some((w) => w === a.v && !G.pv[w] && !G.cav[w])) return false;
    G.cav[a.v!] = { p: eu, n: item.n as 1 | 2 | 3, ativo: item.ativo, desde: 0, subiu: 0 };
    R.atualizarCaminho(G);
  } else if (item.tipo === 'alfandega') {
    const m = a.m!;
    if (!(MERCADORIAS as readonly string[]).includes(m) || !j.res[m]) return false;
    const outro = G.jog[item.para];
    if (outro.res[item.r]) {
      transferir(outro.res, j.res, { [item.r]: 1 });
      transferir(j.res, outro.res, { [m]: 1 });
    }
  } else if (item.tipo === 'dar') {
    const cartas = a.cartas;
    if (!maoValida(cartas, chavesDe(G)) || qtd(cartas) !== item.n || !tem(j.res, cartas)) return false;
    transferir(j.res, G.jog[item.para].res, cartas);
  } else if (item.tipo === 'guilda') {
    const alvo = G.jog[item.alvo];
    const cartas = a.cartas;
    if (!maoValida(cartas, chavesDe(G)) || qtd(cartas) !== Math.min(2, qtd(alvo.res)) || !tem(alvo.res, cartas)) return false;
    transferir(alvo.res, j.res, cartas);
  } else if (item.tipo === 'espiar') {
    const alvo = G.jog[item.alvo];
    if (!a.carta || !alvo.prog.includes(a.carta)) return false;
    j.prog.push(...alvo.prog.splice(alvo.prog.indexOf(a.carta), 1));
  } else if (item.tipo === 'traido') {
    const k = G.cav[a.v!];
    if (k?.p !== eu) return false;
    delete G.cav[a.v!];
    resolvida(G, item);
    R.atualizarCaminho(G);
    // Quem traiu coloca um cavaleiro da mesma forca ou menor, se tiver peca e lugar.
    const n = [k.n, 2, 1].find((x) => x <= k.n && temPeca(G, item.para, x));
    if (n && vagasCavaleiro(G, item.para).length) pedir(G, { p: item.para, tipo: 'refugo', n, ativo: k.ativo });
    return true;
  } else if (item.tipo === 'refugo') {
    if (!vagasCavaleiro(G, eu).includes(a.v!)) return false;
    G.cav[a.v!] = { p: eu, n: item.n as 1 | 2 | 3, ativo: item.ativo, desde: 0, subiu: 0 };
    R.atualizarCaminho(G);
  } else return false;
  resolvida(G, item);
  if (G.fase !== 'escolha') produzir(G);
  return true;
}

export { NOME, somar };
