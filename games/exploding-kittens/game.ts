import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, ActivePlayers } from 'boardgame.io/core';
import { meta } from './meta';
import { CARTAS, def, qtdTotal, validarSetup, comboValido, type BaralhoId, type ExpId } from './cartas';

// Exploding Kittens. Baralho: indice 0 = topo. Cartas = instancias `id#n`.
export interface Params { alvo?: string; nome?: string; como?: string }
export interface Pend { tipo: string; jogador: string; para?: string; carta?: string; cartas?: string[]; opcoes?: string[] }
export interface Janela { jogador: string; ids: string[]; ef: string; n: number; params: Params; nopes: number; aguardando: string[]; ultimo: string }
export interface EkState {
  baralhoId: BaralhoId; expansoes: ExpId[];
  maos: Record<string, string[]>; baralho: string[]; descarte: string[]; mesa: Record<string, string[]>;
  ordem: string[]; vivos: Record<string, boolean>; dir: 1 | -1; vez: string; pend: number;
  janela: Janela | null; fila: Pend[];
  vistas: Record<string, string[]>; revelado: string[]; dicas: Record<string, string>; clarividencia: number | boolean; // no playerView vira booleano: a posicao e secreta
  marcadas: string[]; tomando: { de: string; para: string }[]; cego: Record<string, boolean>; imploUp: string[];
  mortosGuardam: boolean; log: string[];
  playmat: string[]; torre: string[]; coroa: string | null;
  baralhoN?: number; imploPos?: number[]; euAguardo?: boolean;
}
type Random = { Shuffle<T>(a: T[]): T[]; Number(): number };
type E = { random: Random };
type Move = { G: EkState; ctx: Ctx; playerID: string; random: Random; events: { endTurn(a?: { next?: string }): void } };

const log = (G: EkState, s: string) => { G.log.push(s); if (G.log.length > 80) G.log.shift(); };
const nome = (id: string) => def(id).nome;
const ef = (id: string) => def(id).efeito;
const GOD = 'godcat#0', DEV = 'devilcat#0';
/** Godcat/Devilcat nunca vao ao descarte: voltam ao playmat. */
const solta = (G: EkState, id: string) => { if (ef(id) === 'godcat' || ef(id) === 'devilcat') G.playmat.push(id); else G.descarte.push(id); };
const tem = (G: EkState, p: string, id: string) => G.maos[p].some((c) => c.startsWith(`${id}#`));
const vivosLista = (G: EkState) => G.ordem.filter((p) => G.vivos[p]);
const mortosLista = (G: EkState) => G.ordem.filter((p) => !G.vivos[p]);

export function proximo(G: EkState, de: string, dir: number = G.dir): string {
  const n = G.ordem.length;
  let i = G.ordem.indexOf(de);
  for (let k = 0; k < n; k++) { i = (i + dir + n) % n; if (G.vivos[G.ordem[i]]) return G.ordem[i]; }
  return de;
}
/** Jogadores vivos a partir de `p` (inclusive), na ordem de jogo. */
function desde(G: EkState, p: string): string[] {
  const r: string[] = []; let q = p;
  do { if (G.vivos[q]) r.push(q); q = proximo(G, q, 1); } while (q !== p && r.length < G.ordem.length);
  return r;
}
function mudou(G: EkState) { G.vistas = {}; G.revelado = []; G.dicas = {}; }

function tirar(G: EkState, p: string, id: string): boolean {
  const i = G.maos[p].indexOf(id);
  if (i < 0) return false;
  G.maos[p].splice(i, 1); G.marcadas = G.marcadas.filter((x) => x !== id);
  return true;
}
function mover(G: EkState, id: string, de: string, para: string) { if (tirar(G, de, id)) G.maos[para].push(id); }
const pick = (r: Random, n: number) => Math.min(n - 1, Math.floor(r.Number() * n));

