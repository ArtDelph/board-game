import type { Game, MoveFn } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import {
  BECO, BENS, FAMA_PRESENTE, CHIQUES, CHIQUES_SOLO, COMPANHEIROS, HIDRAS, LOJAS, LOJAS_SOLO, MELHORIAS, MELHORIAS_SOLO, NOME_BEM, PARTITURA,
  chique, dragao, encanto, encantos, loja, melhoria,
  type Bem, type Chique, type Comp, type Ficha, type Premio,
} from './dados';
import { aplicarConquistas, conquistasCumpridas, validas } from './conquistas';

export interface Opcoes { baralho?: 'roxo' | 'dourado'; companheiros?: 'nao' | 'base' | 'dd'; parques?: boolean; duplas?: boolean; ancioes?: boolean; hidras?: boolean; extra?: boolean; conquistas?: string[] }

export interface Jogador {
  bens: Record<Bem, number>; moedas: number; fama: number;
  mao: string[]; visitantes: string[]; pontuados: string[];
  /** Visitantes a escolher no primeiro turno. */
  escolha: string[];
  bemInicial: boolean;
  reservado: string | null; reservaInicial: boolean;
  comp: { id: Comp; usado: boolean } | null;
  melhorias: string[];
  cor: Bem;
  /** Casa da vila onde está a ficha. */
  ficha: number | null;
  nMao?: number; nVis?: number;
}
export interface Casa { id: string; vagas: string[][]; encantos: string[]; oculta?: boolean; cheia?: boolean; beco?: boolean[] }
export type Ref = { casa: number; vaga: number; pilha: number } | { parque: number } | { mao: string };

export type Pend =
  | { t: 'bens'; n: number; regra: 'iguais' | 'distintos' | 'livre'; opc: Bem[]; motivo: string }
  | { t: 'dragao'; n: number; soParque?: boolean; acender?: boolean; costura?: boolean }
  | { t: 'parqueAcender'; n: number; feitos: string[] }
  | { t: 'pedra'; cartas: string[] }
  | { t: 'colocar'; livre?: boolean; brasa?: boolean; atelie?: boolean; casa?: number; venus?: boolean; chowder?: boolean; manny?: boolean; carne?: boolean }
  | { t: 'trocar'; ref: Ref; tank?: boolean }
  | { t: 'presente' }
  | { t: 'acender'; ref: Ref; carta?: string }
  | { t: 'denovo' }
  | { t: 'dar'; que: 'dragao' | 'chique'; cartas: string[] }
  | { t: 'encbens' }
  | { t: 'descer' }
  | { t: 'poco'; n: number }
  | { t: 'hidras'; ids: string[] }
  | { t: 'maoAcender'; n: number }
  | { t: 'encNpc' }
  | { t: 'devolver'; n: number }
  | { t: 'peter'; casas: number[] };

export interface Turno {
  passo: 'visitar' | 'escolher' | 'colher' | 'encantar';
  casa: number | null;
  colocou: boolean; acendeu: boolean; usouHab: number; habExtra: boolean; melhorou: boolean;
  /** Dragões já acesos neste turno (no encantar, cada um uma vez). */
  acesos: string[];
  /** Casa onde o último dragão foi colocado. */
  colocadoEm: number | null;
  novas: number[];
  todos: boolean; pocus: boolean; ferro: boolean; parqueFogo: boolean; parqueAceso: boolean;
  extra: boolean;
  /** Último dragão aceso (Encanação). */
  ultimo: Ref | null;
  fim: number;
  /** Solo: ofício do fantasma. */
  fantasma?: Bem;
  /** Turno extra do Pipo: só esta casa. */
  so?: number;
  /** Ponto Mimoso: dragão pego ao colher lá. */
  costura?: string;
}

export interface FcState {
  opc: Required<Opcoes>;
  vila: (Casa | null)[];
  parque: string[];
  baralho: string[];
  lojas: string[];
  chiques: string[];
  encBaralho: string[];
  fileira: string[];
  melBaralho: string[];
  melhorias: string[];
  jog: Record<string, Jogador>;
  npc: Partial<Record<Bem, number>>;
  turno: Turno;
  pend: Pend[];
  primeiro: string;
  gatilho: string | null;
  restam: number | null;
  turnos: number;
  log: string[];
  fim: { vencedores: string[]; pontos: Record<string, number>; detalhes: string[]; titulo?: string; conquistas?: { cumpridas: string[]; pode: number } } | null;
  n?: { baralho: number; enc: number; chiques: number; lojas: number };
}

type Rand = { Die: (n: number) => number; Shuffle: <T>(a: T[]) => T[] };
interface Amb { G: FcState; p: string; random: Rand; events: { endTurn: (a?: { next: string }) => void } }

const anotar = (G: FcState, t: string) => { G.log.push(t); if (G.log.length > 40) G.log.shift(); };
const nomeP = (p: string) => `{${p}}`;
export const solo = (G: FcState) => Object.keys(G.jog).length === 1;
const modulos = (G: FcState) => G.opc.parques || G.opc.duplas || G.opc.ancioes || G.opc.hidras;
const eBem = (x: unknown): x is Bem => BENS.includes(x as Bem);
const eFicha = (x: unknown): x is Ficha => x === 'moeda' || eBem(x);
const int = (x: unknown): x is number => Number.isInteger(x);

export const casaDe = (G: FcState, c: unknown): Casa | null => (int(c) && c >= 0 && c < G.vila.length ? G.vila[c] : null);
export const casaAberta = (G: FcState, c: unknown): Casa | null => { const x = casaDe(G, c); return x && !x.oculta ? x : null; };
export const dragoesDe = (c: Casa) => c.vagas.flat();

/** Vizinhas na mesma rua: casas 0-5, 6-11 e as duas do parque (a Casa das Duplas não tem vizinhas). */
export function vizinhas(G: FcState, c: number): number[] {
  const rua = (i: number) => (i < 6 ? 0 : i < 12 ? 1 : G.opc.duplas && i === G.vila.length - 1 ? 9 : 2);
  return [c - 1, c + 1].filter((i) => i >= 0 && i < G.vila.length && rua(i) === rua(c) && rua(i) !== 9);
}

// ---------- Fichas ----------
const tem = (j: Jogador, f: Ficha) => (f === 'moeda' ? j.moedas : j.bens[f]);
const somar = (j: Jogador, f: Ficha, n: number) => { if (f === 'moeda') j.moedas += n; else j.bens[f] += n; };
/** O jogador tem todas as fichas da lista? */
export function possui(j: Jogador, fichas: Ficha[]) {
  const c: Partial<Record<Ficha, number>> = {};
  for (const f of fichas) c[f] = (c[f] ?? 0) + 1;
  return (Object.keys(c) as Ficha[]).every((f) => tem(j, f) >= c[f]!);
}
const tirar = (j: Jogador, fichas: Ficha[]) => { for (const f of fichas) somar(j, f, -1); };

/** `pag` quita exatamente `custo`? Moeda é curinga (salvo `semMoeda`); Ferro também com o Bento. */
export function quita(custo: Bem[], pag: unknown, semMoeda = false, ferro = false): pag is Ficha[] {
  if (!Array.isArray(pag) || pag.length !== custo.length || !pag.every(eFicha)) return false;
  const falta = [...custo];
  let curingas = 0;
  for (const f of pag as Ficha[]) {
    const i = falta.indexOf(f as Bem);
    if (i >= 0) falta.splice(i, 1);
    else if ((f === 'moeda' && !semMoeda) || (f === 'ferro' && ferro)) curingas++;
    else return false;
  }
  return curingas === falta.length;
}

/** Sugestão de pagamento (bens primeiro, depois Ferro do Bento e moedas); null se não der. */
export function pagamento(j: Jogador, custo: Bem[], semMoeda = false, ferro = false): Ficha[] | null {
  const resta: Record<string, number> = { ...j.bens, moeda: j.moedas };
  const pag: Ficha[] = [], falta: number[] = [];
  custo.forEach((b, i) => { if (resta[b] > 0) { resta[b]--; pag.push(b); } else falta.push(i); });
  for (let i = 0; i < falta.length; i++) {
    if (ferro && resta.ferro > 0) { resta.ferro--; pag.push('ferro'); } else if (!semMoeda && resta.moeda > 0) { resta.moeda--; pag.push('moeda'); } else return null;
  }
  return pag;
}

