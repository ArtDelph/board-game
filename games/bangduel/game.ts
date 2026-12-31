// Bang! The Duel (dV Giochi). Regras: docs/manuais-bang-duel e docs/bang-duel.md.
// `jogadas(G, p)` é a única fonte de verdade: a tela desenha a lista e o servidor só aceita o que está nela.
import type { Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { baralho, PERSONAGENS, SIMBOLOS, TIPOS, type Carta, type Lado, type Simbolo } from './cartas';

export interface Pers { id: string; vida: number; equip: Carta[] }
export interface Jog { lado: Lado; pers: (Pers | null)[]; ac: number; reserva: string[]; mao: Carta[]; deck: Carta[] }
/** Um personagem em jogo; `id` impede que o efeito caia em quem entrou depois. */
export interface Ref { p: string; s: number; id: string }

export type Tarefa =
  | { k: 'jogar' | 'descartar' | 'dinamite' | 'estouro' | 'comprar' | 'elim' }
  | { k: 'serpente'; carta: string }
  | { k: 'tiro'; alvo: Ref; de: string; bang?: boolean; carta?: string; tex?: boolean; falta?: boolean; barril?: boolean; sid?: boolean; devolve?: boolean }
  | { k: 'indios'; alvo: Ref; de: string }
  | { k: 'duelo'; quem: Ref; outro: Ref }
  | { k: 'loja'; cartas: Carta[]; p: string }
  | { k: 'carroca' | 'sundance'; cartas: Carta[]; p: string; faltam: number }
  | { k: 'pm' | 'carabina' | 'shotgun'; p: string }
  | { k: 'perda'; alvo: Ref; n: number; por: string | null }
  | { k: 'bull'; p: string; de: string; equips: Carta[]; faltam: number }
  | { k: 'repor'; p: string; s: number }
  | ({ k: 'reacao' } & Reacao);

/** Reação (Alan, Tom Thorn, Revide...): resolve depois que o efeito atual termina. */
export interface Reacao { p: string; pos: 'ac' | 'rc'; de: string }

export interface State {
  jog: Record<string, Jog>;
  descarte: Carta[];
  /** Baralho comum: nasce quando o primeiro baralho acaba. */
  comum: Carta[] | null;
  pilha: Tarefa[];
  reacoes: Reacao[];
  vez: string;
  turno: { bangs: number; usados: string[] };
  /** Antes da partida: quem já escolheu o ativo (posição na lista). */
  escolha: Record<string, number>;
  revelado: Carta[];
  log: string[];
  vencedor: string | null;
}

export interface Sorte { Shuffle<T>(a: T[]): T[]; Die(n: number): number }
export interface C { G: State; random: Sorte }
export interface Acao { k: string; r: string; /** carta da mão ou da mesa a que a ação pertence */ c?: string; f: (c: C) => void }

export const ORDEM = ['0', '1'];
export const outro = (p: string) => (p === '0' ? '1' : '0');
const LADO: Record<Lado, string> = { l: 'Lei', o: 'Foras da Lei' };
export const nomeLado = (G: State, p: string) => LADO[G.jog[p].lado];
export const nomeP = (id: string) => PERSONAGENS[id]?.nome ?? '?';
export const nomeC = (c: Carta) => TIPOS[c.t]?.nome ?? '?';

// ---------- consultas ----------
export const vivos = (j: Jog) => [0, 1].filter((s) => j.pers[s]);
export const rcDe = (j: Jog) => (j.pers[1 - j.ac] ? 1 - j.ac : j.ac);
export const ref = (G: State, p: string, s: number): Ref => ({ p, s, id: G.jog[p].pers[s]!.id });
const pers = (G: State, r: Ref) => { const x = G.jog[r.p].pers[r.s]; return x && x.id === r.id ? x : null; };
const inteiro = (G: State, r: Ref) => (pers(G, r)?.vida ?? 0) > 0;
/** Habilidade ativa: a do personagem ativo (ou do que está sendo alvo, `s`); as "sempre" valem em qualquer posição. */
export function hab(G: State, p: string, id: string, s = G.jog[p].ac) {
  const j = G.jog[p];
  // Quem já caiu não usa a habilidade.
  return (PERSONAGENS[id].sempre ? j.pers : [j.pers[s]]).some((x) => x?.id === id && x.vida > 0);
}
export const equip = (G: State, p: string, t: string, s = G.jog[p].ac) =>
  (TIPOS[t].sempre ? G.jog[p].pers.flatMap((x) => x?.equip ?? []) : G.jog[p].pers[s]?.equip ?? []).find((c) => c.t === t);
/** Já há alguém com um personagem só: libera recarregar. */
export const podeRecarregar = (G: State) => ORDEM.some((p) => vivos(G.jog[p]).length + G.jog[p].reserva.length <= 1);
/** Carta que vale como acerto para descartar em Duelo e Índios. */
const valeAcerto = (G: State, p: string, s: number, c: Carta) =>
  !!TIPOS[c.t].acerto || (c.t === 'mancato' && hab(G, p, 'annie_oakey', s)) || hab(G, p, 'toco_ramirez', s);
const evita = (G: State, p: string, s: number, c: Carta) =>
  c.t === 'mancato' || c.t === 'risposta_al_fuoco' || (!!TIPOS[c.t].acerto && hab(G, p, 'annie_oakey', s));

/** De quem o jogo está esperando uma decisão. */
export function quemAge(G: State): string[] {
  if (G.vencedor) return [];
  if (!G.pilha.length) return ORDEM.filter((p) => G.escolha[p] === undefined);
  const t = G.pilha[G.pilha.length - 1];
  switch (t.k) {
    case 'tiro': case 'indios': case 'perda': return [t.alvo.p];
    case 'duelo': return [t.quem.p];
    case 'loja': case 'carroca': case 'sundance': case 'pm': case 'carabina': case 'shotgun': case 'bull': return [t.p];
    default: return [G.vez];
  }
}

// ---------- efeitos ----------
const log = (G: State, t: string) => { G.log.push(t); if (G.log.length > 40) G.log.shift(); };
const topo = (c: C, p: string) => {
  const d = c.G.jog[p].deck;
  if (d.length) return d;
  if (!c.G.comum?.length) c.G.comum = c.random.Shuffle(c.G.descarte.splice(0));
  return c.G.comum;
};
const puxar = (c: C, p: string) => topo(c, p).pop();
function comprar(c: C, p: string, n: number, deck = p) {
  const tiradas: Carta[] = [];
  for (let i = 0; i < n; i++) { const x = puxar(c, deck); if (x) tiradas.push(x); }
  c.G.jog[p].mao.push(...tiradas);
  return tiradas;
}
const tirarDaMao = (G: State, p: string, id: string) => {
  const m = G.jog[p].mao, i = m.findIndex((x) => x.id === id);
  return m.splice(i, 1)[0];
};
const descartarDaMao = (G: State, p: string, id: string) => { const x = tirarDaMao(G, p, id); G.descarte.push(x); return x; };
function tirarDaMesa(G: State, r: Ref, id: string) {
  const e = pers(G, r)!.equip, i = e.findIndex((x) => x.id === id);
  return e.splice(i, 1)[0];
}
const curar = (G: State, r: Ref, n: number) => { const x = pers(G, r); if (x && x.vida > 0) x.vida = Math.min(PERSONAGENS[x.id].vida, x.vida + n); };
const reagir = (G: State, p: string, pos: 'ac' | 'rc', de: string) => { G.reacoes.push({ p, pos, de }); };
/** Sorteio. Com Bart em jogo, 2 cartas e o dono dele fica com o resultado que o favorece (`bom` = de quem o acerto do símbolo ajuda). */
function sortear(c: C, p: string, alvo: Simbolo, bom: string, deck = p): boolean {
  const bart = ORDEM.find((q) => hab(c.G, q, 'bart_masterson'));
  const cartas: Carta[] = [];
  for (let i = 0; i < (bart ? 2 : 1); i++) { const x = puxar(c, deck); if (x) cartas.push(x); }
  c.G.descarte.push(...cartas);
  c.G.revelado = cartas;
  const sim = bart && bart !== bom ? cartas.every((x) => x.s === alvo) : cartas.some((x) => x.s === alvo);
  log(c.G, `Sorteio de ${SIMBOLOS[alvo]}: ${cartas.map((x) => SIMBOLOS[x.s]).join(' e ')} — ${sim ? 'saiu' : 'não saiu'}.`);
  return sim;
}

/** O marcador de ativo do jogador `p` mudou de lugar. */
function trocar(c: C, p: string) {
  const G = c.G, j = G.jog[p];
  if (vivos(j).length < 2) return;
  j.ac = 1 - j.ac;
  log(G, `${nomeP(j.pers[j.ac]!.id)} vai para a frente (${nomeLado(G, p)}).`);
  const q = outro(p);
  if (hab(G, q, 'jango')) comprar(c, q, 1);
  if (equip(G, q, 'orologio')) comprar(c, q, 1);
  if (hab(G, p, 'tom_thorn')) reagir(G, q, 'rc', p);
}

function perder(c: C, r: Ref, n: number, por: string | null, direto = false) {
  const G = c.G, x = pers(G, r);
  if (!x || x.vida <= 0 || n <= 0) return;
  const tirou = Math.min(n, x.vida);
  x.vida -= tirou;
  log(G, `${nomeP(x.id)} perde ${tirou} de vida.`);
  if (x.vida <= 0) return;
  const q = outro(r.p);
  for (let i = 0; i < tirou; i++) {
    if (x.id === 'alan_pinkertoon') reagir(G, q, 'ac', r.p);
    if (por !== q || direto) continue;
    if (x.id === 'dalon_ranger') comprar(c, r.p, 1);
    if (x.id === 'slim_poet' && G.jog[q].mao.length) descartarDaMao(G, q, G.jog[q].mao[c.random.Die(G.jog[q].mao.length) - 1].id);
  }
}
const empilharPerda = (G: State, alvo: Ref, n: number, por: string | null) => { G.pilha.push({ k: 'perda', alvo, n, por }); };
/** Buffalo Bell no outro lugar pode absorver quanto da perda? */
function bell(G: State, t: { alvo: Ref; n: number }) {
  const s = 1 - t.alvo.s, x = G.jog[t.alvo.p].pers[s];
  return x?.id === 'buffalo_bell' && x.vida > 1 && inteiro(G, t.alvo) ? { s, max: Math.min(t.n, x.vida - 1) } : null;
}

/** Ativo do turno, ativo adversário, retaguarda do turno, retaguarda adversária. */
function ordemAlvos(G: State, p: string): Ref[] {
  const q = outro(p), a = G.jog[p], b = G.jog[q];
  const l: [string, number][] = [[p, a.ac], [q, b.ac], [p, 1 - a.ac], [q, 1 - b.ac]];
  return l.filter(([x, s]) => G.jog[x].pers[s]).map(([x, s]) => ref(G, x, s));
}

function eliminar(c: C) {
  const G = c.G;
  const mortos = ordemAlvos(G, G.vez).filter((r) => pers(G, r)!.vida <= 0);
  // Reações ficam embaixo: só resolvem depois de os substitutos entrarem.
  const reacoes = G.reacoes.splice(0);
  for (let i = reacoes.length - 1; i >= 0; i--) {
    G.pilha.push({ k: 'elim' }, { k: 'reacao', ...reacoes[i] });
  }
  if (!mortos.length) return;
  const depois: Tarefa[] = [];
  for (const r of mortos) {
    const j = G.jog[r.p], equips = pers(G, r)!.equip;
    log(G, `${nomeP(r.id)} caiu!`);
    j.pers[r.s] = null;
    if (!j.reserva.length && j.pers[1 - r.s]) j.ac = 1 - r.s;
    let bull: string | null = null;
    for (const p of ORDEM) {
      if (hab(G, p, 'bill_tightman')) comprar(c, p, 2);
      if (hab(G, p, 'bull_anderson')) bull = p;
    }
    if (bull) depois.push({ k: 'bull', p: bull, de: r.p, equips, faltam: 2 });
    else G.descarte.push(...equips);
    depois.push({ k: 'repor', p: r.p, s: r.s });
  }
  for (let i = depois.length - 1; i >= 0; i--) G.pilha.push(depois[i]);
}

function iniciarTurno(G: State, p: string) {
  G.vez = p;
  G.turno = { bangs: 0, usados: [] };
  log(G, `Turno: ${nomeLado(G, p)}.`);
  const cobras = G.jog[p].pers.flatMap((x) => x?.equip.filter((e) => e.t === 'serpente_a_sonagli') ?? []);
  G.pilha = [{ k: 'jogar' }, { k: 'comprar' }, { k: 'elim' }, { k: 'estouro' }];
  for (const e of cobras) G.pilha.push({ k: 'elim' }, { k: 'serpente', carta: e.id });
  G.pilha.push({ k: 'elim' }, { k: 'dinamite' });
}

/** Onde está o equipamento `id` entre os personagens de `p`. */
const onde = (G: State, p: string, id: string) => [0, 1].find((s) => G.jog[p].pers[s]?.equip.some((e) => e.id === id));

/** Resolve tudo que não depende de escolha; para quando alguém precisa decidir. */
export function avancar(c: C) {
  const G = c.G;
  for (let guarda = 0; guarda < 500 && !G.vencedor; guarda++) {
    const t = G.pilha[G.pilha.length - 1] as Tarefa | undefined;
    if (!t) return;
    if (G.reacoes.length && (t.k === 'jogar' || t.k === 'descartar')) { G.pilha.push({ k: 'elim' }); continue; }
    const tira = () => G.pilha.pop();
    switch (t.k) {
      case 'reacao': {
        tira();
        const j = G.jog[t.p], s = t.pos === 'ac' ? j.ac : rcDe(j);
        if (j.pers[s]) G.pilha.push({ k: 'tiro', alvo: ref(G, t.p, s), de: t.de });
        break;
      }
      case 'elim': tira(); eliminar(c); break;
      case 'repor': {
        tira();
        const j = G.jog[t.p];
        comprar(c, t.p, 2);
        const id = j.reserva.pop();
        if (id) { j.pers[t.s] = { id, vida: PERSONAGENS[id].vida, equip: [] }; log(G, `Entra ${nomeP(id)}.`); }
        // Sem substituto: o marcador não pode ficar num lugar vazio.
        else if (vivos(j).length) { if (!j.pers[j.ac]) j.ac = 1 - j.ac; }
        else { G.vencedor = outro(t.p); log(G, `${nomeLado(G, G.vencedor)} venceu!`); }
        break;
      }
      case 'dinamite': {
        tira();
        const d = equip(G, G.vez, 'dinamite');
        if (!d) break;
        const r = ref(G, G.vez, onde(G, G.vez, d.id)!);
        if (sortear(c, G.vez, 'd', outro(G.vez))) { G.descarte.push(tirarDaMesa(G, r, d.id)); empilharPerda(G, r, 3, null); }
        else {
          const q = outro(G.vez), x = G.jog[q].pers[rcDe(G.jog[q])];
          if (x) x.equip.push(tirarDaMesa(G, r, d.id));
        }
        break;
      }
      case 'serpente': {
        tira();
        const s = onde(G, G.vez, t.carta);
        if (s !== undefined && sortear(c, G.vez, 's', outro(G.vez))) empilharPerda(G, ref(G, G.vez, s), 1, null);
        break;
      }
      case 'estouro': {
        tira();
        const b = equip(G, G.vez, 'mandria_di_bisonti');
        // Quem tem a carta troca de lugar com o outro.
        if (b) { G.pilha.push({ k: 'elim' }); trocar(c, G.vez); }
        break;
      }
      case 'comprar': {
        tira();
        const p = G.vez, n = (hab(G, p, 'dalton_bros') ? 3 : 2) + (equip(G, p, 'banca') ? 1 : 0);
        const tiradas = comprar(c, p, n);
        if (hab(G, p, 'pat_garret') && tiradas[1]?.s === 'h') { comprar(c, p, 1, outro(p)); log(G, 'Pat Garret mostra uma ferradura e compra mais uma.'); }
        break;
      }
      case 'perda': {
        if (bell(G, t)) return;
        tira();
        perder(c, t.alvo, t.n, t.por);
        break;
      }
      case 'tiro': case 'indios': if (!inteiro(G, t.alvo)) { tira(); break; } return;
      case 'duelo': if (!inteiro(G, t.quem) || !inteiro(G, t.outro)) { tira(); break; } return;
      case 'loja': if (!t.cartas.length) { tira(); break; } return;
      case 'pm': if (!G.jog[t.p].mao.length) { tira(); break; } return;
      case 'bull': {
        if (t.faltam > 0 && (t.equips.length || (t.de !== t.p && G.jog[t.de].mao.length))) return;
        tira(); G.descarte.push(...t.equips); break;
      }
      case 'descartar': {
        const j = G.jog[G.vez], v = j.pers[j.ac]?.vida ?? 0;
        if (j.mao.length > Math.max(v, 2)) return;
        iniciarTurno(G, outro(G.vez));
        break;
      }
      default: return;
    }
  }
}

// ---------- jogadas ----------
const desc = (G: State, r: Ref) => `${nomeP(r.id)}${r.p === G.vez ? ' (seu)' : ''}`;

/** Personagens que o acerto de `p` alcança. */
function alvosDeAcerto(G: State, p: string, winchester: boolean): Ref[] {
  const q = outro(p), j = G.jog[q];
  const l = [ref(G, q, j.ac)];
  if (vivos(j).length > 1 && (winchester || equip(G, p, 'mirino') || hab(G, p, 'jack_ransome'))) l.push(ref(G, q, 1 - j.ac));
  return l;
}
/** Cartas em jogo que `p` pode pegar ou descartar (menos a retaguarda adversária, salvo Jack). */
function emJogo(G: State, p: string): { r: Ref; carta: Carta }[] {
  const jack = hab(G, p, 'jack_ransome'), q = outro(p);
  return ORDEM.flatMap((x) => vivos(G.jog[x]).filter((s) => x !== q || jack || s === G.jog[q].ac)
    .flatMap((s) => G.jog[x].pers[s]!.equip.map((carta) => ({ r: ref(G, x, s), carta }))));
}
/** Onde `p` pode pôr um equipamento. */
function lugares(G: State, p: string, t: string): Ref[] {
  const q = outro(p), eu = G.jog[p], ele = G.jog[q];
  if (hab(G, p, 'jack_ransome')) return ORDEM.flatMap((x) => vivos(G.jog[x]).map((s) => ref(G, x, s)));
  const meu = ref(G, p, rcDe(eu));
  return t === 'dinamite' ? [meu] : [meu, ref(G, q, ele.ac)];
}
const limiteBang = (G: State, p: string) => (equip(G, p, 'cinturone') || hab(G, p, 'west_harding') ? Infinity : 1 + (hab(G, p, 'the_stranger') ? 1 : 0));

function tiro(c: C, alvo: Ref, de: string, carta?: string, bang?: boolean) {
  c.G.pilha.push({ k: 'tiro', alvo, de, carta, bang, tex: bang && hab(c.G, de, 'tex_killer') });
}

/** Efeitos de jogar uma carta de tipo `t` (a carta já saiu da mão). Devolve as opções de alvo. */
function usos(G: State, p: string, t: string, carta: Carta | null): { k: string; r: string; f: (c: C) => void }[] {
  const q = outro(p), eu = G.jog[p], ele = G.jog[q], tipo = TIPOS[t];
  const out: { k: string; r: string; f: (c: C) => void }[] = [];
  const add = (k: string, r: string, f: (c: C) => void) => out.push({ k, r, f: (c) => { c.G.pilha.push({ k: 'elim' }); f(c); } });
  const fica = (c: C) => { if (carta) c.G.descarte.push(carta); };
  if (tipo.cor === 'bang' && G.turno.bangs >= limiteBang(G, p)) return out;
  const contaBang = (c: C) => { if (limiteBang(c.G, p) !== Infinity) c.G.turno.bangs++; };

  if (tipo.cor === 'equip') {
    if (!carta) return out;
    for (const r of lugares(G, p, t)) add(`${r.p}${r.s}`, `Colocar em ${desc(G, r)}`, (c) => {
      const x = pers(c.G, r)!;
      c.G.descarte.push(...x.equip.filter((e) => e.t === t));
      x.equip = [...x.equip.filter((e) => e.t !== t), carta];
    });
  } else if (tipo.acerto && t !== 'gatling') {
    for (const r of alvosDeAcerto(G, p, t === 'winchester')) {
      const n = t === 'raffica' ? G.jog[r.p].pers[r.s]!.equip.length : 1;
      if (n) add(`${r.p}${r.s}`, `Atirar em ${desc(G, r)}${n > 1 ? ` (${n} acertos)` : ''}`, (c) => {
        fica(c);
        if (tipo.cor === 'bang') contaBang(c);
        for (let i = 0; i < n; i++) tiro(c, r, p, t, tipo.cor === 'bang');
      });
    }
  } else if (t === 'gatling' || t === 'indiani') {
    add('x', `Usar ${tipo.nome}`, (c) => {
      fica(c);
      // Todos menos o seu ativo (com um só, ele é o ativo).
      const l = ordemAlvos(c.G, p).filter((r) => !(r.p === p && r.s === c.G.jog[p].ac));
      for (const r of l.reverse()) c.G.pilha.push(t === 'gatling' ? { k: 'tiro', alvo: r, de: p, carta: t } : { k: 'indios', alvo: r, de: p });
    });
  } else if (t === 'acqua') {
    for (const x of ORDEM) if (vivos(G.jog[x]).length > 1) add(x, x === p ? 'Trocar o seu ativo' : 'Trocar o ativo adversário', (c) => { fica(c); trocar(c, x); });
  } else if (t === 'birra') {
    add('x', 'Beber: +1 nos seus dois', (c) => { fica(c); for (const s of vivos(c.G.jog[p])) curar(c.G, ref(c.G, p, s), 1); });
  } else if (t === 'birra_forte') {
    const l = [ref(G, p, eu.ac), ref(G, q, ele.ac)];
    if (vivos(eu).length > 1) l.push(ref(G, p, 1 - eu.ac));
    if (vivos(ele).length > 1 && hab(G, p, 'jack_ransome')) l.push(ref(G, q, 1 - ele.ac));
    for (const r of l) if (G.jog[r.p].pers[r.s]!.vida !== 3) add(`${r.p}${r.s}`, `${desc(G, r)} fica com 3`, (c) => { fica(c); const x = pers(c.G, r)!; x.vida = Math.min(3, PERSONAGENS[x.id].vida); });
  } else if (t === 'carro') {
    add('x', 'Abrir a carroça', (c) => {
      const cartas = [puxar(c, p), puxar(c, p), puxar(c, p)].filter(Boolean) as Carta[];
      fica(c);
      c.G.pilha.push({ k: 'carroca', p, cartas, faltam: Math.min(2, cartas.length) });
    });
  } else if (t === 'emporio') {
    add('x', 'Abrir o empório', (c) => {
      const de = c.G.comum ? [p, p, p, p] : [p, p, q, q];
      const cartas = de.map((d) => puxar(c, d)).filter(Boolean) as Carta[];
      fica(c);
      c.G.pilha.push({ k: 'loja', p, cartas });
    });
  } else if (t === 'duello') {
    const l = [ref(G, q, ele.ac)];
    if (vivos(ele).length > 1 && hab(G, p, 'jack_ransome')) l.push(ref(G, q, 1 - ele.ac));
    for (const r of l) add(`${r.p}${r.s}`, `Duelar com ${desc(G, r)}`, (c) => { fica(c); c.G.pilha.push({ k: 'duelo', quem: r, outro: ref(c.G, p, c.G.jog[p].ac) }); });
  } else if (t === 'furto' || t === 'maestrina') {
    const rouba = t === 'furto';
    if (rouba && ele.mao.length) add('mao', 'Comprar 1 carta da mão dele', (c) => {
      const m = c.G.jog[q].mao;
      fica(c);
      if (!m.length) return;
      c.G.jog[p].mao.push(...m.splice(c.random.Die(m.length) - 1, 1));
      if (hab(c.G, q, 'wild_bill')) reagir(c.G, p, 'ac', q);
    });
    for (const { r, carta: e } of emJogo(G, p)) add(e.id, `${rouba ? 'Descartar' : 'Pegar'} ${nomeC(e)} de ${desc(G, r)}`, (c) => {
      fica(c);
      const x = tirarDaMesa(c.G, r, e.id);
      if (rouba) c.G.descarte.push(x); else c.G.jog[p].mao.push(x);
      if (r.p === q && pers(c.G, r)?.id === 'wild_bill') reagir(c.G, p, 'ac', q);
    });
  }
  return out;
}

export function jogadas(G: State, p: string): Acao[] {
  if (!quemAge(G).includes(p)) return [];
  const out: Acao[] = [];
  const add = (k: string, r: string, f: (c: C) => void, carta?: string) => out.push({ k, r, f, c: carta });
  const j = G.jog[p], q = outro(p);
  const t = G.pilha[G.pilha.length - 1];
  if (!t) {
    j.reserva.slice(-2).forEach((id, i) => add(`ac:${i}`, `${nomeP(id)} na frente`, (c) => {
      c.G.escolha[p] = i;
      if (!ORDEM.every((x) => c.G.escolha[x] !== undefined)) return;
      for (const x of ORDEM) {
        const jx = c.G.jog[x], dois = jx.reserva.splice(-2);
        jx.pers = dois.map((d) => ({ id: d, vida: PERSONAGENS[d].vida, equip: [] }));
        jx.ac = c.G.escolha[x];
      }
      iniciarTurno(c.G, ORDEM.find((x) => c.G.jog[x].lado === 'l')!);
    }));
    return out;
  }
  const fim = (c: C) => { c.G.pilha.pop(); };
  switch (t.k) {
    case 'jogar': {
      const ac = () => ref(G, p, j.ac);
      const usado = (x: string) => G.turno.usados.includes(x);
      const usar = (c: C, x: string) => { c.G.turno.usados.push(x); };
      for (const carta of j.mao) {
        for (const u of usos(G, p, carta.t, carta)) add(`c:${carta.id}:${u.k}`, u.r, (c) => { tirarDaMao(c.G, p, carta.id); u.f(c); }, carta.id);
        // Toco e Annie: a carta vira Colt.
        if (carta.t !== 'colt' && (hab(G, p, 'toco_ramirez') || (carta.t === 'mancato' && hab(G, p, 'annie_oakey')))) {
          for (const u of usos(G, p, 'colt', carta)) add(`colt:${carta.id}:${u.k}`, `Como Colt: ${u.r.toLowerCase()}`, (c) => { tirarDaMao(c.G, p, carta.id); u.f(c); }, carta.id);
        }
        if (TIPOS[carta.t].recarrega && podeRecarregar(G)) add(`r:${carta.id}`, 'Recarregar (descartar e comprar 1)', (c) => { descartarDaMao(c.G, p, carta.id); comprar(c, p, 1); }, carta.id);
      }
      if (podeRecarregar(G)) for (const e of j.pers[j.ac]?.equip ?? []) if (TIPOS[e.t].recarrega) add(`rm:${e.id}`, `Recarregar ${nomeC(e)} da mesa`, (c) => { c.G.descarte.push(tirarDaMesa(c.G, ac(), e.id)); comprar(c, p, 1); });
      if (vivos(j).length > 1 && !usado('troca')) add('troca', `Trocar: ${nomeP(j.pers[1 - j.ac]!.id)} na frente`, (c) => { usar(c, 'troca'); c.G.pilha.push({ k: 'elim' }); trocar(c, p); });
      if (hab(G, p, 'babe_leroy') && !j.mao.length && !usado('babe')) add('babe', 'Babe Leroy: comprar 2', (c) => { usar(c, 'babe'); comprar(c, p, 2); });
      if (hab(G, p, 'cattle_katie') && !usado('katie')) for (const e of j.pers[j.ac]!.equip) if (!TIPOS[e.t].sempre) add(`katie:${e.id}`, `Katie: descartar ${nomeC(e)} e comprar 2`, (c) => { usar(c, 'katie'); c.G.descarte.push(tirarDaMesa(c.G, ac(), e.id)); comprar(c, p, 2); });
      if (hab(G, p, 'sundance_kid') && !usado('sundance')) for (const carta of j.mao) add(`sk:${carta.id}`, 'Sundance: descartar e ver 1 de cada baralho', (c) => {
        usar(c, 'sundance');
        descartarDaMao(c.G, p, carta.id);
        const cartas = [puxar(c, p), puxar(c, q)].filter(Boolean) as Carta[];
        c.G.pilha.push({ k: 'sundance', p, cartas, faltam: 1 });
      }, carta.id);
      const acima = G.descarte[G.descarte.length - 1];
      if (hab(G, p, 'pearl_hat') && !usado('pearl') && acima && TIPOS[acima.t].cor === 'acao' && acima.t !== 'mancato' && acima.t !== 'risposta_al_fuoco') {
        for (const carta of j.mao) for (const u of usos(G, p, acima.t, null)) add(`pearl:${carta.id}:${u.k}`, `Pearl Hat repete ${nomeC(acima)}: ${u.r.toLowerCase()}`, (c) => { usar(c, 'pearl'); descartarDaMao(c.G, p, carta.id); u.f(c); }, carta.id);
      }
      add('fim', 'Encerrar turno', (c) => { c.G.pilha.pop(); c.G.pilha.push({ k: 'descartar' }); });
      break;
    }
    case 'descartar':
      for (const carta of j.mao) add(`d:${carta.id}`, `Descartar ${nomeC(carta)}`, (c) => { descartarDaMao(c.G, p, carta.id); }, carta.id);
      break;
    case 'tiro': {
      const s = t.alvo.s, x = pers(G, t.alvo)!;
      const evitado = (c: C, devolve?: boolean) => {
        const tt = c.G.pilha[c.G.pilha.length - 1] as Extract<Tarefa, { k: 'tiro' }>;
        if (devolve) tt.devolve = true;
        if (tt.tex && !tt.falta) { tt.falta = true; return; }
        c.G.pilha.pop();
        log(c.G, `${nomeP(x.id)} escapou.`);
        const de = tt.de;
        if (hab(c.G, de, 'wyatt_earp')) comprar(c, de, 1);
        if (tt.carta === 'remington') comprar(c, de, 1);
        if (tt.carta === 'schofield') curar(c.G, ref(c.G, de, c.G.jog[de].ac), 1);
        if (tt.carta === 'shotgun') c.G.pilha.push({ k: 'shotgun', p: de });
        if (tt.carta === 'carabina') c.G.pilha.push({ k: 'carabina', p: de });
        if (tt.carta === 'peacemaker') c.G.pilha.push({ k: 'pm', p });
        if (tt.devolve) reagir(c.G, outro(p), 'ac', p);
      };
      if (t.falta) {
        for (const carta of j.mao) add(`tex:${carta.id}`, `Pagar a carta extra com ${nomeC(carta)}`, (c) => { descartarDaMao(c.G, p, carta.id); evitado(c); }, carta.id);
      } else {
        for (const carta of j.mao) if (t.carta === 'derringer' || evita(G, p, s, carta)) add(`ev:${carta.id}`, `Evitar com ${nomeC(carta)}`, (c) => { descartarDaMao(c.G, p, carta.id); evitado(c, carta.t === 'risposta_al_fuoco'); }, carta.id);
        const chapeu = x.equip.find((e) => e.t === 'cappello');
        if (chapeu) add('chapeu', 'Evitar descartando o Chapéu', (c) => { c.G.descarte.push(tirarDaMesa(c.G, t.alvo, chapeu.id)); evitado(c); });
        if (!t.barril && x.equip.some((e) => e.t === 'barile')) add('barril', 'Sortear com o Barril', (c) => {
          (c.G.pilha[c.G.pilha.length - 1] as typeof t).barril = true;
          if (sortear(c, p, 'b', p)) evitado(c);
        });
        if (!t.sid && hab(G, p, 'sid_curry', s)) add('sid', 'Sid Curry: sortear do baralho dele', (c) => {
          (c.G.pilha[c.G.pilha.length - 1] as typeof t).sid = true;
          if (sortear(c, p, 'b', p, q)) evitado(c, true);
        });
      }
      add('levar', 'Levar o acerto', (c) => { fim(c); empilharPerda(c.G, t.alvo, 1, t.de); });
      break;
    }
    case 'indios':
      for (const carta of j.mao) if (valeAcerto(G, p, t.alvo.s, carta)) add(`i:${carta.id}`, `Descartar ${nomeC(carta)}`, (c) => { descartarDaMao(c.G, p, carta.id); fim(c); }, carta.id);
      add('levar', `${nomeP(t.alvo.id)} perde 1 de vida`, (c) => { fim(c); empilharPerda(c.G, t.alvo, 1, t.de); });
      break;
    case 'duelo':
      for (const carta of j.mao) if (valeAcerto(G, p, t.quem.s, carta)) add(`du:${carta.id}`, `Atirar com ${nomeC(carta)}`, (c) => {
        descartarDaMao(c.G, p, carta.id);
        fim(c);
        c.G.pilha.push({ k: 'duelo', quem: t.outro, outro: t.quem });
      }, carta.id);
      add('levar', `Desistir: ${nomeP(t.quem.id)} perde 1`, (c) => { fim(c); empilharPerda(c.G, t.quem, 1, t.outro.p); });
      break;
    case 'loja':
      for (const carta of t.cartas) add(`l:${carta.id}`, `Pegar ${nomeC(carta)}`, (c) => {
        const tt = c.G.pilha[c.G.pilha.length - 1] as typeof t;
        c.G.jog[p].mao.push(...tt.cartas.splice(tt.cartas.findIndex((y) => y.id === carta.id), 1));
        tt.p = q;
      }, carta.id);
      break;
    case 'carroca': case 'sundance':
      for (const carta of t.cartas) add(`e:${carta.id}`, `Ficar com ${nomeC(carta)}`, (c) => {
        const tt = c.G.pilha[c.G.pilha.length - 1] as typeof t;
        c.G.jog[p].mao.push(...tt.cartas.splice(tt.cartas.findIndex((y) => y.id === carta.id), 1));
        if (--tt.faltam <= 0 || !tt.cartas.length) { c.G.descarte.push(...tt.cartas); c.G.pilha.pop(); }
      }, carta.id);
      break;
    case 'pm':
      for (const carta of j.mao) add(`pm:${carta.id}`, `Descartar ${nomeC(carta)}`, (c) => { descartarDaMao(c.G, p, carta.id); fim(c); }, carta.id);
      break;
    case 'shotgun':
      for (const x of ORDEM) if (vivos(G.jog[x]).length > 1) add(`sg:${x}`, x === p ? 'Trocar o seu ativo' : 'Trocar o ativo adversário', (c) => { fim(c); trocar(c, x); });
      add('nao', 'Não trocar', fim);
      break;
    case 'carabina':
      for (const x of ORDEM) {
        const jx = G.jog[x];
        for (const e of jx.pers[jx.ac]?.equip ?? []) add(`cb:${e.id}`, `Descartar ${nomeC(e)} de ${nomeP(jx.pers[jx.ac]!.id)}`, (c) => {
          const r = ref(c.G, x, c.G.jog[x].ac);
          fim(c);
          c.G.descarte.push(tirarDaMesa(c.G, r, e.id));
          if (x !== p && r.id === 'wild_bill') reagir(c.G, p, 'ac', x);
        });
      }
      add('nao', 'Não descartar nada', fim);
      break;
    case 'perda': {
      const b = bell(G, t)!;
      for (let n = 0; n <= b.max; n++) add(`bell:${n}`, n ? `Buffalo Bell leva ${n}` : `${nomeP(t.alvo.id)} leva tudo`, (c) => {
        fim(c);
        perder(c, ref(c.G, p, b.s), n, t.por);
        perder(c, t.alvo, t.n - n, t.por);
      });
      break;
    }
    case 'bull': {
      const tirou = (c: C) => { (c.G.pilha[c.G.pilha.length - 1] as typeof t).faltam--; if (t.de !== p && hab(c.G, t.de, 'wild_bill')) reagir(c.G, p, 'ac', t.de); };
      for (const e of t.equips) add(`be:${e.id}`, `Pegar ${nomeC(e)}`, (c) => {
        const tt = c.G.pilha[c.G.pilha.length - 1] as typeof t;
        c.G.jog[p].mao.push(...tt.equips.splice(tt.equips.findIndex((y) => y.id === e.id), 1));
        tt.faltam--;
      });
      if (t.de !== p && G.jog[t.de].mao.length) add('bm', 'Pegar 1 carta da mão ao acaso', (c) => {
        const m = c.G.jog[t.de].mao;
        c.G.jog[p].mao.push(...m.splice(c.random.Die(m.length) - 1, 1));
        tirou(c);
      });
      add('nao', 'Não pegar mais', (c) => { (c.G.pilha[c.G.pilha.length - 1] as typeof t).faltam = 0; });
      break;
    }
  }
  return out;
}

/** Aplica a jogada de chave `k` e resolve o que vier em seguida. false = jogada inválida. */
export function agir(c: C, p: string, k: string): boolean {
  const a = jogadas(c.G, p).find((x) => x.k === k);
  if (!a) return false;
  c.G.revelado = [];
  a.f(c);
  avancar(c);
  return true;
}

export function preparar(random: Sorte): State {
  const lados: Lado[] = random.Shuffle<Lado>(['l', 'o']);
  const jog: Record<string, Jog> = {};
  ORDEM.forEach((p, i) => {
    const lado = lados[i];
    const reserva = random.Shuffle(Object.keys(PERSONAGENS).filter((id) => PERSONAGENS[id].lado === lado)).slice(0, 4);
    const deck = random.Shuffle(baralho(lado));
    jog[p] = { lado, pers: [null, null], ac: 0, reserva, mao: deck.splice(-(lado === 'l' ? 4 : 5)), deck };
  });
  return { jog, descarte: [], comum: null, pilha: [], reacoes: [], vez: '0', turno: { bangs: 0, usados: [] }, escolha: {}, revelado: [], log: [], vencedor: null };
}

const oculta = (l: Carta[], pre: string): Carta[] => l.map((_, i) => ({ id: `${pre}${i}`, t: '?', s: 'b', l: 'l' }));

export function visao(G: State, eu: string | null): State {
  const comecou = ORDEM.every((p) => G.escolha[p] !== undefined);
  const jog = Object.fromEntries(Object.entries(G.jog).map(([p, j]) => [p, p === eu ? { ...j, deck: oculta(j.deck, `m${p}-`), reserva: comecou ? j.reserva.map(() => '?') : j.reserva }
    : { ...j, deck: oculta(j.deck, `m${p}-`), reserva: j.reserva.map(() => '?'), mao: oculta(j.mao, `h${p}-`) }]));
  return {
    ...G, jog,
    comum: G.comum && oculta(G.comum, 'mc-'),
    escolha: comecou ? G.escolha : Object.fromEntries(Object.entries(G.escolha).map(([p, i]) => [p, p === eu ? i : -1])),
    pilha: G.pilha.map((t) => ((t.k === 'carroca' || t.k === 'sundance') && t.p !== eu ? { ...t, cartas: oculta(t.cartas, 'x-') } : t)),
  };
}

export const BangDuelGame: Game<State> = {
  name: meta.id,
  minPlayers: 2,
  maxPlayers: 2,
  setup: ({ random }) => preparar(random),
  turn: { activePlayers: ActivePlayers.ALL },
  moves: {
    agir: {
      client: false,
      move: ({ G, random, playerID }, k: string) => (agir({ G, random }, playerID, k) ? undefined : INVALID_MOVE),
    },
  },
  playerView: ({ G, playerID }) => visao(G, playerID ?? null),
  endIf: ({ G }) => (G.vencedor ? { winner: G.vencedor } : undefined),
};