// ---- turno ----
function fimTurno(G: EkState) {
  G.pend -= 1;
  if (G.pend > 0) return;
  G.vez = proximo(G, G.vez); G.pend = 1;
}
function atacar(G: EkState, alvo: string, n: number) {
  const resto = G.pend > 1 ? G.pend : 0;
  G.vez = alvo; G.pend = n + resto;
}
function eliminar(G: EkState, p: string) {
  G.vivos[p] = false;
  if (!G.mortosGuardam) { for (const c of G.maos[p]) solta(G, c); G.maos[p] = []; G.marcadas = G.marcadas.filter((x) => !G.descarte.includes(x)); }
  G.tomando = G.tomando.filter((t) => t.de !== p && t.para !== p);
  log(G, `${p} foi eliminado`);
  if (p === G.vez && vivosLista(G).length > 0) { G.vez = proximo(G, p); G.pend = 1; }
}

// ---- compra e explosao ----
function explodir(G: EkState, p: string, id: string, fim: boolean) {
  const opcoes = ['defuse', 'godcat', ...(G.mortosGuardam ? ['zombie-kitten'] : [])].filter((x) => tem(G, p, x));
  if (!opcoes.length) { G.descarte.push(id); log(G, `${p} explodiu`); eliminar(G, p); return; }
  G.fila.push({ tipo: 'defuse', jogador: p, carta: id, opcoes });
  if (fim) G.fila.push({ tipo: 'fim', jogador: p });
}
/** Resolve uma carta comprada. `fim`: encerra 1 turno depois (compra normal). */
function resolverCompra(G: EkState, p: string, id: string, fim: boolean) {
  G.cego[p] = false;
  const d = def(id);
  if (d.efeito === 'exploding') {
    const ret = G.maos[p].filter((c) => ef(c) === 'exploding').length;
    if (tem(G, p, 'streaking-kitten') && ret === 0) { G.maos[p].push(id); log(G, `${p} segurou um Exploding Kitten (Streaking)`); if (fim) G.fila.push({ tipo: 'fim', jogador: p }); return; }
    log(G, `${p} comprou um Exploding Kitten`);
    explodir(G, p, id, fim); return;
  }
  if (d.efeito === 'implodingk') {
    if (G.imploUp.includes(id)) { G.imploUp = G.imploUp.filter((x) => x !== id); G.descarte.push(id); log(G, `${p} comprou o Imploding Kitten virado para cima`); eliminar(G, p); return; }
    log(G, `${p} comprou o Imploding Kitten`);
    G.fila.push({ tipo: 'implo', jogador: p, carta: id });
    if (fim) G.fila.push({ tipo: 'fim', jogador: p });
    return;
  }
  G.maos[p].push(id);
  const t = G.tomando.findIndex((x) => x.de === p);
  if (t >= 0) { const { para } = G.tomando[t]; G.tomando.splice(t, 1); if (G.vivos[para]) { mover(G, id, p, para); log(G, `${para} roubou a carta comprada por ${p}`); } }
  if (fim) G.fila.push({ tipo: 'fim', jogador: p });
}
function puxar(G: EkState, de: 'topo' | 'fundo'): string | undefined { mudou(G); return de === 'topo' ? G.baralho.shift() : G.baralho.pop(); }

// ---- fila de pendencias ----
const AUTO = ['fim', 'embaralhar', 'compartilhar'];
function drenar(G: EkState, E: E) {
  while (G.fila.length) {
    const x = G.fila[0];
    if (x.tipo === 'fim') { G.fila.shift(); if (G.vivos[x.jogador] && G.vez === x.jogador) fimTurno(G); }
    else if (x.tipo === 'embaralhar') { G.fila.shift(); G.baralho = E.random.Shuffle(G.baralho); mudou(G); }
    else if (x.tipo === 'compartilhar') { G.fila.shift(); const q = proximo(G, x.jogador); G.vistas[q] = G.baralho.slice(0, x.cartas!.length); log(G, `${q} viu as ${x.cartas!.length} cartas do topo`); }
    else if (['dar', 'lixo', 'topo'].includes(x.tipo) && (!G.maos[x.jogador].length)) G.fila.shift();
    else if (x.tipo === 'reviver' && !x.opcoes!.some((o) => !G.vivos[o])) G.fila.shift();
    else break;
  }
}
/** Quem segura Exploding Kitten sem Streaking (ou mais de um) explode. */
function checarBombas(G: EkState): boolean {
  let achou = false;
  for (const p of vivosLista(G)) {
    const ks = G.maos[p].filter((c) => ef(c) === 'exploding');
    if (ks.length > (tem(G, p, 'streaking-kitten') ? 1 : 0)) { tirar(G, p, ks[0]); log(G, `${p} ficou com um Exploding Kitten na mão`); explodir(G, p, ks[0], false); achou = true; }
  }
  return achou;
}
function final(G: EkState, E: E) {
  for (let i = 0; i < 8; i++) { drenar(G, E); if (G.fila.length || !checarBombas(G)) break; }
  drenar(G, E);
}
function sync({ G, ctx, events }: Move) { if (G.vez !== ctx.currentPlayer) events.endTurn({ next: G.vez }); }