// ---------- Baralhos ----------
function comprarDragao(G: FcState, p: string): string | undefined {
  const id = G.baralho.shift();
  if (!G.baralho.length && !G.gatilho) G.gatilho = p;
  return id;
}
function revelarEncanto(G: FcState, p: string) {
  const id = G.encBaralho.shift();
  if (id) G.fileira.push(id);
  if (!G.encBaralho.length && !G.gatilho) G.gatilho = p;
}
function comprarChique(G: FcState, p: string, n: number) {
  for (let i = 0; i < n; i++) { const id = G.chiques.shift(); if (id) G.jog[p].visitantes.push(id); }
}

// ---------- Prêmios e colocação ----------
function premiar(G: FcState, p: string, premio: Premio, semFama = false) {
  const j = G.jog[p];
  if (premio.fama) { if (semFama) j.moedas += premio.fama; else j.fama += premio.fama; }
  if (premio.moedas) j.moedas += premio.moedas;
  if (premio.chique) comprarChique(G, p, premio.chique);
  if (premio.dragao && G.baralho.length + G.parque.length) G.pend.push({ t: 'dragao', n: premio.dragao });
}

/** Espaços vazios onde a carta cabe: [casa, vaga]. */
export function vagasPara(G: FcState, carta: string, livre = false, casa?: number): [number, number][] {
  const tipos = dragao(carta).tipos;
  const r: [number, number][] = [];
  G.vila.forEach((c, i) => {
    if (!c || c.oculta || (casa !== undefined && i !== casa)) return;
    const l = loja(c.id);
    l.vagas.forEach((v, k) => {
      const cabeIcone = livre || v.icones.includes('curinga') || tipos.some((t) => v.icones.includes(t));
      // Na Casa das Duplas também se empilha sobre um dragão sozinho (o ícone do espaço continua valendo).
      if (cabeIcone && c.vagas[k].length < (l.dupla ? 2 : 1)) r.push([i, k]);
    });
  });
  return r;
}

function encher(G: FcState, i: number) {
  const c = G.vila[i]!, l = loja(c.id);
  if (c.cheia || !l.vagas.length || dragoesDe(c).length < l.vagas.length * (l.dupla ? 2 : 1)) return;
  c.cheia = true;
  const vazio = G.vila.indexOf(null);
  if (vazio < 0 || !G.lojas.length) return;
  const id = G.lojas.shift()!;
  G.vila[vazio] = novaCasa(id, true);
  G.turno.novas.push(vazio);
  anotar(G, `${l.nome} lotou: uma loja nova chega à vila.`);
}

const novaCasa = (id: string, oculta = false): Casa => ({
  id, vagas: loja(id).vagas.map(() => []), encantos: [],
  ...(oculta ? { oculta: true } : {}), ...(loja(id).hab === 'beco' ? { beco: BECO.map(() => false) } : {}),
});

/** Coloca a carta (já fora da mão) num espaço; devolve true se ganhou o prêmio (não empilhou). */
function assentar(G: FcState, p: string, carta: string, casa: number, vaga: number, semFama = false) {
  const c = G.vila[casa]!, pilha = c.vagas[vaga];
  const empilhou = pilha.length > 0;
  pilha.push(carta);
  G.turno.colocadoEm = casa;
  anotar(G, `${nomeP(p)} colocou ${dragao(carta).nome} em ${loja(c.id).nome}.`);
  encher(G, casa);
  if (!empilhou) premiar(G, p, loja(c.id).vagas[vaga].premio, semFama);
  return !empilhou;
}

// ---------- Acender ----------
export function dragaoEm(G: FcState, p: string, ref: unknown): string | null {
  const r = ref as Ref | null;
  if (!r || typeof r !== 'object') return null;
  if ('mao' in r) return G.jog[p].mao.includes(r.mao) ? r.mao : null;
  if ('parque' in r) return int(r.parque) ? G.parque[r.parque] ?? null : null;
  const c = casaAberta(G, r.casa);
  return c && int(r.vaga) && int(r.pilha) ? c.vagas[r.vaga]?.[r.pilha] ?? null : null;
}
function por(G: FcState, p: string, ref: Ref, id: string) {
  if ('mao' in ref) G.jog[p].mao[G.jog[p].mao.indexOf(ref.mao)] = id;
  else if ('parque' in ref) G.parque[ref.parque] = id;
  else G.vila[ref.casa]!.vagas[ref.vaga][ref.pilha] = id;
}

/** Alvos de troca (poção): outro dragão da vila; com módulos, nunca da mesma loja. */
export function alvosTroca(G: FcState, ref: Ref): { casa: number; vaga: number; pilha: number }[] {
  const r: { casa: number; vaga: number; pilha: number }[] = [];
  G.vila.forEach((c, casa) => {
    if (!c || c.oculta) return;
    if ('casa' in ref && ref.casa === casa && (modulos(G) || G.opc.companheiros === 'dd')) return;
    c.vagas.forEach((pl, vaga) => pl.forEach((_, pilha) => {
      if (!('casa' in ref && ref.casa === casa && ref.vaga === vaga && ref.pilha === pilha)) r.push({ casa, vaga, pilha });
    }));
  });
  return r;
}

/** Bens que o Ferro pode pegar no lugar onde o dragão está. */
function bensDoLugar(G: FcState, p: string, ref: Ref): Bem[] {
  if ('casa' in ref) {
    const c = G.vila[ref.casa]!, i = loja(c.id).icone;
    if (i === 'curinga') return [...BENS];
    return [...new Set([...(eBem(i) ? [i] : []), ...dragoesDe(c).flatMap((d) => dragao(d).tipos)])];
  }
  const ids = 'mao' in ref ? G.jog[p].mao : G.parque;
  return [...new Set(ids.flatMap((d) => dragao(d).tipos))];
}

const podeColocar = (G: FcState, p: string, livre = false) => G.jog[p].mao.some((c) => vagasPara(G, c, livre).length);
export const temFichas = (j: Jogador) => j.moedas + BENS.reduce((s, b) => s + j.bens[b], 0) > 0;

/** Aplica o poder do dragão que está em `ref` (resolve o que for possível). */
function poder(G: FcState, p: string, ref: Ref, random: Rand) {
  const id = dragaoEm(G, p, ref);
  if (!id) return;
  const d = dragao(id);
  G.turno.ultimo = ref;
  anotar(G, `${nomeP(p)} acendeu ${d.nome}.`);
  if (d.hidra === 'venus') { if (podeColocar(G, p, true)) G.pend.push({ t: 'colocar', livre: true, venus: true }); return; }
  if (d.hidra === 'tank') { if (alvosTroca(G, ref).length) G.pend.push({ t: 'trocar', ref, tank: true }); return; }
  if (d.hidra === 'chowder') { if (podeColocar(G, p)) G.pend.push({ t: 'colocar', chowder: true }); return; }
  if (d.hidra === 'rosemary') {
    if (G.baralho.length >= 2) G.pend.push({ t: 'dar', que: 'dragao', cartas: [comprarDragao(G, p)!, comprarDragao(G, p)!] });
    return;
  }
  const t = d.tipos[0];
  if (t === 'ferro') G.pend.push({ t: 'bens', n: 2, regra: 'iguais', opc: bensDoLugar(G, p, ref), motivo: d.nome });
  else if (t === 'carne') { if (podeColocar(G, p)) G.pend.push({ t: 'colocar', carne: true }); }
  else if (t === 'pao') { if (G.baralho.length + G.parque.length) G.pend.push({ t: 'dragao', n: 1 }); }
  else if (t === 'cristal') G.pend.push({ t: 'bens', n: 3, regra: 'distintos', opc: [...BENS], motivo: d.nome });
  else if (t === 'pocao') { if (alvosTroca(G, ref).length) G.pend.push({ t: 'trocar', ref }); }
  else if (temFichas(G.jog[p])) G.pend.push({ t: 'presente' });
}

/** Dá para acender o dragão em `ref` agora (fora de pendências)? */
export function podeAcender(G: FcState, p: string, ref: Ref): boolean {
  const id = dragaoEm(G, p, ref), t = G.turno;
  if (!id || G.pend.length || (t.passo !== 'colher' && t.passo !== 'encantar') || t.acesos.includes(id)) return false;
  if ('parque' in ref) return t.parqueFogo && t.passo === 'encantar';
  if (!('casa' in ref) || ref.casa !== t.casa || t.parqueFogo) return false;
  // A Escama vem depois de acender tudo.
  if (t.passo === 'encantar') return !t.melhorou;
  if (t.todos) return true;
  if (!t.acendeu) return t.usouHab === 0;
  // Casa das Duplas: os dois do mesmo par.
  const c = G.vila[ref.casa]!;
  return !!loja(c.id).dupla && c.vagas[ref.vaga].some((d) => t.acesos.includes(d));
}