// ---- janela de Nope ----
const donosNope = (G: EkState, exceto: string) =>
  G.ordem.filter((p) => p !== exceto && (G.vivos[p] || G.mortosGuardam) && tem(G, p, 'nope'));
function abrirJanela(G: EkState, E: E, j: Omit<Janela, 'nopes' | 'aguardando' | 'ultimo'>) {
  G.janela = { ...j, nopes: 0, ultimo: j.jogador, aguardando: donosNope(G, j.jogador) };
  if (!G.janela.aguardando.length) resolverJanela(G, E);
}
function resolverJanela(G: EkState, E: E) {
  const j = G.janela!; G.janela = null;
  if (j.nopes % 2 === 1) log(G, `${nome(j.ids[0])} de ${j.jogador} foi cancelada por Nope`);
  else executar(G, E, j);
}

function executar(G: EkState, E: E, j: Janela) {
  const p = j.jogador, a = j.params.alvo;
  const vivoAlvo = a !== undefined && G.vivos[a] && a !== p;
  log(G, `${p} jogou ${j.ids.map(nome).join(' + ')}${a ? ` em ${a}` : ''}`);
  switch (j.ef) {
    case 'skip': case 'reverse': if (j.ef === 'reverse') G.dir = (G.dir * -1) as 1 | -1; fimTurno(G); break;
    case 'superskip': G.pend = 1; fimTurno(G); break;
    case 'torre': G.coroa = p; log(G, `${p} colocou a coroa da Tower of Power`); break;
    case 'attack': atacar(G, proximo(G, p), 2); break;
    case 'targeted': if (vivoAlvo) atacar(G, a!, 2); break;
    case 'attackdead': { const m = mortosLista(G).length; if (m) atacar(G, proximo(G, p), 3 * m); break; }
    case 'personal': G.pend += 2; break; // acumula: 3 turnos seguidos somados aos pendentes
    case 'drawbottom': { const id = puxar(G, 'fundo'); if (id) resolverCompra(G, p, id, true); else fimTurno(G); break; }
    case 'heck': {
      const id = puxar(G, 'fundo');
      if (!id) { fimTurno(G); break; }
      if (ef(id) === 'exploding' || ef(id) === 'implodingk') { resolverCompra(G, p, id, true); break; }
      G.fila.push({ tipo: 'heck', jogador: p, carta: id }, { tipo: 'fim', jogador: p }); break;
    }
    case 'favor': if (vivoAlvo && G.maos[a!].length) G.fila.push({ tipo: 'dar', jogador: a!, para: p }); break;
    case 'ver': G.vistas[p] = G.baralho.slice(0, j.n); break;
    case 'alterar': G.fila.push({ tipo: 'ordenar', jogador: p, cartas: G.baralho.slice(0, j.n) }); break;
    case 'share': { const c = G.baralho.slice(0, j.n); G.fila.push({ tipo: 'ordenar', jogador: p, cartas: c }, { tipo: 'compartilhar', jogador: p, cartas: c }); break; }
    case 'reveal': G.revelado = G.baralho.slice(0, j.n); break;
    case 'shuffle': G.baralho = E.random.Shuffle(G.baralho); mudou(G); break;
    case 'swap': if (G.baralho.length > 1) { const u = G.baralho.length - 1; [G.baralho[0], G.baralho[u]] = [G.baralho[u], G.baralho[0]]; } mudou(G); break;
    case 'catomic': {
      const k = G.baralho.filter((c) => ef(c) === 'exploding');
      G.baralho = [...k, ...E.random.Shuffle(G.baralho.filter((c) => ef(c) !== 'exploding'))]; mudou(G); fimTurno(G); break;
    }
    case 'bury': {
      const id = puxar(G, 'topo');
      if (!id) { fimTurno(G); break; }
      G.fila.push({ tipo: 'inserir', jogador: p, carta: id }, { tipo: 'fim', jogador: p }); break;
    }
    case 'barking': {
      let achou = false;
      for (const q of G.ordem) {
        if (q === p || !G.vivos[q]) continue;
        const m = G.mesa[q]?.find((c) => ef(c) === 'barking'), h = G.maos[q].find((c) => ef(c) === 'barking');
        if (!m && !h) continue;
        achou = true;
        if (h) { tirar(G, q, h); G.descarte.push(h); } else { G.mesa[q] = G.mesa[q].filter((c) => c !== m); G.descarte.push(m!); }
        const d = G.maos[q].find((c) => c.startsWith('defuse#')) ?? G.maos[q].find((c) => c.startsWith('godcat#'));
        if (d) { tirar(G, q, d); solta(G, d); log(G, `${q} usou Defuse contra o Barking Kitten`); } else { log(G, `${q} explodiu com o Barking Kitten`); eliminar(G, q); }
      }
      if (achou) G.descarte.push(...j.ids); else { (G.mesa[p] ??= []).push(...j.ids); }
      return;
    }
    case 'armageddon':
      if (!vivoAlvo || !G.playmat.includes(GOD) || !G.playmat.includes(DEV)) break;
      G.playmat = []; G.fila.push({ tipo: 'arm1', jogador: p, para: a }, { tipo: 'fim', jogador: p }); break;
    case 'mark': if (vivoAlvo && G.maos[a!].length) { const m = G.maos[a!][pick(E.random, G.maos[a!].length)]; if (!G.marcadas.includes(m)) G.marcadas.push(m); log(G, `Carta de ${a} marcada: ${nome(m)}`); } break;
    case 'illtake': if (vivoAlvo) G.tomando.push({ de: a!, para: p }); break;
    case 'curse': if (vivoAlvo) { G.cego[a!] = true; G.maos[a!] = E.random.Shuffle(G.maos[a!]); } break;
    case 'garbage': for (const q of desde(G, p)) G.fila.push({ tipo: 'lixo', jogador: q }); G.fila.push({ tipo: 'embaralhar', jogador: p }); break;
    case 'potluck': for (const q of desde(G, p)) G.fila.push({ tipo: 'topo', jogador: q }); break;
    case 'feed': if (a && !G.vivos[a]) for (const q of vivosLista(G)) if (q !== p) G.fila.push({ tipo: 'dar', jogador: q, para: a }); break;
    case 'graverobber': for (const q of mortosLista(G)) G.fila.push({ tipo: 'lixo', jogador: q }); G.fila.push({ tipo: 'embaralhar', jogador: p }); break;
    case 'dig': {
      const id = puxar(G, 'topo');
      if (!id) break;
      if (ef(id) === 'exploding' || ef(id) === 'implodingk') resolverCompra(G, p, id, false);
      else G.fila.push({ tipo: 'dig', jogador: p, carta: id });
      break;
    }
    case 'gatos': {
      const torre = a === G.coroa && G.torre.length > 0;
      if (!a || !G.vivos[a] || (!G.maos[a].length && !torre)) break;
      if (torre) {
        const t = j.ids.length === 2 ? G.torre[pick(E.random, G.torre.length)] : G.torre.find((c) => c.startsWith(`${j.params.nome}#`));
        if (t) { G.torre.splice(G.torre.indexOf(t), 1); G.maos[p].push(t); log(G, `${p} roubou às cegas da Tower of Power`); } else log(G, `A Tower of Power não tinha ${j.params.nome}`);
        break;
      }
      let id: string | undefined;
      if (j.ids.length === 2) id = G.maos[a][pick(E.random, G.maos[a].length)];
      else id = G.maos[a].find((c) => c.startsWith(`${j.params.nome}#`));
      if (id) { mover(G, id, a, p); log(G, `${p} roubou uma carta de ${a}`); } else log(G, `${a} não tinha ${j.params.nome}`);
      break;
    }
  }
}

// ---- moves ----
const livre = (G: EkState) => !G.janela && G.fila.length === 0;
const NAO_JOGAVEL = ['defuse', 'exploding', 'implodingk', 'streaking', 'zombie', 'nope', 'devilcat', 'gato', 'feral'];

function clonavel(G: EkState): string | undefined {
  for (let i = G.descarte.length - 1; i >= 0; i--) {
    const d = def(G.descarte[i]);
    if (d.efeito === 'nope') continue;
    return d.tipo === 'acao' && !NAO_JOGAVEL.includes(d.efeito) && d.efeito !== 'clone' && d.efeito !== 'barking' && d.efeito !== 'clairvoyance' ? d.id : undefined;
  }
}
function alvoOk(G: EkState, k: string | undefined, p: string, a?: string): boolean {
  if (!k) return true;
  if (!a || !(a in G.vivos) || a === p) return false;
  if (k === 'morto') return !G.vivos[a];
  return G.vivos[a] && (k === 'vivo' || G.maos[a].length > 0);
}

function jogar(c: Move, id: string, params: Params = {}) {
  const { G, playerID: p } = c;
  if (!(p in G.vivos) || typeof id !== 'string' || !G.maos[p]?.includes(id) || !livre(G) || G.cego[p]) return INVALID_MOVE;
  let d = def(id);
  if (d.efeito === 'godcat') {
    const k = typeof params.como === 'string' ? CARTAS.find((x) => x.id === params.como) : undefined;
    if (!k || k.fora || k.efeito === 'barking' || k.efeito === 'torre') return INVALID_MOVE;
    d = k;
  }
  if (NAO_JOGAVEL.includes(d.efeito)) return INVALID_MOVE;
  if (!G.vivos[p] && !(G.mortosGuardam && d.morto)) return INVALID_MOVE;
  if (!d.qualquer && p !== G.vez) return INVALID_MOVE;
  let alvoDef = d.alvo, efetiva = d;
  if (d.efeito === 'clone') {
    const k = clonavel(G);
    if (!k) return INVALID_MOVE;
    efetiva = def(k); alvoDef = efetiva.alvo;
  }
  if (d.efeito === 'clairvoyance' && !G.clarividencia) return INVALID_MOVE;
  if (efetiva.efeito === 'torre' && G.coroa) return INVALID_MOVE;
  if (!alvoOk(G, alvoDef, p, params.alvo)) return INVALID_MOVE;
  if (efetiva.efeito === 'attackdead' && !mortosLista(G).length) return INVALID_MOVE;
  if (efetiva.efeito === 'armageddon' && !(G.playmat.includes(GOD) && G.playmat.includes(DEV))) return INVALID_MOVE;
  G.clarividencia = d.efeito === 'clairvoyance' ? G.clarividencia : false;
  tirar(G, p, id);
  if (d.efeito === 'clairvoyance') { solta(G, id); G.dicas[p] = `O Kitten foi posto na posição ${G.clarividencia} a partir do topo`; log(G, `${p} usou Clairvoyance`); return; }
  if (efetiva.efeito !== 'barking') solta(G, id);
  const j = { jogador: p, ids: [id], ef: efetiva.efeito, n: efetiva.n ?? 0, params: { alvo: alvoDef ? params.alvo : undefined } };
  if (efetiva.efeito === 'barking') executar(G, c as unknown as E, { ...j, nopes: 0, aguardando: [], ultimo: p });
  else abrirJanela(G, c, j);
}
function jogarGatos(c: Move, ids: string[], alvo: string, nomeCarta?: string) {
  const { G, playerID: p } = c;
  if (!Array.isArray(ids) || (ids.length !== 2 && ids.length !== 3) || new Set(ids).size !== ids.length || !livre(G) || p !== G.vez || !G.vivos[p] || G.cego[p]) return INVALID_MOVE;
  if (!ids.every((i) => typeof i === 'string' && G.maos[p].includes(i)) || !comboValido(ids)) return INVALID_MOVE;
  if (!alvoOk(G, alvo === G.coroa && G.torre.length > 0 ? 'vivo' : 'vivoComMao', p, alvo)) return INVALID_MOVE;
  if (ids.length === 3 && (typeof nomeCarta !== 'string' || !CARTAS.some((x) => x.id === nomeCarta && !x.fora))) return INVALID_MOVE;
  G.clarividencia = false;
  for (const i of ids) tirar(G, p, i);
  for (const i of ids) solta(G, i);
  abrirJanela(G, c, { jogador: p, ids, ef: 'gatos', n: 0, params: { alvo, nome: nomeCarta } });
}
function nope(c: Move) {
  const { G, playerID: p } = c;
  const j = G.janela;
  if (!j || !j.aguardando.includes(p)) return INVALID_MOVE;
  const id = G.maos[p].find((x) => x.startsWith('nope#'));
  if (!id) return INVALID_MOVE;
  tirar(G, p, id); G.descarte.push(id);
  j.nopes += 1; j.ultimo = p; log(G, `${p} jogou Nope`);
  j.aguardando = donosNope(G, p);
  if (!j.aguardando.length) resolverJanela(G, c);
}
function passar(c: Move) {
  const { G, playerID: p } = c;
  const j = G.janela;
  if (!j || !j.aguardando.includes(p)) return INVALID_MOVE;
  j.aguardando = j.aguardando.filter((x) => x !== p);
  if (!j.aguardando.length) resolverJanela(G, c);
}
function comprar(c: Move) {
  const { G, playerID: p } = c;
  if (!livre(G) || p !== G.vez || !G.vivos[p]) return INVALID_MOVE;
  G.clarividencia = false;
  const id = puxar(G, 'topo');
  if (!id) { fimTurno(G); return; }
  resolverCompra(G, p, id, true);
}
function posValida(G: EkState, v: unknown): v is number { return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= G.baralho.length; }
function escolher(c: Move, valor: unknown) {
  const { G, playerID: p } = c;
  const x = G.fila[0];
  if (!x || AUTO.includes(x.tipo) || x.jogador !== p) return INVALID_MOVE;
  switch (x.tipo) {
    case 'defuse': {
      const [carta, pos] = typeof valor === 'string' ? valor.split(':') : [];
      const i = Number(pos);
      if (!x.opcoes!.includes(carta) || !posValida(G, i) || pos === '') return INVALID_MOVE;
      const usada = G.maos[p].find((k) => k.startsWith(`${carta}#`))!;
      tirar(G, p, usada); solta(G, usada);
      G.baralho.splice(i, 0, x.carta!); mudou(G); G.fila.shift();
      log(G, `${p} usou ${nome(usada)} e recolocou o Kitten no baralho`);
      if (carta === 'zombie-kitten') {
        G.clarividencia = i + 1;
        const m = mortosLista(G);
        if (m.length) G.fila.unshift({ tipo: 'reviver', jogador: p, opcoes: m });
      }
      return;
    }
    case 'inserir': case 'implo':
      if (!posValida(G, valor)) return INVALID_MOVE;
      G.baralho.splice(valor, 0, x.carta!); mudou(G); G.fila.shift();
      if (x.tipo === 'implo') { G.imploUp.push(x.carta!); log(G, `${p} recolocou o Imploding Kitten virado para cima`); } else log(G, `${p} recolocou uma carta no baralho`);
      return;
    case 'dar': case 'lixo': case 'topo': {
      const base = x.tipo === 'dar' ? G.maos[p] : G.maos[p].some((k) => ef(k) !== 'godcat') ? G.maos[p].filter((k) => ef(k) !== 'godcat') : G.maos[p];
      const id = valor === '?' ? base[pick(c.random, base.length)] : valor;
      if (typeof id !== 'string' || !G.maos[p].includes(id) || (valor !== '?' && !base.includes(id))) return INVALID_MOVE;
      G.fila.shift();
      if (x.tipo === 'dar') { mover(G, id, p, x.para!); log(G, `${p} deu uma carta a ${x.para}`); }
      else if (ef(id) === 'godcat') { tirar(G, p, id); G.playmat.push(id); log(G, `${p} devolveu o Godcat ao playmat`); }
      else { tirar(G, p, id); if (x.tipo === 'topo') G.baralho.unshift(id); else G.baralho.splice(pick(c.random, G.baralho.length + 1), 0, id); mudou(G); log(G, `${p} pôs uma carta no baralho`); }
      return;
    }
    case 'ordenar': {
      const n = x.cartas!.length;
      if (!Array.isArray(valor) || valor.length !== n || [...valor].sort().join() !== x.cartas!.map((_, i) => i).join()) return INVALID_MOVE;
      const nova = (valor as number[]).map((i) => x.cartas![i]);
      G.baralho.splice(0, n, ...nova); mudou(G); G.fila.shift();
      const prox = G.fila[0];
      if (prox?.tipo === 'compartilhar') prox.cartas = nova;
      log(G, `${p} reordenou as ${n} cartas do topo`);
      return;
    }
    case 'dig':
      if (valor !== 'fica' && valor !== 'troca') return INVALID_MOVE;
      G.fila.shift();
      if (valor === 'fica') { resolverCompra(G, p, x.carta!, false); return; }
      { const id2 = puxar(G, 'topo'); G.baralho.unshift(x.carta!); if (id2) resolverCompra(G, p, id2, false); }
      return;
    case 'heck':
      if (valor !== 'fica' && valor !== 'topo') return INVALID_MOVE;
      G.fila.shift();
      if (valor === 'fica') resolverCompra(G, p, x.carta!, false); else { G.baralho.unshift(x.carta!); mudou(G); }
      return;
    case 'arm1':
      if (valor !== GOD && valor !== DEV) return INVALID_MOVE;
      G.fila.shift(); G.fila.unshift({ tipo: 'arm2', jogador: x.para!, para: p, carta: valor });
      log(G, `${p} pôs uma carta virada para baixo diante de ${x.para}`);
      return;
    case 'arm2': {
      if (valor !== 'fica' && valor !== 'troca') return INVALID_MOVE;
      G.fila.shift();
      const dele = valor === 'fica' ? x.carta! : x.carta === GOD ? DEV : GOD, meu = dele === GOD ? DEV : GOD, q = x.para!;
      log(G, `${p} ${valor === 'fica' ? 'manteve' : 'trocou'} a carta`);
      for (const [quem, carta] of [[p, dele], [q, meu]] as const) {
        if (carta === GOD) { G.maos[quem].push(GOD); log(G, `${quem} ficou com o Godcat`); continue; }
        G.playmat.push(DEV);
        const salvo = G.maos[quem].find((k) => k.startsWith('defuse#')) ?? (G.mortosGuardam ? G.maos[quem].find((k) => k.startsWith('zombie-kitten#')) : undefined);
        if (salvo) { tirar(G, quem, salvo); G.descarte.push(salvo); log(G, `${quem} recebeu o Devilcat e usou ${nome(salvo)}`); }
        else { log(G, `${quem} recebeu o Devilcat e explodiu`); eliminar(G, quem); }
      }
      return;
    }
    case 'reviver':
      if (typeof valor !== 'string' || !x.opcoes!.includes(valor) || G.vivos[valor]) return INVALID_MOVE;
      G.vivos[valor] = true; G.fila.shift(); log(G, `${valor} voltou ao jogo`);
      return;
  }
  return INVALID_MOVE;
}