// ---------- Colher ----------
function colherBens(G: FcState, p: string, casa: number, visita = false) {
  const c = G.vila[casa]!, l = loja(c.id), j = G.jog[p];
  if (l.icone === 'curinga') G.pend.push({ t: 'bens', n: 1, regra: 'livre', opc: [...BENS], motivo: l.nome });
  else if (l.icone === 'moeda') j.moedas += l.hab === 'poco' ? 3 : 1;
  else if (l.icone === 'dragao') { if (G.baralho.length + G.parque.length) G.pend.push({ t: 'dragao', n: 1, ...(visita && l.hab === 'costura' ? { costura: true } : {}) }); }
  else j.bens[l.icone]++;
  for (const e of c.encantos) j.bens[encanto(e).tipo]++;
  for (const id of dragoesDe(c)) {
    const d = dragao(id);
    if (d.tipos.length > 1) G.pend.push({ t: 'bens', n: 1, regra: 'livre', opc: d.tipos, motivo: d.nome });
    else j.bens[d.tipos[0]]++;
  }
}

// ---------- Visitar ----------
/** Quem precisa receber 1 ficha para você entrar. */
export function pedagio(G: FcState, p: string, casa: number): string[] {
  const c = casaAberta(G, casa);
  if (!c || loja(c.id).semPedagio) return [];
  const outros = Object.keys(G.jog).filter((q) => q !== p && G.jog[q].ficha === casa);
  const fantasmas = (Object.keys(G.npc) as Bem[]).filter((b) => G.npc[b] === casa).map((b) => `npc-${b}`);
  return [...outros, ...fantasmas];
}
export function podeVisitar(G: FcState, p: string, casa: number) {
  const j = G.jog[p];
  if (!casaAberta(G, casa) || j.ficha === casa || (G.turno.so !== undefined && G.turno.so !== casa)) return false;
  return pedagio(G, p, casa).length <= j.moedas + BENS.reduce((s, b) => s + j.bens[b], 0);
}
export const semVisita = (G: FcState, p: string) => !G.vila.some((_, i) => podeVisitar(G, p, i));

// ---------- Visitantes ----------
const naVila = (G: FcState) => G.vila.filter((c): c is Casa => !!c && !c.oculta);
const tipoNaVila = (G: FcState, t: Bem) => naVila(G).flatMap(dragoesDe).filter((d) => dragao(d).tipos.includes(t)).length;

/** Fama de um visitante de lua (fim de jogo). Talismã e Compadre são tratados à parte. */
function valorLua(G: FcState, p: string, c: Chique): number {
  const m = c.meta, j = G.jog[p];
  if (m.k === 'tipoVila') {
    const n = tipoNaVila(G, m.t);
    return n ? n + (BENS.every((b) => tipoNaVila(G, b) <= n) ? 3 : 0) : 0;
  }
  if (m.k === 'maisBem') {
    const n = j.bens[m.t];
    return n + (n >= 3 && Object.values(G.jog).every((o) => o.bens[m.t] <= n) ? 3 : 0);
  }
  if (m.k === 'pares') return 2 * BENS.filter((b) => j.bens[b] % 2 === 0).length;
  if (m.k === 'impares') return BENS.filter((b) => j.bens[b] % 2 === 1).length;
  if (m.k === 'turma') return 2 * (j.visitantes.length + j.pontuados.length - 1);
  return 0;
}

/** Ofícios diferentes entre os dragões, valendo um só por dragão (regra dos híbridos nos visitantes de sol). */
function maisOficios(ids: string[], usados: Bem[] = []): number {
  const [a, ...resto] = ids;
  if (!a) return usados.length;
  return Math.max(maisOficios(resto, usados), ...dragao(a).tipos.filter((t) => !usados.includes(t)).map((t) => maisOficios(resto, [...usados, t])));
}

/**
 * Cumpre a meta de `c` agora (cobrando o custo). `arg` depende da meta.
 * Devolve a fama ou null se não puder; só altera o estado quando dá certo.
 */
function cumprir(G: FcState, p: string, c: Chique, arg: unknown): number | null {
  const m = c.meta, j = G.jog[p], t = G.turno;
  const casa = casaAberta(G, t.casa);
  switch (m.k) {
    case 'distintos': {
      if (!Array.isArray(arg) || !arg.length || arg.length > 6 || !arg.every(eFicha) || !possui(j, arg)) return null;
      const bens = arg.filter((f) => f !== 'moeda');
      if (new Set(bens).size !== bens.length) return null;
      tirar(j, arg);
      return arg.length;
    }
    case 'pocus':
      if ((t.passo !== 'colher' && t.passo !== 'encantar') || !casa) return null;
      t.pocus = true;
      return 0;
    case 'taylor': return t.colocadoEm === null ? null : 2 * dragoesDe(G.vila[t.colocadoEm]!).length;
    case 'brilho': return t.passo === 'encantar' ? 5 : null;
    case 'tilintar': return t.passo === 'encantar' ? naVila(G).reduce((s, x) => s + x.encantos.length, 0) : null;
    case 'estouro': {
      const a = arg as { enc?: string; pag?: unknown; vezes?: number } | undefined;
      if (!a || !G.fileira.includes(a.enc!)) return null;
      const e = encanto(a.enc!), vezes = e.tabela ? a.vezes ?? 1 : 1;
      if (!int(vezes) || vezes < 1 || vezes > (e.tabela?.length ?? 1)) return null;
      if (!quita(Array(vezes).fill(e.custo).flat(), a.pag, e.semMoeda) || !possui(j, a.pag)) return null;
      tirar(j, a.pag);
      premiar(G, p, e.premio);
      return e.tabela?.[vezes - 1] ?? 0;
    }
    case 'espalhado': return naVila(G).filter((x) => dragoesDe(x).length >= 2).length >= 3 ? 7 : null;
    case 'ouro': {
      const n = naVila(G).reduce((s, x) => s + loja(x.id).vagas.filter((v, i) => v.premio.moedas && x.vagas[i].length).length, 0);
      return n ? 2 * n : null;
    }
    case 'deslumbre': return casa && maisOficios(dragoesDe(casa)) >= 3 ? 5 : null;
    case 'paga': {
      const pag = pagamento(j, [m.t, m.t, m.t]);
      if (!pag) return null;
      tirar(j, pag);
      return 6;
    }
    case 'tresLojas': return naVila(G).filter((x) => dragoesDe(x).some((d) => dragao(d).tipos.includes(m.t))).length >= 3 ? 6 : null;
    case 'partituras': return j.melhorias.length ? 3 * j.melhorias.length : null;
    default: return null;
  }
}

/** Pontua um visitante da mão agora; `bazar` permite os de lua como no fim do jogo. */
function pontuarChique(G: FcState, p: string, id: unknown, arg: unknown, bazar: boolean): boolean {
  const j = G.jog[p];
  if (!j.visitantes.includes(id as string)) return false;
  const c = chique(id as string);
  let fama: number | null;
  if (c.quando === 'sol') fama = cumprir(G, p, c, arg);
  else if (!bazar) return false;
  else if (c.meta.k === 'devolve') {
    const ids = arg as string[];
    if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length || !ids.every((x) => x !== id && j.visitantes.includes(x))) return false;
    j.visitantes = j.visitantes.filter((x) => !ids.includes(x));
    G.chiques.push(...ids);
    fama = 3 * ids.length;
  } else fama = valorLua(G, p, c) || null;
  if (fama === null) return false;
  j.visitantes.splice(j.visitantes.indexOf(c.id), 1);
  j.pontuados.push(c.id);
  j.fama += fama;
  anotar(G, `${nomeP(p)} recebeu ${c.nome}${fama ? ` (+${fama})` : ''}.`);
  return true;
}