function embrulhar(fn: (c: Move, ...a: any[]) => unknown) {
  return (c: Move, ...a: unknown[]) => {
    const r = fn(c, ...a);
    if (r === INVALID_MOVE) return r;
    final(c.G, c);
    sync(c);
  };
}

export function vencedor(G: EkState): string | undefined { const v = vivosLista(G); return v.length === 1 ? v[0] : undefined; }

export const ExplodingKittensGame: Game<EkState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: unknown) => {
    const n = ctx.numPlayers;
    const { baralho, expansoes } = validarSetup(setupData, n);
    const bombas: string[] = [], defs: string[] = [], zks: string[] = [], especiais: string[] = [], resto: string[] = [];
    for (const d of CARTAS) {
      const q = qtdTotal(d, baralho, expansoes, n);
      for (let i = 0; i < q; i++) {
        const id = `${d.id}#${i}`;
        if (d.efeito === 'exploding') bombas.push(id); else if (d.efeito === 'defuse') defs.push(id);
        else if (baralho === 'zombie' && d.efeito === 'zombie') zks.push(id);
        else if (d.efeito === 'implodingk' || d.efeito === 'torre') especiais.push(id); else resto.push(id);
      }
    }
    // Defuse no baralho apos dar 1 a cada um: 2 (2-4 jog.) ou 1 (5+); resto sai do jogo. So nos baralhos com essa regra.
    const regraDef = ['original', 'nsfw', 'cat-burglar', 'good-vs-evil', '2-player'].includes(baralho);
    const extraDef = n >= 5 ? 1 : 2;
    const zombie = baralho === 'zombie'; // Zombie: sem Defuse; cada um recebe 1 Zombie Kitten
    while (!zombie && baralho !== 'party' && defs.length < (regraDef ? n + extraDef : n)) defs.push(`defuse#${defs.length}`);
    const G: EkState = {
      baralhoId: baralho, expansoes, maos: {}, baralho: [], descarte: [], mesa: {}, ordem: [...ctx.playOrder], vivos: {}, dir: 1,
      vez: ctx.playOrder[0], pend: 1, janela: null, fila: [], vistas: {}, revelado: [], dicas: {}, clarividencia: false,
      playmat: [], torre: [], coroa: null, marcadas: [], tomando: [], cego: {}, imploUp: [], mortosGuardam: baralho === 'zombie', log: [],
    };
    if (baralho === 'good-vs-evil') G.playmat = [GOD, DEV];
    const emb = random.Shuffle(resto);
    for (const p of ctx.playOrder) { G.maos[p] = [(zombie ? zks : defs).shift()!, ...emb.splice(0, 7)]; G.vivos[p] = true; G.mesa[p] = []; G.cego[p] = false; }
    if (expansoes.includes('barking')) G.torre = emb.splice(0, 6); // coroa so quando alguem jogar a Tower of Power
    const noBaralho = regraDef ? defs.slice(0, extraDef) : defs;
    // Kittens totais (Exploding + Imploding): n-1; Streaking: n.
    const nBombas = (expansoes.includes('streaking') ? n : n - 1) - (expansoes.includes('imploding') ? 1 : 0);
    G.baralho = random.Shuffle([...emb, ...noBaralho, ...zks, ...random.Shuffle(bombas).slice(0, Math.max(0, nBombas)), ...especiais]);
    return G;
  },

  turn: { activePlayers: ActivePlayers.ALL },

  // client: false -> as regras leem maos alheias e baralho, que no navegador sao '?': prever a jogada la dava erro e ela nem era enviada.
  moves: Object.fromEntries(Object.entries({ jogar, jogarGatos, nope, passar, comprar, escolher }).map(([k, f]) => [k, { move: embrulhar(f) as any, client: false, redact: k === 'escolher' }])),

  endIf: ({ G }) => { const w = vencedor(G); return w !== undefined ? { winner: w } : undefined; },

  playerView: ({ G, playerID }) => {
    const maos: Record<string, string[]> = {};
    for (const p of Object.keys(G.maos)) {
      maos[p] = p === playerID && !G.cego[p] ? G.maos[p] : G.maos[p].map((c) => (p !== playerID && G.marcadas.includes(c) ? c : '?'));
    }
    const vistas = playerID != null && G.vistas[playerID] ? { [playerID]: G.vistas[playerID] } : {};
    const dicas = playerID != null && G.dicas[playerID] ? { [playerID]: G.dicas[playerID] } : {};
    const fila = G.fila.map((x) => (x.jogador === playerID ? (x.tipo === 'arm2' ? { ...x, carta: undefined } : x) : { tipo: x.tipo, jogador: x.jogador, para: x.para }));
    const janela = G.janela ? { ...G.janela, aguardando: playerID != null && G.janela.aguardando.includes(playerID) ? [playerID] : [] } : null;
    return {
      ...G, clarividencia: G.clarividencia !== false, maos, vistas, dicas, fila, janela, torre: G.torre.map(() => '?'),
      baralho: G.baralho.map(() => '?'), baralhoN: G.baralho.length,
      imploPos: G.imploUp.map((i) => G.baralho.indexOf(i)).filter((i) => i >= 0),
      euAguardo: !!(playerID != null && G.janela?.aguardando.includes(playerID)),
    };
  },
};