// ---------- Fim ----------
function terminar(G: FcState) {
  const detalhes: string[] = [];
  // Cópia simples: aqui G é um rascunho do immer (structuredClone não aceita).
  const antes = Object.fromEntries(Object.entries(G.jog).map(([p, j]) => [p, { bens: { ...j.bens }, moedas: j.moedas }]));
  /** Visitantes de lua cumpridos no fim (contam para a conquista dos 8). */
  let luasFeitas = 0;
  for (const [p, j] of Object.entries(G.jog)) {
    if (j.moedas) detalhes.push(`${nomeP(p)}: +${j.moedas} das moedas.`);
    j.fama += j.moedas;
    j.moedas = 0;
  }
  // Os bens não mudam na pontuação final, então a ordem entre jogadores não importa.
  for (const [p, j] of Object.entries(G.jog)) {
    const luas = j.visitantes.filter((id) => chique(id).quando === 'lua');
    const talisma = luas.find((id) => chique(id).meta.k === 'devolve');
    if (talisma) {
      // Devolve o que não renderia mais de 3 guardado.
      const fora = j.visitantes.filter((id) => id !== talisma && (chique(id).quando === 'sol' || valorLua(G, p, chique(id)) < 3));
      if (fora.length) {
        // O próprio Talismã sai da mão (senão o Compadre o contaria duas vezes).
        j.visitantes = j.visitantes.filter((id) => id !== talisma && !fora.includes(id));
        j.fama += 3 * fora.length;
        j.pontuados.push(talisma);
        detalhes.push(`${nomeP(p)}: +${3 * fora.length} com o Talismã.`);
      }
    }
    for (const id of j.visitantes.filter((x) => chique(x).quando === 'lua' && chique(x).meta.k !== 'devolve')) {
      const v = valorLua(G, p, chique(id));
      if (!v) continue;
      j.fama += v;
      luasFeitas++;
      detalhes.push(`${nomeP(p)}: +${v} com ${chique(id).nome}.`);
    }
  }
  const ids = Object.keys(G.jog);
  const bens = (p: string) => BENS.reduce((s, b) => s + antes[p].bens[b], 0);
  const chave = (p: string) => [G.jog[p].fama, G.jog[p].mao.length, bens(p)];
  const cmp = (a: string, b: string) => { const x = chave(a), y = chave(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; };
  const ordem = [...ids].sort(cmp);
  const pontos = Object.fromEntries(ids.map((p) => [p, G.jog[p].fama]));
  G.fim = { vencedores: ids.filter((p) => !cmp(p, ordem[0])), pontos, detalhes };
  if (solo(G)) {
    const f = pontos[ids[0]], [a, b] = modulos(G) ? [90, 110] : [75, 90];
    G.fim.titulo = f >= b ? 'Mestre da Brasa' : f >= a ? 'Guardião da Chama' : 'Lojista';
    const j = G.jog[ids[0]];
    const cumpridas = conquistasCumpridas(G, { moedas: antes[ids[0]].moedas, bens: bens(ids[0]), visitantes: j.pontuados.length + luasFeitas, modulos: modulos(G) });
    G.fim.conquistas = { cumpridas, pode: f >= b ? 2 : f >= a ? 1 : 0 };
  }
}

// ---------- Fim de turno ----------
const novoTurno = (): Turno => ({
  passo: 'visitar', casa: null, colocou: false, acendeu: false, usouHab: 0, habExtra: false, melhorou: false, acesos: [], colocadoEm: null, novas: [],
  todos: false, pocus: false, ferro: false, parqueFogo: false, parqueAceso: false, extra: false, ultimo: null, fim: 0,
});

function revelarLojas(G: FcState, p: string) {
  for (const i of G.turno.novas) {
    const c = G.vila[i]!;
    delete c.oculta;
    anotar(G, `Abriu: ${loja(c.id).nome}.`);
    if (loja(c.id).eterna) for (const v of [0, 2]) { const d = comprarDragao(G, p); if (d) c.vagas[v].push(d); }
  }
}

/** Passo do dragão fantasma (solo). */
function fantasma(G: FcState, p: string) {
  for (let t = G.baralho.length; t > 0; t--) {
    const id = comprarDragao(G, p)!;
    const tipos = dragao(id).tipos;
    const alvo = vagasPara(G, id).find(([c, v]) => !G.vila[c]!.vagas[v].length);
    if (!alvo) { G.baralho.push(id); continue; }
    const [c, v] = alvo;
    G.vila[c]!.vagas[v].push(id);
    anotar(G, `${dragao(id).nome} foi para ${loja(G.vila[c]!.id).nome}.`);
    encher(G, c);
    // Híbrido vale o primeiro ofício que o espaço aceita.
    const icones = loja(G.vila[c]!.id).vagas[v].icones;
    const tipo = tipos.find((x) => icones.includes(x)) ?? tipos[0];
    if (tipo !== G.jog[p].cor) G.npc[tipo] = c;
    G.turno.fantasma = tipo;
    if (opcoesNpc(G, tipo).length) G.pend.push({ t: 'encNpc' });
    return;
  }
}
/** Encantamentos que o solo pode lançar depois do dragão fantasma: [encanto, casa]. */
export function opcoesNpc(G: FcState, tipo: Bem | undefined = G.turno.fantasma): [string, number][] {
  const r: [string, number][] = [];
  for (const e of G.fileira) {
    if (encanto(e).tipo !== tipo) continue;
    G.vila.forEach((c, i) => {
      if (!c || c.oculta || c.encantos.length >= 3) return;
      const ic = loja(c.id).icone;
      if (ic === 'curinga' || ic === tipo) r.push([e, i]);
    });
  }
  return r;
}

/** Etapas do fim do turno; para sempre que surgir uma pendência e retoma depois. */
function fechar({ G, p, events }: Amb) {
  const t = G.turno, j = G.jog[p], sozinho = solo(G);
  while (!G.pend.length) {
    switch (t.fim++) {
      case 0: revelarLojas(G, p); break;
      case 1:
        for (const b of BENS) j.bens[b] = Math.min(7, j.bens[b]);
        if (j.mao.length > 6) G.pend.push({ t: 'devolver', n: j.mao.length - 6 });
        break;
      case 2:
        while (G.parque.length < 5 && G.baralho.length) G.parque.push(comprarDragao(G, p)!);
        if (!sozinho) while (G.fileira.length < 5 && G.encBaralho.length) revelarEncanto(G, p);
        break;
      case 3:
        // No último turno do solo não há dragão fantasma.
        if (sozinho) { t.novas = []; if (G.restam !== 1) fantasma(G, p); }
        break;
      case 4:
        if (sozinho) { while (G.fileira.length < 5 && G.encBaralho.length) revelarEncanto(G, p); revelarLojas(G, p); }
        if (G.opc.ancioes) while (G.melhorias.length < 2 && G.melBaralho.length) G.melhorias.push(G.melBaralho.shift()!);
        break;
      case 5:
        if (j.comp?.id === 'peter' && !j.comp.usado) {
          const casas = t.novas.filter((i) => podeVisitar(G, p, i));
          if (casas.length) G.pend.push({ t: 'peter', casas });
        }
        break;
      default: {
        if (!t.extra) {
          if (G.restam !== null) G.restam--;
          else if (G.gatilho) { G.restam = Object.keys(G.jog).length; anotar(G, 'Um baralho acabou: cada um joga mais um turno.'); }
          if (G.restam === 0) { terminar(G); return; }
        }
        const { extra, so } = t;
        G.turno = novoTurno();
        if (so !== undefined) G.turno.so = so;
        G.turnos++;
        events.endTurn(extra ? { next: p } : undefined);
        return;
      }
    }
  }
}

// ---------- Jogadas ----------
/** Descarta escolhas que ficaram impossíveis (ex.: o baralho acabou no meio de uma sequência). */
function limpar(G: FcState, p: string) {
  const j = G.jog[p];
  const impossivel = (x: Pend) => {
    switch (x.t) {
      case 'dragao': return !G.parque.length && (x.soParque || !G.baralho.length);
      case 'colocar': return !podeColocar(G, p, x.livre);
      case 'trocar': return !dragaoEm(G, p, x.ref) || !alvosTroca(G, x.ref).length;
      case 'presente': return !temFichas(j);
      case 'maoAcender': return !j.mao.length;
      case 'parqueAcender': return !G.parque.some((d) => !x.feitos.includes(d));
      case 'poco': case 'denovo': return j.moedas < 1;
      case 'encbens': return !G.fileira.length && !j.reservado;
      case 'descer': return !j.visitantes.length;
      case 'acender': return x.carta ? !acharNaVila(G, x.carta) : !dragaoEm(G, p, x.ref);
      default: return false;
    }
  };
  while (G.pend.length && impossivel(topo(G))) G.pend.pop();
}

type Jogada = (a: Amb, ...args: any[]) => boolean | void; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Todas rodam só no servidor (mão, baralhos e sorte são secretos) e sem argumentos no histórico. */
const jogada = (f: Jogada, comPend = false): { move: MoveFn<FcState>; client: false; redact: true } => ({
  client: false,
  redact: true,
  move: ({ G, ctx, random, events }, ...args: unknown[]) => {
    const p = ctx.currentPlayer;
    if (G.fim || (!comPend && G.pend.length) || f({ G, p, random: random as unknown as Rand, events }, ...args) === false) return INVALID_MOVE;
    limpar(G, p);
    // Fim do turno interrompido por uma escolha: retoma quando ela se resolve.
    if (G.turno.fim && !G.pend.length && !G.fim) fechar({ G, p, random: random as unknown as Rand, events });
  },
});

const emPreparo = (j: Jogador) => j.escolha.length > 0 || j.bemInicial || j.reservaInicial;
const topo = (G: FcState) => G.pend[G.pend.length - 1];

function colocar({ G, p }: Amb, carta: unknown, casa: unknown, vaga: unknown): boolean {
  const j = G.jog[p], pd = topo(G), t = G.turno;
  if (!j.mao.includes(carta as string) || !int(casa) || !int(vaga)) return false;
  if (pd) {
    if (pd.t !== 'colocar' || !vagasPara(G, carta as string, pd.livre, pd.casa).some(([c, v]) => c === casa && v === vaga)) return false;
  } else if (t.passo !== 'colher' || t.colocou || t.acendeu || t.usouHab || casa !== t.casa || !vagasPara(G, carta as string).some(([c, v]) => c === casa && v === vaga)) return false;
  const info = pd?.t === 'colocar' ? pd : null;
  if (info) G.pend.pop(); else t.colocou = true;
  j.mao.splice(j.mao.indexOf(carta as string), 1);
  const icones = loja(G.vila[casa]!.id).vagas[vaga].icones;
  const combina = icones.includes('curinga') || dragao(carta as string).tipos.some((x) => icones.includes(x));
  assentar(G, p, carta as string, casa, vaga, info?.atelie);
  if (info?.chowder) {
    const ref = { casa, vaga, pilha: G.vila[casa]!.vagas[vaga].length - 1 };
    for (let i = 0; i < 2; i++) G.pend.push({ t: 'acender', ref, carta: carta as string });
  }
  if (info?.brasa) j.moedas += 2;
  if (info?.venus && combina) j.fama += 2;
  if (info?.manny) {
    // Malu: acende o colocado e os demais daquela loja (um a um, se quiser).
    // O dragão de Carne que colocou pode acender de novo se o novo foi para a loja dele (pág. 17).
    const c = G.vila[casa]!;
    const fonte = info.carne && t.ultimo && 'casa' in t.ultimo && t.ultimo.casa === casa ? dragaoEm(G, p, t.ultimo) : null;
    c.vagas.forEach((pl, v) => pl.forEach((d, k) => { if (!t.acesos.includes(d) || d === fonte) G.pend.unshift({ t: 'acender', ref: { casa, vaga: v, pilha: k } }); }));
  }
  return true;
}

/** Onde a carta está na vila agora (pode ter sido trocada de lugar). */
function acharNaVila(G: FcState, id: string): Ref | null {
  for (const [casa, c] of G.vila.entries()) for (const [vaga, pl] of (c?.vagas ?? []).entries()) {
    const pilha = pl.indexOf(id);
    if (pilha >= 0) return { casa, vaga, pilha };
  }
  return null;
}

/** Acende `ref` (ou troca o poder por 2 de fama com Abracadabra). */
function acenderJa({ G, p, random }: Amb, ref: Ref, fama: boolean) {
  const id = dragaoEm(G, p, ref)!;
  G.turno.acesos.push(id);
  if (fama) { G.jog[p].fama += 2; anotar(G, `${nomeP(p)}: ${dragao(id).nome} rende 2 de fama.`); } else poder(G, p, ref, random);
}

function resolver(a: Amb, ...args: unknown[]): boolean {
  const { G, p, random } = a, j = G.jog[p], pd = topo(G);
  if (!pd) return false;
  const [x, y, z] = args;
  const fecha = () => { G.pend.splice(G.pend.lastIndexOf(pd), 1); };
  switch (pd.t) {
    case 'bens': {
      const lista = (pd.regra === 'iguais' ? Array(pd.n).fill(x) : x) as Bem[];
      if (!Array.isArray(lista) || lista.length !== pd.n || !lista.every((b) => pd.opc.includes(b))) return false;
      if (pd.regra === 'distintos' && new Set(lista).size !== lista.length) return false;
      fecha();
      for (const b of lista) j.bens[b]++;
      return true;
    }
    case 'dragao': {
      const i = x as number;
      if (!int(i) || (i === -1 ? pd.soParque || !G.baralho.length : !G.parque[i])) return false;
      // Parque das Artes: uma vez por turno, acende no lugar de levar.
      if (y === true) {
        if (!G.opc.parques || i < 0 || G.turno.parqueAceso) return false;
        G.turno.parqueAceso = true;
        if (--pd.n <= 0) fecha();
        acenderJa(a, { parque: i }, false);
        return true;
      }
      const id = i === -1 ? comprarDragao(G, p)! : G.parque.splice(i, 1)[0];
      j.mao.push(id);
      if (pd.costura) G.turno.costura = id;
      if (--pd.n <= 0 || (pd.soParque ? !G.parque.length : !G.parque.length && !G.baralho.length)) fecha();
      if (pd.acender) acenderJa(a, { mao: id }, false);
      return true;
    }
    case 'colocar': return colocar(a, x, y, z);
    case 'trocar': {
      const alvo = alvosTroca(G, pd.ref).find((r) => r.casa === x && r.vaga === y && r.pilha === z);
      if (!alvo) return false;
      const meu = dragaoEm(G, p, pd.ref)!, novo = dragaoEm(G, p, alvo)!;
      fecha();
      por(G, p, alvo, meu);
      por(G, p, pd.ref, novo);
      anotar(G, `${nomeP(p)} trocou ${dragao(meu).nome} por ${dragao(novo).nome}.`);
      const onde: Ref = 'mao' in pd.ref ? { mao: novo } : pd.ref;
      G.turno.acesos.push(novo);
      if (pd.tank) G.pend.push({ t: 'denovo' });
      // Outra troca em sequência é opcional (evita vai-e-volta forçado).
      if (dragao(novo).tipos.includes('pocao')) G.pend.push({ t: 'acender', ref: onde }); else poder(G, p, onde, random);
      return true;
    }
    case 'presente': {
      const alvo = x as string, f = y as Ficha;
      if (!eFicha(f) || tem(j, f) < 1 || (solo(G) ? alvo !== 'banco' : alvo === p || !G.jog[alvo])) return false;
      fecha();
      somar(j, f, -1);
      if (G.jog[alvo]) somar(G.jog[alvo], f, 1);
      j.fama += 2;
      anotar(G, `${nomeP(p)} presenteou ${NOME_BEM[f]}${G.jog[alvo] ? ` a ${nomeP(alvo)}` : ''} (+2).`);
      return true;
    }
    case 'acender': {
      const ref = pd.carta ? acharNaVila(G, pd.carta) : pd.ref;
      if (!ref || !dragaoEm(G, p, ref)) return false;
      fecha();
      acenderJa(a, ref, x === true && G.turno.pocus);
      return true;
    }
    case 'denovo': {
      const ref = G.turno.ultimo;
      if (j.moedas < 1 || !ref || !dragaoEm(G, p, ref)) return false;
      fecha();
      j.moedas--;
      poder(G, p, ref, random);
      return true;
    }
    case 'dar': {
      const fica = x as string, alvo = y as string;
      if (!pd.cartas.includes(fica) || (solo(G) ? alvo !== 'banco' : alvo === p || !G.jog[alvo])) return false;
      const vai = pd.cartas.find((c) => c !== fica);
      fecha();
      const chq = pd.que === 'chique';
      (chq ? j.visitantes : j.mao).push(fica);
      if (vai) {
        if (G.jog[alvo]) (chq ? G.jog[alvo].visitantes : G.jog[alvo].mao).push(vai);
        else (chq ? G.chiques : G.baralho).push(vai);
        // Alecrim paga 1 moeda por dar o outro.
        if (!chq) j.moedas++;
      }
      return true;
    }
    case 'encbens': {
      const id = x as string, bens = y as Bem[], reservar = z === true;
      if (!G.fileira.includes(id) && j.reservado !== id) return false;
      const e = encanto(id);
      if (!Array.isArray(bens) || bens.length !== 3 || !bens.every((b) => e.custo.includes(b))) return false;
      if (reservar && (j.reservado || !G.fileira.includes(id))) return false;
      fecha();
      for (const b of bens) j.bens[b]++;
      if (reservar) { G.fileira.splice(G.fileira.indexOf(id), 1); j.reservado = id; }
      return true;
    }
    case 'descer': {
      if (!j.visitantes.includes(x as string)) return false;
      fecha();
      j.visitantes.splice(j.visitantes.indexOf(x as string), 1);
      G.chiques.push(x as string);
      comprarChique(G, p, 2);
      return true;
    }
    case 'poco': {
      if (j.moedas < 1) return false;
      if (random.Die(2) === 1) { j.fama += 2; anotar(G, `${nomeP(p)} tirou cara no poço (+2).`); } else { j.moedas--; anotar(G, `${nomeP(p)} tirou coroa e perdeu a moeda.`); }
      if (--pd.n <= 0 || j.moedas < 1) fecha();
      return true;
    }
    case 'hidras':
    case 'maoAcender': {
      let ref: Ref | null = null;
      if (pd.t === 'maoAcender') ref = j.mao.includes(x as string) ? { mao: x as string } : null;
      else if (pd.ids.includes(x as string)) {
        G.vila.forEach((c, casa) => c?.vagas.forEach((pl, vaga) => pl.forEach((d, pilha) => { if (d === x) ref = { casa, vaga, pilha }; })));
      }
      if (!ref) return false;
      if (pd.t === 'maoAcender') { if (--pd.n <= 0) fecha(); } else { pd.ids = pd.ids.filter((i) => i !== x); if (!pd.ids.length) fecha(); }
      acenderJa(a, ref, false);
      return true;
    }
    case 'parqueAcender': {
      const id = int(x) ? G.parque[x] : undefined;
      if (!id || pd.feitos.includes(id)) return false;
      pd.feitos.push(id);
      if (--pd.n <= 0) fecha();
      acenderJa(a, { parque: x as number }, false);
      return true;
    }
    case 'pedra': {
      // `x`: escamas que ficam; `y`: 1 ficha por escama, na mesma ordem.
      const ficam = x as string[], pag = y as Ficha[];
      if (!Array.isArray(ficam) || !Array.isArray(pag) || ficam.length !== pag.length || new Set(ficam).size !== ficam.length) return false;
      if (!ficam.every((id) => pd.cartas.includes(id)) || !pag.every(eFicha) || !possui(j, pag)) return false;
      fecha();
      tirar(j, pag);
      j.melhorias.push(...ficam);
      G.melBaralho.push(...pd.cartas.filter((id) => !ficam.includes(id)));
      return true;
    }
    case 'encNpc': {
      const id = x as string, casa = y as number;
      if (!opcoesNpc(G).some(([e, c]) => e === id && c === casa)) return false;
      fecha();
      G.fileira.splice(G.fileira.indexOf(id), 1);
      G.vila[casa]!.encantos.push(id);
      anotar(G, `${encanto(id).nome} encantou ${loja(G.vila[casa]!.id).nome}.`);
      return true;
    }
    case 'devolver': {
      const ids = x as string[];
      if (!Array.isArray(ids) || ids.length !== pd.n || new Set(ids).size !== ids.length || !ids.every((i) => j.mao.includes(i))) return false;
      fecha();
      j.mao = j.mao.filter((i) => !ids.includes(i));
      G.baralho.push(...ids);
      return true;
    }
    case 'peter': {
      if (!pd.casas.includes(x as number) || !j.comp) return false;
      // A visita (e os presentes) acontece no turno extra; a ficha fica livre para lá.
      fecha();
      j.comp.usado = true;
      G.turno.extra = true;
      G.turno.so = x as number;
      return true;
    }
  }
}
export const FcGame: Game<FcState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, data?: Opcoes) => {
    const d = data ?? {}, ids = ctx.playOrder, n = ids.length, sozinho = n === 1;
    const opc: Required<Opcoes> = {
      baralho: d.baralho === 'dourado' ? 'dourado' : 'roxo',
      companheiros: !sozinho && (d.companheiros === 'base' || d.companheiros === 'dd') ? d.companheiros : 'nao',
      parques: d.parques === true, duplas: !sozinho && d.duplas === true, ancioes: d.ancioes === true, hidras: d.hidras === true,
      extra: !sozinho && d.extra === true, conquistas: [],
    };
    // Solo da expansão: no máximo 1 módulo (pág. 18 de Dragons & Dragons).
    if (sozinho) {
      if (opc.parques) opc.ancioes = opc.hidras = false;
      else if (opc.ancioes) opc.hidras = false;
    }
    const sh = <T,>(a: T[]) => random.Shuffle(a);
    const conjuntos = (n === 2 ? 4 : n >= 4 ? 6 : 5) + (opc.extra ? 1 : 0);
    const artesaos = BENS.flatMap((t) => Array.from({ length: conjuntos }, (_, k) => `${t}-${k + 1}`));
    // 6 híbridos por partida: há 4 com texto conhecido, então alguns vêm repetidos.
    let hidras = opc.hidras ? sh(Object.keys(HIDRAS).flatMap((h) => [`${h}-a`, `${h}-b`])).slice(0, 6) : [];

    let comps: Comp[] = [];
    if (opc.companheiros !== 'nao') {
      const todos = (Object.keys(COMPANHEIROS) as Comp[]).filter((c) => (c === 'chris' || c === 'luke' || c === 'nicole' ? opc.companheiros === 'dd' && (c !== 'chris' || opc.hidras) : true));
      comps = sh(todos).slice(0, n);
    }
    const primeiro = ids[random.Die(n) - 1];
    const naOrdem = [...ids.slice(ids.indexOf(primeiro)), ...ids.slice(0, ids.indexOf(primeiro))];
    const cores = sh([...BENS]);

    const chrisDe = ids.find((_, i) => comps[i] === 'chris');
    const cartasChris = chrisDe ? hidras.slice(0, 3) : [];
    hidras = hidras.slice(cartasChris.length);
    let baralho = sh([...artesaos, ...hidras]);
    let chiques = sh(sozinho ? [...CHIQUES_SOLO] : CHIQUES.map((c) => c.id));
    if (opc.ancioes) chiques = sh([...chiques, PARTITURA.id]);

    const jog: Record<string, Jogador> = {};
    ids.forEach((p, i) => {
      const comp = comps[i] ? { id: comps[i], usado: false } : null;
      const mao = p === chrisDe ? cartasChris : baralho.splice(0, 3);
      jog[p] = {
        bens: { pao: 0, carne: 0, ferro: 0, cristal: 0, erva: 0, pocao: 0 }, moedas: comp?.id === 'rich' ? 1 : 0, fama: 0,
        mao, visitantes: [], pontuados: [], escolha: chiques.splice(0, comp?.id === 'sandara' ? 5 : 2),
        bemInicial: naOrdem.indexOf(p) >= 3, reservado: null, reservaInicial: comp?.id === 'brad',
        comp, melhorias: [], cor: cores[i], ficha: null,
      };
    });

    const nCasas = (n <= 2 ? 12 : 14) + (opc.duplas ? 1 : 0);
    const vila: (Casa | null)[] = Array(nCasas).fill(null);
    [0, 2, 4, 6, 8, 10].forEach((c, i) => {
      const l = LOJAS[i];
      vila[c] = novaCasa(l.id);
      vila[c]!.vagas[0].push(`${l.icone}-0`);
    });
    if (opc.duplas) vila[nCasas - 1] = novaCasa('dupla');

    let lojas: string[];
    if (sozinho) lojas = sh([...LOJAS_SOLO]);
    else {
      const dePilha = LOJAS.filter((l) => !l.inicial && !l.dupla);
      // Não há loja de Poção nem de Ferro com habilidade conhecida: as pilhas vazias são repostas pelas outras.
      const bens = BENS.map((b) => sh(dePilha.filter((l) => l.icone === b).map((l) => l.id))[0]).filter(Boolean);
      const resto = sh(dePilha.filter((l) => !eBem(l.icone)).map((l) => l.id)).slice(0, 10 - bens.length);
      lojas = sh([...bens, ...resto]);
    }

    const encBaralho = sh(encantos(opc.baralho).map((e) => e.id));
    const G: FcState = {
      opc, vila, parque: baralho.splice(0, 5), baralho, lojas, chiques, encBaralho, fileira: encBaralho.splice(0, 5),
      melBaralho: [], melhorias: [], jog, npc: {}, turno: novoTurno(), pend: [], primeiro, gatilho: null, restam: null, turnos: 0, log: [], fim: null,
    };
    if (opc.ancioes) {
      G.melBaralho = sh(sozinho ? [...MELHORIAS_SOLO] : MELHORIAS.map((m) => m.id));
      G.melhorias = G.melBaralho.splice(0, 2);
    }
    if (sozinho) aplicarConquistas(G, validas(d.conquistas), sh);
    return G;
  },

  turn: {
    order: { first: ({ G, ctx }) => ctx.playOrder.indexOf(G.primeiro), next: ({ ctx }) => (ctx.playOrderPos + 1) % ctx.numPlayers },
  },

  moves: {
    /** Escolhas do primeiro turno: visitante, bem (4º e 5º) e encantamento do Bento. */
    preparar: jogada(({ G, p, random }, visitante: unknown, bem: unknown, reserva: unknown, cor: unknown, conquistas: unknown) => {
      const j = G.jog[p];
      if (!emPreparo(j) || (j.escolha.length && !j.escolha.includes(visitante as string)) || (j.bemInicial && !eBem(bem)) || (j.reservaInicial && !G.fileira.includes(reserva as string))) return false;
      // No solo o jogador escolhe a própria cor (pág. 18); sem escolha fica a sorteada.
      if (solo(G) && eBem(cor)) j.cor = cor;
      // Solo: o que já foi desbloqueado em partidas anteriores entra nos baralhos agora.
      if (solo(G)) aplicarConquistas(G, validas(conquistas), (a) => random.Shuffle(a));
      if (j.escolha.length) {
        j.visitantes.push(visitante as string);
        G.chiques.push(...j.escolha.filter((c) => c !== visitante));
        j.escolha = [];
      }
      if (j.bemInicial) { j.bens[bem as Bem]++; j.bemInicial = false; }
      if (j.reservaInicial) {
        G.fileira.splice(G.fileira.indexOf(reserva as string), 1);
        j.reservado = reserva as string;
        j.reservaInicial = false;
        revelarEncanto(G, p);
      }
    }),

    visitar: jogada(({ G, p }, casa: unknown, presentes: unknown) => {
      const j = G.jog[p];
      if (emPreparo(j) || G.turno.passo !== 'visitar' || !int(casa) || !podeVisitar(G, p, casa)) return false;
      const quem = pedagio(G, p, casa);
      const lista = (presentes ?? []) as Ficha[];
      if (!Array.isArray(lista) || lista.length !== quem.length || !lista.every(eFicha) || !possui(j, lista)) return false;
      delete G.turno.so;
      tirar(j, lista);
      quem.forEach((q, i) => { if (G.jog[q]) somar(G.jog[q], lista[i], 1); });
      j.ficha = casa;
      G.turno.casa = casa;
      G.turno.passo = 'escolher';
      anotar(G, `${nomeP(p)} visitou ${loja(G.vila[casa]!.id).nome}.`);
    }),

    colher: jogada(({ G, p }) => {
      if (G.turno.passo !== 'escolher') return false;
      G.turno.passo = 'colher';
      colherBens(G, p, G.turno.casa!, true);
    }),

    encantar: jogada(({ G, p }, id: unknown, pag: unknown, vezes: unknown) => {
      const j = G.jog[p], t = G.turno;
      if (t.passo !== 'escolher') return false;
      const c = G.vila[t.casa!]!, icone = loja(c.id).icone;
      if (!G.fileira.includes(id as string) && j.reservado !== id) return false;
      const e = encanto(id as string);
      if (c.encantos.length >= 3 || (icone !== 'curinga' && icone !== e.tipo)) return false;
      const k = e.tabela ? (vezes as number) : 1;
      if (!int(k) || k < 1 || k > (e.tabela?.length ?? 1)) return false;
      if (!quita(Array(k).fill(e.custo).flat(), pag, e.semMoeda, t.ferro) || !possui(j, pag)) return false;
      tirar(j, pag);
      if (j.reservado === e.id) j.reservado = null; else G.fileira.splice(G.fileira.indexOf(e.id), 1);
      c.encantos.push(e.id);
      t.passo = 'encantar';
      anotar(G, `${nomeP(p)} lançou ${e.nome}.`);
      j.fama += e.tabela?.[k - 1] ?? 0;
      premiar(G, p, e.premio);
    }),

    colocar: jogada((a, carta, casa, vaga) => colocar(a, carta, casa, vaga), true),

    acender: jogada((a, ref: unknown, fama: unknown) => {
      const { G, p } = a;
      if (!podeAcender(G, p, ref as Ref) || (fama === true && !G.turno.pocus)) return false;
      G.turno.acendeu = true;
      acenderJa(a, { ...(ref as Ref) }, fama === true);
    }),

    habilidade: jogada(({ G, p }, arg: unknown) => {
      const j = G.jog[p], t = G.turno;
      if (t.passo !== 'colher') return false;
      const c = G.vila[t.casa!]!, l = loja(c.id);
      if (!l.hab || t.usouHab > (t.habExtra ? 1 : 0)) return false;
      const gastar = (custo: Bem[]) => { const pag = pagamento(j, custo); if (pag) tirar(j, pag); return !!pag; };
      switch (l.hab) {
        case 'bolos':
          if (!gastar(['pao', 'pao'])) return false;
          if (G.parque.length) G.pend.push({ t: 'dragao', n: 2, soParque: true });
          break;
        case 'brasa':
          if (!podeColocar(G, p, true)) return false;
          G.pend.push({ t: 'colocar', livre: true, brasa: true });
          break;
        case 'atelie': // La Petite Dragonne (pág. 15): o dragão vai para esta loja.
          if (!j.mao.some((id) => vagasPara(G, id, false, t.casa!).length)) return false;
          G.pend.push({ t: 'colocar', atelie: true, casa: t.casa! });
          break;
        case 'balanca': {
          // Moeda vale como um bem que falta (págs. 8 e 16); o custo de 2 Cristais sai primeiro.
          if (!Array.isArray(arg) || !arg.length || arg.length > 6 || !arg.every(eFicha)) return false;
          const bens = arg.filter(eBem), custo = pagamento(j, ['cristal', 'cristal']);
          if (new Set(bens).size !== bens.length || !custo || !possui(j, [...custo, ...arg])) return false;
          tirar(j, [...custo, ...arg]);
          j.fama += arg.length;
          break;
        }
        case 'bazar': {
          const a = arg as { id?: string; arg?: unknown } | undefined;
          if (!pontuarChique(G, p, a?.id, a?.arg, true)) return false;
          break;
        }
        case 'presentes': {
          const a = arg as { ficha: Ficha; para: string; premio: 'fama' | 'moeda' }[];
          if (!Array.isArray(a) || a.length !== 3 || !a.every((x) => x && eFicha(x.ficha) && (x.premio === 'fama' || x.premio === 'moeda') && (solo(G) ? x.para === 'banco' : x.para !== p && !!G.jog[x.para]))) return false;
          if (new Set(a.map((x) => x.ficha).filter((f) => f !== 'moeda')).size > 1 || !possui(j, a.map((x) => x.ficha))) return false;
          for (const x of a) {
            somar(j, x.ficha, -1);
            if (G.jog[x.para]) somar(G.jog[x.para], x.ficha, 1);
            if (x.premio === 'fama') j.fama += 2; else j.moedas++;
          }
          break;
        }
        case 'salvia':
          if (!G.fileira.length && !j.reservado) return false;
          G.pend.push({ t: 'encbens' });
          break;
        case 'cera':
          if (j.moedas < 1 || t.todos) return false;
          j.moedas--;
          t.todos = true;
          break;
        case 'correio': {
          if (!G.chiques.length) return false;
          G.pend.push({ t: 'dar', que: 'chique', cartas: G.chiques.splice(0, 2) });
          break;
        }
        case 'banco':
          if (arg === 'sacar' && j.fama >= 3) { j.fama -= 3; j.moedas += 3; }
          else if (arg === 'depositar' && j.moedas >= 2) { j.moedas -= 2; j.fama += 5; }
          else return false;
          break;
        case 'costura': {
          if (!t.costura) return false;
          // Híbrido: vale o ofício dele que mais aparece na vila.
          j.fama += Math.max(...dragao(t.costura).tipos.map((x) => tipoNaVila(G, x)));
          break;
        }
        case 'poco':
          if (j.moedas < 1) return false;
          G.pend.push({ t: 'poco', n: 3 });
          break;
        case 'beco': {
          if (arg === 'recolher') {
            const cheios = c.beco!.filter(Boolean).length;
            if (!cheios) return false;
            j.moedas += 2 * cheios;
            c.beco = c.beco!.map(() => false);
          } else {
            const i = arg as number;
            if (!int(i) || c.beco![i] !== false || j.moedas < 2) return false;
            j.moedas -= 2;
            c.beco![i] = true;
            t.extra = true;
            for (const premio of BECO[i]) premiar(G, p, premio);
          }
          break;
        }
      }
      t.usouHab++;
      anotar(G, `${nomeP(p)} usou ${l.nome}.`);
    }),

    resolver: jogada((a, ...args) => resolver(a, ...args), true),

    /** Só o que é opcional pode ser pulado. */
    pular: jogada(({ G }) => {
      const pd = topo(G);
      if (!pd || !['acender', 'denovo', 'poco', 'hidras', 'maoAcender', 'peter', 'parqueAcender'].includes(pd.t)) return false;
      G.pend.pop();
    }, true),

    pontuar: jogada(({ G, p }, id: unknown, arg: unknown) => {
      if (emPreparo(G.jog[p]) || !pontuarChique(G, p, id, arg, false)) return false;
    }),

    melhorar: jogada(({ G, p }, i: unknown, pag: unknown, para: unknown) => {
      const j = G.jog[p], t = G.turno;
      if (t.passo !== 'encantar' || t.melhorou || !int(i) || !G.melhorias[i]) return false;
      const m = melhoria(G.melhorias[i]);
      if (m.efeito === 'presente') {
        // `pag`: de 1 a 3 fichas do bem da escama (ou moedas); `para`: quem recebe cada uma.
        if (!Array.isArray(pag) || !pag.length || pag.length > FAMA_PRESENTE.length || !pag.every((f) => f === m.custo[0] || f === 'moeda') || !possui(j, pag)) return false;
        if (!Array.isArray(para) || para.length !== pag.length || !para.every((q) => (solo(G) ? q === 'banco' : q !== p && !!G.jog[q]))) return false;
        tirar(j, pag);
        pag.forEach((f, k) => { if (G.jog[para[k]]) somar(G.jog[para[k]], f, 1); });
        j.fama += FAMA_PRESENTE[pag.length - 1];
        G.melhorias.splice(i, 1);
        j.melhorias.push(m.id);
        t.melhorou = true;
        anotar(G, `${nomeP(p)} pegou a ${m.nome}.`);
        return;
      }
      if (!quita(m.custo, pag) || !possui(j, pag)) return false;
      if (m.efeito === 'mare' && !j.visitantes.length) return false;
      if (m.efeito === 'fundo' && !G.baralho.length && !G.parque.length) return false;
      if (m.efeito === 'derretida' && !G.fileira.length && !j.reservado) return false;
      if (m.efeito === 'astral' && !G.parque.length) return false;
      if (m.efeito === 'pedra' && !G.melBaralho.length) return false;
      tirar(j, pag);
      G.melhorias.splice(i, 1);
      j.melhorias.push(m.id);
      t.melhorou = true;
      anotar(G, `${nomeP(p)} pegou a ${m.nome}.`);
      const efeitos: Record<Exclude<typeof m.efeito, 'presente'>, () => Pend> = {
        fundo: () => ({ t: 'dragao', n: 1, acender: true }), mare: () => ({ t: 'descer' }), derretida: () => ({ t: 'encbens' }),
        astral: () => ({ t: 'parqueAcender', n: 3, feitos: [] }), pedra: () => ({ t: 'pedra', cartas: G.melBaralho.splice(0, 2) }),
      };
      G.pend.push(efeitos[m.efeito]());
    }),

    companheiro: jogada((a, arg: unknown) => {
      const { G, p } = a, j = G.jog[p], t = G.turno, comp = j.comp;
      if (!comp || comp.usado || emPreparo(j)) return false;
      const pd = topo(G);
      if (pd && !(comp.id === 'manny' && pd.t === 'colocar' && pd.carne)) return false;
      switch (comp.id) {
        case 'brad': if (t.passo !== 'escolher') return false; t.ferro = true; break;
        case 'daniel': if (t.passo !== 'encantar' || t.acesos.length || t.melhorou) return false; t.parqueFogo = true; break;
        case 'erick': if (t.passo !== 'colher' || t.usouHab !== 1) return false; t.habExtra = true; break;
        case 'manny': if (pd?.t !== 'colocar') return false; pd.manny = true; break;
        case 'peter': return false;
        case 'rich': {
          const n = Math.min(18, 2 * j.moedas);
          if (!n || !Array.isArray(arg) || arg.length !== n || !arg.every(eBem)) return false;
          for (const b of arg) j.bens[b]++;
          break;
        }
        case 'sandara': {
          const x = arg as { id?: string; arg?: unknown } | undefined;
          if (!Object.values(G.jog).some((o) => o.pontuados.includes(x?.id as string))) return false;
          const c = chique(x!.id!);
          if (c.quando !== 'sol') return false;
          const fama = cumprir(G, p, c, x!.arg);
          if (fama === null) return false;
          j.fama += fama;
          break;
        }
        case 'chris': {
          const ids = naVila(G).flatMap(dragoesDe).filter((d) => dragao(d).hidra);
          if (!ids.length) return false;
          G.pend.push({ t: 'hidras', ids });
          break;
        }
        case 'luke':
          if (!G.parque.length) return false;
          G.pend.push({ t: 'maoAcender', n: 2 }, { t: 'dragao', n: Math.min(2, G.parque.length), soParque: true });
          break;
        case 'nicole': {
          const casas = int(arg) && casaAberta(G, arg) ? vizinhas(G, arg as number).filter((i) => casaAberta(G, i)) : [];
          if (!casas.length) return false;
          for (const i of casas) colherBens(G, p, i);
          break;
        }
      }
      comp.usado = true;
      anotar(G, `${nomeP(p)} chamou ${COMPANHEIROS[comp.id].nome}.`);
    }, true),

    encerrar: jogada((a) => {
      const { G, p } = a, t = G.turno;
      if (emPreparo(G.jog[p]) || (t.passo !== 'colher' && t.passo !== 'encantar' && !(t.passo === 'visitar' && semVisita(G, p)))) return false;
      t.fim = 0;
      fechar(a);
    }),
  },

  endIf: ({ G }) => G.fim ?? undefined,

  playerView: ({ G, ctx, playerID }) => {
    if (!G.jog) return G;
    const jog = Object.fromEntries(Object.entries(G.jog).map(([p, j]) => [p, p === playerID || G.fim
      ? { ...j, nMao: j.mao.length, nVis: j.visitantes.length }
      : { ...j, mao: [], visitantes: [], escolha: [], nMao: j.mao.length, nVis: j.visitantes.length }]));
    const pend = G.pend.map((x) => (x.t === 'dar' && playerID !== ctx.currentPlayer ? { ...x, cartas: [] } : x));
    // Referências a cartas da mão não saem para os outros.
    const meu = playerID === ctx.currentPlayer;
    const semMao = (x: Pend): Pend => (x.t === 'acender' && 'mao' in x.ref ? { ...x, ref: { mao: '' } } : x);
    return {
      ...G, jog, pend: meu ? pend : pend.map(semMao),
      turno: meu ? G.turno : { ...G.turno, acesos: [], ultimo: null, costura: undefined },
      baralho: [], encBaralho: [], chiques: [], lojas: [], melBaralho: [],
      vila: G.vila.map((c) => (c?.oculta ? { id: '?', vagas: [], encantos: [], oculta: true } : c)),
      n: { baralho: G.baralho.length, enc: G.encBaralho.length, chiques: G.chiques.length, lojas: G.lojas.length },
    };
  },
};
