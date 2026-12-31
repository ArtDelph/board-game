/** Motor da campanha oficial: regras do livreto e das cartas de missão (ver docs/bombbusters.md). */
import { CARTAS, RESTRICOES, oficial, type Cor, type Oficial } from './dados';
import type { Fio, FioState, Ponto, Regua } from '../game';

/** 'a' = enrolado, 'v' = desencapado (ou o número mortal). */
export type Val = number | 'a' | 'v';
export interface Bancada { id: number; usado: boolean; trava?: number }
export type Pend =
  | { tipo: 'alvo'; quem: string; r: number; opcoes: number[]; acao: 'cortar' | 'ficha'; val: Val[]; meus: Ponto[] }
  | { tipo: 'troca'; quem: string; de: string; meu: Ponto }
  | { tipo: 'seta'; quem: string }
  | { tipo: 'presente'; quem: string }
  | { tipo: 'leilao'; quem: string }
  | { tipo: 'carta'; quem: string }
  | { tipo: 'designar'; quem: string };

export interface Of {
  n: number;
  /** Quem joga agora. */
  vez: string;
  /** Quem abriu a vez (difere de `vez` quando o radar manda outra pessoa cortar). */
  dono: string;
  anterior: string | null;
  bancada: Bancada[];
  /** Equipamentos virados para baixo (15, 23) ou fora de jogo (13). */
  monte: number[];
  amarelos: number;
  pend: Pend[];
  /** A ação acabou; falta resolver pendências e passar a vez. */
  fechar: boolean;
  cortesDaVez: number[];
  estavel: boolean;
  prazo: number | null;
  /** Cartas de número: fila (9, 16, 36), aberta (15, 18, 23, 39), disponíveis (26) e monte. */
  linha: number[];
  seta: 'ini' | 'fim' | null;
  aberto: number | null;
  visiveis: number[];
  numeros: number[];
  maos: Record<string, number[]>;
  naMesa: { p: string; v: number } | null;
  juntosFeito: boolean;
  restr: Record<string, string>;
  comum: string | null;
  restrMonte: string[];
  trocou: boolean;
  pulos: number;
  fraco: string | null;
  revelado: boolean;
  fichasMesa: number[];
}

export type Sorte = { Die: (n: number) => number; Shuffle: <T>(a: T[]) => T[] };
type Ctx = { numPlayers: number; playOrder: string[] };

export const regra = (G: FioState): Oficial => oficial(G.of!.n);
const seq = (n: number) => Array.from({ length: n }, (_, k) => k + 1);
export const val = (f: Fio): Val => (f.t === 'e' ? 'a' : f.t === 'd' ? 'v' : f.v);
/** Valor para as regras: o número mortal da missão 11 vale como desencapado. */
export const valor = (G: FioState, f: Fio): Val => (regra(G).mortal && f.t === 'n' && f.v === G.of!.aberto ? 'v' : val(f));
export const rotulo = (v: Val) => (v === 'a' ? 'enrolado' : v === 'v' ? 'desencapado' : String(v));

const todos = (G: FioState) => G.reguas.flatMap((g, r) => g.fios.flatMap((f, i) => (f.c ? [] : [{ r, i, f, dono: g.dono }])));
export const meus = (G: FioState, p: string) => todos(G).filter((x) => x.dono === p);
export const cortados = (G: FioState, v: number) => G.reguas.reduce((s, g) => s + g.fios.filter((f) => f.c && f.t === 'n' && f.v === v).length, 0);
export const amarelosCortados = (G: FioState) => G.reguas.reduce((s, g) => s + g.fios.filter((f) => f.c && f.t === 'e').length, 0);
const restantes = (G: FioState, v: number | 'a') => (v === 'a' ? G.of!.amarelos - amarelosCortados(G) : 4 - cortados(G, v));

export function liberado(G: FioState, e: Bancada) {
  const o = regra(G);
  if (o.caixaFechada || (o.juntos === 'equipamento' && G.of!.juntosFeito)) return true;
  if (e.id === 13) return amarelosCortados(G) >= 2;
  return cortados(G, e.id) >= 2 && (e.trava === undefined || cortados(G, e.trava) >= 2);
}

/** Letras de restrição que valem para `p` agora. */
export function restricoes(G: FioState, p: string): string[] {
  const of = G.of!, o = regra(G);
  if (o.restricao === 'propria') return of.restr[p] ? [of.restr[p]] : [];
  if (o.restricao === 'capitao' || o.restricao === 'completar') return of.comum ? [of.comum] : [];
  if (o.restricao === 'secreta') return p === of.fraco && !of.revelado && of.restr[p] ? [of.restr[p]] : [];
  return [];
}
const tem = (G: FioState, p: string, letra: string) => restricoes(G, p).includes(letra);
/** Marcado com X e ainda preso (35): só depois dos enrolados. */
const preso = (G: FioState, f: Fio) => !!f.x && regra(G).marcadoX === 'travado' && amarelosCortados(G) < G.of!.amarelos;
const semAjuda = (G: FioState, p: string) => (p === G.capitao && !!(regra(G).mentiroso || regra(G).desastrado)) || tem(G, p, 'G');

export const temDetector = (G: FioState, p: string) => !G.poderUsado[p] && !regra(G).semDetector && !semAjuda(G, p)
  && !(regra(G).restricao === 'secreta' && !G.of!.revelado);
export const podeUsarEquip = (G: FioState, p: string) => !semAjuda(G, p);

/** O número `v` pode ser cortado por `p` (restrições, ordem, números abertos). */
export function declaravel(G: FioState, p: string, v: Val): boolean {
  const of = G.of!, o = regra(G);
  if (v === 'v') return false;
  if (v === 'a') return !o.armadilhas;
  if (restricoes(G, p).some((l) => RESTRICOES[l].vale && !RESTRICOES[l].vale!(v))) return false;
  if (o.ordem) {
    const k = of.linha.indexOf(v);
    if (k > 0 && of.linha.slice(0, k).some((x) => cortados(G, x) < o.ordem!)) return false;
  }
  if (o.seta && of.linha.includes(v) && v !== of.linha[of.seta === 'fim' ? of.linha.length - 1 : 0]) return false;
  if (o.juntos && !of.juntosFeito && v === of.aberto) return false;
  if (o.grade && !of.visiveis.includes(v)) return false;
  if (o.radarGuia && v !== of.aberto) return false;
  return true;
}

/** Fio do colega que `p` pode apontar. `equip`: detectores não enxergam o X. */
export function apontavel(G: FioState, p: string, r: number, i: number, equip = false): boolean {
  const g = G.reguas[r], f = g?.fios[i];
  if (!f || f.c || g.dono === p || f.vir || preso(G, f) || (equip && f.x)) return false;
  const vivos = g.fios.flatMap((x, j) => (x.c ? [] : [j]));
  if (tem(G, p, 'I') && vivos[vivos.length - 1] === i) return false;
  if (tem(G, p, 'J') && vivos[0] === i) return false;
  if (tem(G, p, 'H') && G.dicas.some((d) => d.r === r && d.i === i)) return false;
  return true;
}
const haAlvo = (G: FioState, p: string) => G.reguas.some((g, r) => g.fios.some((_, i) => apontavel(G, p, r, i)));
/** Fios meus que servem de par num corte em dupla. */
export const pares = (G: FioState, p: string) => meus(G, p).filter((x) => !x.f.vir && !preso(G, x.f) && declaravel(G, p, valor(G, x.f)));

/** Valores que `p` pode cortar sozinho. */
export function solos(G: FioState, p: string): (number | 'a')[] {
  if (tem(G, p, 'K')) return [];
  const meusFios = meus(G, p).filter((x) => !x.f.vir && !preso(G, x.f));
  const vs = [...new Set(meusFios.map((x) => valor(G, x.f)))].filter((v): v is number | 'a' => v !== 'v');
  return vs.filter((v) => {
    const k = meusFios.filter((x) => valor(G, x.f) === v).length, resta = restantes(G, v);
    return k === resta && resta % 2 === 0 && resta > 0 && declaravel(G, p, v);
  });
}
/** 38: solo que conta o fio virado (quem comanda aposta que ele é desse número). */
export function solosVirado(G: FioState, p: string): number[] {
  const m = meus(G, p);
  if (!m.some((x) => x.f.vir)) return [];
  const vs = [...new Set(m.filter((x) => !x.f.vir && x.f.t === 'n').map((x) => x.f.v))];
  return vs.filter((v) => m.filter((x) => !x.f.vir && x.f.v === v).length === restantes(G, v) - 1);
}
export function podeRevelar(G: FioState, p: string): boolean {
  const m = meus(G, p);
  return !regra(G).triplo && m.length > 0 && m.every((x) => x.f.vir || valor(G, x.f) === 'v');
}
export function podeTriplo(G: FioState, p: string): boolean {
  if (!regra(G).triplo || !todos(G).some((x) => x.f.t === 'd' || x.f.t === '?')) return false;
  // Com 4 ou 5 pode tentar sem ter nenhum.
  return Object.keys(G.poderUsado).length >= 4 || meus(G, p).some((x) => x.f.t === 'd');
}
export const podeJuntos = (G: FioState) => !!regra(G).juntos && !G.of!.juntosFeito;
const armadilhaDe = (G: FioState, p: string) => G.of!.amarelos - amarelosCortados(G) > meus(G, p).filter((x) => x.f.t === 'e').length;

export function temAcao(G: FioState, p: string): boolean {
  if (!meus(G, p).length) return false;
  const o = regra(G);
  return solos(G, p).length > 0 || podeRevelar(G, p) || podeTriplo(G, p) || podeJuntos(G)
    || (o.virado === true && solosVirado(G, p).length > 0)
    || (o.armadilhas === true && armadilhaDe(G, p))
    // 38: o par de um corte no virado é o próprio fio.
    || (pares(G, p).length > 0 && (haAlvo(G, p) || (o.virado === true && meus(G, p).some((x) => x.f.vir))));
}
/** Pode passar sem agir: restrição (32, 37), virado (38) ou só a própria armadilha (41). */
export function podePular(G: FioState, p: string): boolean {
  const o = regra(G);
  if (o.armadilhas) {
    const m = meus(G, p);
    return m.some((x) => x.f.t === 'e') && m.every((x) => x.f.t !== 'n');
  }
  // 38: com o fio virado na mão, revelar é uma aposta às cegas; passar continua valendo.
  if (o.virado && meus(G, p).some((x) => x.f.vir)) {
    return !solos(G, p).length && !solosVirado(G, p).length && !pares(G, p).length;
  }
  return (o.restricao === 'capitao' || o.restricao === 'completar' || !!o.virado) && !temAcao(G, p);
}

// ---------------- estado ----------------

const anotar = (G: FioState, p: string, txt: string) => { G.log.push({ p, txt }); if (G.log.length > 40) G.log.shift(); };
const perder = (G: FioState, motivo: string) => { G.fim = { venceu: false, motivo }; };
const dar = (G: FioState, r: number, i: number, txt: string) => { if (i < 0 || !G.dicas.some((d) => d.r === r && d.i === i && d.txt === txt)) G.dicas.push({ r, i, txt }); };
const suportes = (G: FioState, p: string) => G.reguas.flatMap((g, r) => (g.dono === p ? [r] : []));
/** Nomes de assento no log saem como {0}. */
const quem = (p: string) => `{${p}}`;

/** Texto da ficha que mostra o fio real. */
function ficha(G: FioState, r: number, i: number): string {
  const f = G.reguas[r].fios[i], o = regra(G);
  if (f.t === 'e') return 'enrolado';
  if (f.t === 'd') return 'desencapado';
  if (o.ficha === 'paridade') return f.v % 2 ? 'ímpar' : 'par';
  if (o.ficha === 'contagem') return `×${G.reguas[r].fios.filter((x) => x.t === 'n' && x.v === f.v).length}`;
  return String(f.v);
}
/** Põe a ficha de um valor no fio certo de `p` ou ao lado do suporte. */
function fichaDeValor(G: FioState, p: string, v: number, random: Sorte) {
  const certos = meus(G, p).filter((x) => x.f.t === 'n' && x.f.v === v);
  if (certos.length) { const x = random.Shuffle(certos)[0]; dar(G, x.r, x.i, String(v)); } else dar(G, suportes(G, p)[0], -1, String(v));
}

export const podeFichaInicial = (G: FioState, r: number, i: number) => {
  const f = G.reguas[r]?.fios[i];
  if (!f || f.c || f.vir || G.dicas.some((d) => d.r === r && d.i === i)) return false;
  // Quem mente pode apontar qualquer fio que não seja desencapado.
  if (regra(G).mentiroso && G.reguas[r].dono === G.capitao) return f.t !== 'd';
  return f.t === 'n';
};
/** 22: valores que o suporte não tem. */
export function ausentes(G: FioState, p: string): Val[] {
  const meusVals = new Set(meus(G, p).map((x) => val(x.f)));
  const dados = new Set(G.dicas.filter((d) => d.i < 0 && G.reguas[d.r].dono === p).map((d) => d.txt));
  return ([...seq(regra(G).azul), 'a'] as Val[]).filter((v) => !meusVals.has(v) && !dados.has(rotulo(v)));
}

export function montar(ctx: Ctx, random: Sorte, n: number): FioState {
  const o = oficial(n), np = ctx.numPlayers;
  const capitao = ctx.playOrder[random.Die(np) - 1];
  const cap = ctx.playOrder.indexOf(capitao);
  const ordem = ctx.playOrder.map((_, k) => ctx.playOrder[(cap + k) % np]);
  // 2 na mesa: dois suportes cada; 3: quem comanda tem dois.
  const reguas: Regua[] = (np === 2 ? [...ordem, ...ordem] : np === 3 ? [...ordem, capitao] : ordem).map((dono) => ({ dono, fios: [] }));

  const azuis: Fio[] = [];
  for (let v = 1; v <= o.azul; v++) for (let c = 0; c < 4; c++) azuis.push({ t: 'n', v, s: v, c: false });
  const sortear = (t: 'd' | 'e', [reais, vistos]: Cor, desvio: number) => {
    const pos = random.Shuffle(seq(Math.min(11, o.azul - 1))).slice(0, vistos);
    return { fios: random.Shuffle(pos).slice(0, reais).map((k): Fio => ({ t, v: 0, s: k + desvio, c: false })), marcas: pos.sort((a, b) => a - b) };
  };
  const corE: Cor = np === 2 && o.amarelo2 ? o.amarelo2 : o.armadilhas ? [Math.min(np, 4), Math.min(np, 4)] : o.amarelo;
  const corD: Cor = np === 2 && o.vermelho2 ? o.vermelho2 : o.vermelho;
  const am = sortear('e', corE, 0.1), vm = sortear('d', corD, 0.5);

  // Fios que não entram no embaralhamento: um por pessoa (13, 41) ou um X por suporte (35).
  let baralho = random.Shuffle(azuis);
  const separados: { r: number; fio: Fio; x?: boolean }[] = [];
  if (o.triplo) vm.fios.forEach((fio, k) => separados.push({ r: k % reguas.length, fio }));
  if (o.armadilhas) am.fios.forEach((fio, k) => separados.push({ r: (np === 5 ? k + 1 : k) % np, fio }));
  if (o.marcadoX === 'travado') reguas.forEach((_, r) => separados.push({ r, fio: baralho.pop()!, x: true }));
  if (!o.triplo) baralho = [...baralho, ...vm.fios];
  if (!o.armadilhas) baralho = [...baralho, ...am.fios];
  baralho = random.Shuffle(baralho);
  baralho.forEach((f, k) => reguas[k % reguas.length].fios.push(f));
  for (const s of separados) if (!s.x) reguas[s.r].fios.push(s.fio);

  const iCap = reguas.findIndex((g) => g.dono === capitao);
  reguas.forEach((g, r) => {
    const fora: Fio[] = [];
    if (o.marcadoX === 'qualquer') fora.push({ ...g.fios.pop()!, x: true });
    if (o.virado && r === iCap) fora.push({ ...g.fios.splice(random.Die(g.fios.length) - 1, 1)[0], vir: true });
    for (const s of separados) if (s.x && s.r === r) fora.push({ ...s.fio, x: true });
    g.fios.sort((a, b) => a.s - b.s);
    g.fios.push(...fora);
  });

  const nums = () => random.Shuffle(seq(o.azul));
  const of: Of = {
    n, vez: capitao, dono: capitao, anterior: null, bancada: [], monte: [], amarelos: am.fios.length, pend: [], fechar: false, cortesDaVez: [],
    estavel: false, prazo: null, linha: [], seta: null, aberto: null, visiveis: [], numeros: [], maos: {}, naMesa: null, juntosFeito: false,
    restr: {}, comum: null, restrMonte: [], trocou: false, pulos: 0, fraco: null, revelado: false, fichasMesa: [],
  };

  if (o.ordem) of.linha = nums().slice(0, 3);
  if (o.seta) of.linha = nums().slice(0, 5);
  if (o.mortal || o.juntos) of.aberto = random.Die(12);
  if (o.caixaFechada) { of.numeros = nums(); of.aberto = of.numeros.shift()!; }
  if (o.radarGuia) of.numeros = nums();
  if (o.grade) of.visiveis = seq(12);
  if (o.juntos === 'numeros') of.numeros = random.Shuffle(seq(12).filter((v) => v !== of.aberto)).slice(0, 8);
  if (o.palpite) {
    const monte = nums();
    for (const p of ordem) of.maos[p] = monte.splice(0, p === ordem[np - 1] ? 3 : 2);
    of.numeros = monte;
  }
  if (o.restricao === 'capitao' || o.restricao === 'completar') {
    const baralhoR = random.Shuffle(Object.keys(RESTRICOES));
    of.comum = baralhoR.shift()!;
    of.restrMonte = baralhoR;
  }
  if (o.restricao === 'secreta') {
    const letras = random.Shuffle(['A', 'B', 'C', 'D', 'E']);
    ctx.playOrder.forEach((p, k) => { of.restr[p] = letras[k]; });
    of.fraco = ctx.playOrder[random.Die(np) - 1];
  }

  // Bancada: tantos quanto jogadores, sem cartas que nunca abririam.
  const pool = random.Shuffle(seq(13).filter((id) => !o.fora?.includes(id) && !(o.mortal && id === of.aberto)
    && (id === 13 ? n >= 9 && of.amarelos >= 2 : id <= o.azul)));
  const cartas = (ids: number[]) => ids.sort((a, b) => a - b).map((id): Bancada => ({ id, usado: false }));
  if (o.radarGuia) of.bancada = [];
  else if (o.juntos === 'equipamento') of.monte = pool.slice(0, 7);
  else if (o.caixaFechada) of.monte = pool.slice(0, np);
  else if (n > 2 && !o.semEquip) {
    of.bancada = cartas(pool.slice(0, np));
    of.monte = pool.slice(np);
    if (o.trancado) { const t = nums(); of.bancada.forEach((b, k) => { b.trava = t[k]; }); }
  }

  const G: FioState = {
    missao: 100 + n,
    fase: 'dica',
    capitao,
    reguas,
    dicas: [],
    devem: Object.fromEntries(ctx.playOrder.map((p) => {
      const mudo = o.semFichaInicial || (p === capitao && (o.capitaoSemFicha === 'sempre' || (o.capitaoSemFicha === 'dois' && np === 2)));
      return [p, mudo ? 0 : o.negativas ? 2 : o.mentiroso && p === capitao ? 2 : o.restricao === 'propria' ? 2 : 1];
    })),
    segredos: Object.fromEntries(ctx.playOrder.map((p) => [p, []])),
    marcas: { d: vm.marcas, e: o.armadilhas ? [] : am.marcas },
    equipamentos: [],
    poderUsado: Object.fromEntries(ctx.playOrder.map((p) => [p, false])),
    curto: 0,
    limite: Math.min(np, 5),
    turnos: null,
    mestre: null,
    ultimo: null,
    duplo: false,
    luva: false,
    log: [],
    fim: o.min && np < o.min ? { venceu: false, motivo: `Esta missão precisa de ${o.min} ou mais na mesa.` } : null,
    of,
  };
  if (o.armadilhas) G.curto = G.limite - 1;

  if (o.fichaSorteada) {
    for (const p of ordem) {
      if (G.devem[p] > 0) fichaDeValor(G, p, random.Die(o.azul), random);
      G.devem[p] = 0;
    }
  }
  if (!G.fim) seguirPreparo(G, ctx, random);
  return G;
}

// ---------------- preparação ----------------

/** Quem ainda deve algo antes do primeiro corte, na ordem a partir de quem comanda. */
function proximoNaPreparacao(G: FioState, ctx: Ctx): string | null {
  const cap = ctx.playOrder.indexOf(G.capitao);
  const ordem = ctx.playOrder.map((_, k) => ctx.playOrder[(cap + k) % ctx.numPlayers]);
  // 31: todas as restrições são escolhidas antes da primeira ficha.
  if (regra(G).restricao === 'propria') {
    const falta = ordem.find((p) => !G.of!.restr[p]);
    if (falta) return falta;
  }
  for (const p of ordem) {
    // Sem opção de ficha (tudo na mão), dispensa.
    if (G.devem[p] > 0 && !opcoesPreparo(G, p)) G.devem[p] = 0;
    if (G.devem[p] > 0) return p;
  }
  return null;
}
function opcoesPreparo(G: FioState, p: string): boolean {
  const o = regra(G);
  if (o.restricao === 'propria' && !G.of!.restr[p]) return true;
  if (o.negativas) return ausentes(G, p).length > 0;
  return meus(G, p).some((x) => podeFichaInicial(G, x.r, x.i));
}
export function seguirPreparo(G: FioState, ctx: Ctx, random: Sorte) {
  if (G.fim) return;
  const p = proximoNaPreparacao(G, ctx);
  if (p !== null) { G.of!.vez = p; G.of!.dono = p; return; }
  G.fase = 'jogo';
  if (regra(G).seta) { G.of!.pend.push({ tipo: 'seta', quem: G.capitao }); G.of!.vez = G.capitao; }
  const rl = regra(G).relogio;
  if (rl) {
    G.of!.prazo = Date.now() + rl[ctx.numPlayers === 2 ? 0 : 1] * 60000;
    G.of!.vez = '';
    G.of!.dono = '';
    return;
  }
  comecarVez(G, ctx, random, G.capitao, true);
}

// ---------------- vez ----------------

const depoisDe = (ctx: Ctx, p: string, passos = 1) => ctx.playOrder[(ctx.playOrder.indexOf(p) + passos + ctx.numPlayers) % ctx.numPlayers];

/** Cartas na mão do palpite: descarta números completos e repõe quem ficou com uma só. */
function arrumarMaos(G: FioState, ctx: Ctx) {
  const of = G.of!, falta = (v: number) => cortados(G, v) < 4;
  const vivos = seq(12).filter(falta);
  for (const p of ctx.playOrder) {
    of.maos[p] = of.maos[p].filter(falta);
    while (of.maos[p].length === 1 && vivos.length > 1 && of.numeros.length) {
      const v = of.numeros.shift()!;
      if (falta(v)) of.maos[p].push(v);
    }
    if (vivos.length <= 1) of.maos[p] = [];
  }
}

function radar(G: FioState, p: string, v: number, semCapitao: boolean) {
  const resp = G.reguas.flatMap((g) => (semCapitao && g.dono === G.capitao ? [] : [`${quem(g.dono)} ${g.fios.some((f) => !f.c && !f.x && f.t === 'n' && f.v === v) ? 'sim' : 'não'}`]));
  anotar(G, p, `Radar do ${v}: ${resp.join(', ')}`);
}

/** Prepara a vez de `p`. Devolve falso se a pessoa não tem o que fazer. */
function comecarVez(G: FioState, ctx: Ctx, random: Sorte, p: string, primeira = false): boolean {
  const of = G.of!, o = regra(G);
  if (!meus(G, p).length) return primeira ? passarVez(G, ctx, random, p) : false;
  if (o.grade && !of.visiveis.some((v) => restantes(G, v) > 0)) of.visiveis = seq(12).filter((v) => restantes(G, v) > 0);
  of.vez = p;
  of.dono = p;
  of.trocou = false;
  if (o.radarGuia && !podeRevelar(G, p)) {
    if (!of.numeros.length) of.numeros = random.Shuffle(seq(12).filter((v) => restantes(G, v) > 0));
    of.aberto = of.numeros.shift()!;
    radar(G, p, of.aberto, false);
    of.pend.push({ tipo: 'designar', quem: p });
    return true;
  }
  if (o.restricao === 'propria' && of.restr[p] && !temAcao(G, p)) {
    delete of.restr[p];
    anotar(G, p, '{p} não conseguiu cumprir a restrição e ficou livre dela');
  }
  if (o.restricao === 'secreta' && !of.revelado && p === of.fraco && !temAcao(G, p)) {
    revelarElo(G);
    G.curto += 2;
    anotar(G, p, '{p} era o elo fraco e travou: o medidor anda 2');
    if (G.curto >= G.limite) { perder(G, 'O medidor estourou.'); return true; }
  }
  // 41: se ninguém mais pode agir, passar não resolve.
  if (!temAcao(G, p) && (!podePular(G, p) || (o.armadilhas && !ctx.playOrder.some((q) => temAcao(G, q))))) {
    if (o.ordem) { perder(G, `${quem(p)} não tem como cortar fora de ordem: a bomba explodiu.`); return true; }
    return primeira ? passarVez(G, ctx, random, p) : false;
  }
  if (o.palpite) {
    let q = depoisDe(ctx, p, -1);
    while (q !== p && !of.maos[q]?.length) q = depoisDe(ctx, q, -1);
    if (q !== p) of.pend.push({ tipo: 'carta', quem: q });
  }
  return true;
}

/** Passa a vez a partir de `de`. */
export function passarVez(G: FioState, ctx: Ctx, random: Sorte, de: string): boolean {
  const of = G.of!, o = regra(G);
  if (!todos(G).length) { G.fim = { venceu: true, motivo: 'Bomba desarmada! A turma venceu.' }; return true; }
  if (o.relogio) {
    of.anterior = de;
    of.vez = '';
    of.dono = '';
    if (!ctx.playOrder.some((p) => temAcao(G, p))) perder(G, 'O painel travou: ninguém tem jogada possível.');
    return true;
  }
  let q = de;
  for (let k = 0; k < ctx.numPlayers; k++) {
    q = depoisDe(ctx, q);
    // Fim de rodada: antes da vez de quem comanda.
    if (q === G.capitao && o.juntos && !of.juntosFeito) {
      if (o.juntos === 'equipamento') of.monte.shift(); else of.numeros.shift();
    }
    if (comecarVez(G, ctx, random, q)) return true;
  }
  // 26: os números que sobraram não servem a ninguém; desviram todos.
  const vivos = seq(12).filter((v) => cortados(G, v) < 4);
  if (o.grade && of.visiveis.length < vivos.length) {
    of.visiveis = vivos;
    return passarVez(G, ctx, random, de);
  }
  perder(G, 'O painel travou: ninguém tem jogada possível.');
  return true;
}

function revelarElo(G: FioState) {
  G.of!.revelado = true;
  G.of!.restr = {};
}

/** Depois de qualquer corte: gatilhos das cartas de número, fichas e restrições. */
function aposCorte(G: FioState, ctx: Ctx, random: Sorte, completos: number[], amarelosAntes: number, autor: string) {
  const of = G.of!, o = regra(G);
  if (o.caixaFechada) {
    while (of.aberto !== null && restantes(G, of.aberto) === 0) {
      const id = of.monte.shift();
      if (id !== undefined) of.bancada.push({ id, usado: false });
      // Números que já saíram inteiros são trocados sem prêmio.
      let prox = of.numeros.shift();
      while (prox !== undefined && restantes(G, prox) === 0) prox = of.numeros.shift();
      of.aberto = prox ?? null;
    }
  }
  if ((o.negativas || o.leilao) && amarelosAntes < 2 && amarelosCortados(G) >= 2) {
    const cap = ctx.playOrder.indexOf(G.capitao);
    const ordem = ctx.playOrder.map((_, k) => ctx.playOrder[(cap + k) % ctx.numPlayers]);
    if (o.leilao) of.fichasMesa = ordem.map(() => random.Die(o.azul));
    for (const p of ordem) of.pend.push({ tipo: o.leilao ? 'leilao' : 'presente', quem: p });
  }
  if (o.seta) {
    const antes = of.linha.length;
    const ponta = () => of.linha[of.seta === 'fim' ? of.linha.length - 1 : 0];
    while (of.linha.length && cortados(G, ponta()) >= 2) of.linha.splice(of.seta === 'fim' ? of.linha.length - 1 : 0, 1);
    if (of.linha.length && of.linha.length < antes) of.pend.push({ tipo: 'seta', quem: autor });
  }
  if (o.grade) of.visiveis = of.visiveis.filter((v) => restantes(G, v) > 0);
  if (o.restricao === 'completar' && completos.length) {
    for (let k = 0; k < completos.length; k++) of.comum = of.restrMonte.shift() ?? null;
  }
  if (!todos(G).length) G.fim = { venceu: true, motivo: 'Bomba desarmada! A turma venceu.' };
}

/** Corta os fios apontados e dispara os gatilhos. */
function cortarFios(G: FioState, ctx: Ctx, random: Sorte, pontos: Ponto[], autor: string) {
  const amarelosAntes = amarelosCortados(G);
  const fios = pontos.map((p) => G.reguas[p.r].fios[p.i]);
  const nums = [...new Set(fios.filter((f) => f.t === 'n').map((f) => f.v))];
  const jaCompletos = nums.filter((v) => restantes(G, v) === 0);
  for (const f of fios) f.c = true;
  G.of!.cortesDaVez.push(...nums);
  G.of!.pulos = 0;
  aposCorte(G, ctx, random, nums.filter((v) => restantes(G, v) === 0 && !jaCompletos.includes(v)), amarelosAntes, autor);
}

/** Fecha a ação: espera as pendências e passa a vez. */
function seguir(G: FioState, ctx: Ctx, random: Sorte) {
  const of = G.of!, o = regra(G);
  if (G.fim || of.pend.length || !of.fechar) return;
  of.fechar = false;
  of.estavel = false;
  if (o.palpite) {
    if (of.naMesa) {
      if (of.cortesDaVez.includes(of.naMesa.v)) {
        G.curto++;
        anotar(G, of.dono, `O palpite era ${of.naMesa.v}: o medidor anda`);
        if (G.curto >= G.limite) return perder(G, 'O medidor estourou.');
      } else anotar(G, of.dono, `O palpite era ${of.naMesa.v}`);
      of.maos[of.dono].push(of.naMesa.v);
      of.naMesa = null;
    }
    arrumarMaos(G, ctx);
  }
  of.cortesDaVez = [];
  passarVez(G, ctx, random, of.dono);
}

/** Um erro anda o medidor. Devolve verdadeiro se explodiu. */
function errar(G: FioState, passos: number) {
  G.curto += passos;
  if (G.curto < G.limite) return false;
  perder(G, 'O medidor estourou.');
  return true;
}

// ---------------- jogadas ----------------

const inteiro = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const ponto = (G: FioState, x: unknown): Ponto | null => {
  const p = x as Ponto | null;
  return p && inteiro(p.r) && inteiro(p.i) && G.reguas[p.r]?.fios[p.i] ? { r: p.r, i: p.i } : null;
};
const distintos = (ps: Ponto[]) => new Set(ps.map((p) => `${p.r}:${p.i}`)).size === ps.length;

export interface Corte {
  /** Fios apontados (mesmo suporte). */
  alvos: Ponto[];
  /** Um par meu por valor declarado (dois com o Raio X ou Y). */
  meus: Ponto[];
  /** 'duplo' (habilidade) ou a carta 3 / 5. */
  detector?: 'duplo' | 3 | 5 | null;
}

const carta = (G: FioState, id: number) => G.of!.bancada.find((b) => b.id === id && !b.usado && liberado(G, b));

function cortar(G: FioState, ctx: Ctx, random: Sorte, eu: string, c: Corte): boolean {
  const of = G.of!, o = regra(G);
  if (!c || !Array.isArray(c.alvos) || !Array.isArray(c.meus)) return false;
  const alvos = c.alvos.map((a) => ponto(G, a)), mios = c.meus.map((a) => ponto(G, a));
  if (!alvos.length || !mios.length || mios.length > 2 || alvos.some((a) => !a) || mios.some((a) => !a)) return false;
  const A = alvos as Ponto[], M = mios as Ponto[], r = A[0].r;
  if (!distintos(A) || !distintos(M) || A.some((a) => a.r !== r)) return false;
  const fiosMeus = M.map((m) => G.reguas[m.r].fios[m.i]);
  if (M.some((m, k) => G.reguas[m.r].dono !== eu || !pares(G, eu).some((x) => x.r === m.r && x.i === m.i) || fiosMeus[k].c)) return false;
  const vals = fiosMeus.map((f) => valor(G, f));
  if (M.length === 2 && (vals[0] === vals[1] || !carta(G, 10) || !podeUsarEquip(G, eu))) return false;

  // 38: quem comanda aponta o próprio fio virado.
  if (o.virado && G.reguas[r].dono === eu) {
    const f = G.reguas[r].fios[A[0].i];
    if (A.length !== 1 || !f.vir || f.c || c.detector || M.length !== 1) return false;
    if (val(f) !== vals[0]) { perder(G, 'O fio virado não era esse: a bomba explodiu.'); return true; }
    anotar(G, eu, `{p} acertou o fio virado: ${rotulo(vals[0])}`);
    of.fechar = true;
    cortarFios(G, ctx, random, [A[0], M[0]], eu);
    return true;
  }

  const det = c.detector ?? null;
  const qtd = det === 'duplo' ? 2 : det === 3 ? 3 : null;
  if (det === null && A.length !== 1) return false;
  if (det !== null) {
    if (vals.includes('a')) return false;
    if (det === 'duplo' ? !temDetector(G, eu) : (det !== 3 && det !== 5) || !carta(G, det) || !podeUsarEquip(G, eu)) return false;
    const vivos = G.reguas[r].fios.flatMap((_, i) => (apontavel(G, eu, r, i, true) ? [i] : []));
    // Suporte com menos fios que o detector pede: aponta todos.
    if (qtd !== null && A.length !== Math.min(qtd, vivos.length)) return false;
    if (det === 5 && A.length !== vivos.length) return false;
  }
  if (A.some((a) => !apontavel(G, eu, a.r, a.i, det !== null))) return false;

  if (det === 'duplo') G.poderUsado[eu] = true;
  else if (det !== null) carta(G, det)!.usado = true;
  if (M.length === 2) carta(G, 10)!.usado = true;

  if (o.grade) of.visiveis = of.visiveis.filter((v) => !vals.includes(v));
  const dono = G.reguas[r].dono;
  const falado = vals.map(rotulo).join(' ou ');
  const certos = A.filter((a) => vals.includes(valor(G, G.reguas[r].fios[a.i])));
  G.ultimo = typeof vals[0] === 'number' ? vals[0] : null;
  of.fechar = true;
  if (certos.length) {
    anotar(G, eu, `{p} cortou ${falado} com ${quem(dono)}`);
    if (certos.length > 1) of.pend.push({ tipo: 'alvo', quem: dono, r, opcoes: certos.map((a) => a.i), acao: 'cortar', val: vals, meus: M });
    else cortarFios(G, ctx, random, [certos[0], M[vals.indexOf(valor(G, G.reguas[r].fios[certos[0].i]))]], eu);
    return true;
  }

  // Erro.
  const estavel = of.estavel;
  anotar(G, eu, `{p} errou: não era ${falado} em ${quem(dono)}`);
  const seguros = A.filter((a) => valor(G, G.reguas[r].fios[a.i]) !== 'v');
  if (!seguros.length && !estavel) {
    const a = A[0];
    G.reguas[r].fios[a.i].c = true;
    perder(G, 'Um fio desencapado foi cortado: a bomba explodiu.');
    return true;
  }
  if (!estavel && eu === G.capitao && (o.novato || o.desastrado)) {
    perder(G, `${quem(eu)} errou um corte em dupla: a bomba explodiu.`);
    return true;
  }
  if (!estavel && errar(G, tem(G, eu, 'L') ? 2 : 1)) return true;
  if (!seguros.length) return true;
  if (tem(G, eu, 'H')) return true;
  if (o.mentiroso && dono === G.capitao) {
    // A ficha de quem mente repete o que foi dito, que é falso.
    if (seguros.length === 1) dar(G, r, seguros[0].i, `≠${falado}`);
    else of.pend.push({ tipo: 'alvo', quem: dono, r, opcoes: seguros.map((a) => a.i), acao: 'ficha', val: vals, meus: M });
    return true;
  }
  if (seguros.length === 1) dar(G, r, seguros[0].i, ficha(G, r, seguros[0].i));
  else of.pend.push({ tipo: 'alvo', quem: dono, r, opcoes: seguros.map((a) => a.i), acao: 'ficha', val: vals, meus: M });
  return true;
}

/** Ação principal de quem está na vez. */
function acaoDaVez(G: FioState, ctx: Ctx, random: Sorte, eu: string, acao: string, a: unknown): boolean {
  const of = G.of!, o = regra(G);
  if (acao === 'cortar') return cortar(G, ctx, random, eu, a as Corte);

  if (acao === 'sozinho') {
    const v = a as number | 'a';
    const normal = solos(G, eu).includes(v);
    const virado = !normal && o.virado && solosVirado(G, eu).includes(v as number);
    if (!normal && !virado) return false;
    const pontos = meus(G, eu).filter((x) => (virado && x.f.vir) || (!x.f.vir && !preso(G, x.f) && valor(G, x.f) === v));
    if (virado && pontos.some((x) => x.f.vir && val(x.f) !== v)) { perder(G, 'O fio virado não era esse: a bomba explodiu.'); return true; }
    G.ultimo = typeof v === 'number' ? v : null;
    anotar(G, eu, `{p} cortou sozinho: ${rotulo(v)}`);
    if (o.grade) of.visiveis = of.visiveis.filter((x) => x !== v);
    of.fechar = true;
    cortarFios(G, ctx, random, pontos, eu);
    return true;
  }

  if (acao === 'revelar') {
    if (!podeRevelar(G, eu)) return false;
    const m = meus(G, eu);
    if (m.some((x) => x.f.vir && valor(G, x.f) !== 'v')) { perder(G, 'O fio virado não era desencapado: a bomba explodiu.'); return true; }
    anotar(G, eu, '{p} revelou os fios perigosos');
    of.fechar = true;
    cortarFios(G, ctx, random, m, eu);
    return true;
  }

  if (acao === 'vermelhos' || acao === 'juntos') {
    if (acao === 'vermelhos' ? !podeTriplo(G, eu) : !podeJuntos(G)) return false;
    if (!Array.isArray(a)) return false;
    const pontos = a.map((x) => ponto(G, x));
    const alvo = acao === 'vermelhos' ? todos(G).filter((x) => x.f.t === 'd').length : 4;
    if (pontos.length !== alvo || pontos.some((p) => !p || G.reguas[p.r].fios[p.i].c) || !distintos(pontos as Ponto[])) return false;
    const P = pontos as Ponto[];
    const certo = P.every((p) => { const f = G.reguas[p.r].fios[p.i]; return acao === 'vermelhos' ? f.t === 'd' : f.t === 'n' && f.v === of.aberto; });
    if (!certo) { perder(G, 'Identificação errada: a bomba explodiu.'); return true; }
    anotar(G, eu, acao === 'vermelhos' ? '{p} cortou os desencapados juntos' : `{p} identificou os quatro ${of.aberto}`);
    of.fechar = true;
    if (acao === 'juntos') of.juntosFeito = true;
    cortarFios(G, ctx, random, P, eu);
    if (acao === 'juntos' && !G.fim) {
      if (o.juntos === 'equipamento') { of.bancada = of.monte.sort((x, y) => x - y).map((id) => ({ id, usado: false })); of.monte = []; }
      else {
        // As cartas que sobraram viram fichas, distribuídas a partir de quem comanda.
        of.numeros.forEach((v, k) => {
          const p = depoisDe(ctx, G.capitao, k);
          if (meus(G, p).some((x) => x.f.t === 'n' && x.f.v === v)) fichaDeValor(G, p, v, random);
        });
        of.numeros = [];
      }
    }
    return true;
  }

  if (acao === 'armadilha') {
    const p = ponto(G, a);
    if (!o.armadilhas || !p || G.reguas[p.r].dono === eu || G.reguas[p.r].fios[p.i].c) return false;
    const f = G.reguas[p.r].fios[p.i], dono = G.reguas[p.r].dono;
    if (f.t === 'd') { f.c = true; perder(G, 'Era um desencapado: a bomba explodiu.'); return true; }
    of.fechar = true;
    if (f.t === 'e') {
      anotar(G, eu, `{p} achou a armadilha de ${quem(dono)}`);
      G.curto--;
      cortarFios(G, ctx, random, [p], eu);
    } else {
      anotar(G, eu, `{p} não achou armadilha em ${quem(dono)}`);
      if (!errar(G, 1)) dar(G, p.r, p.i, ficha(G, p.r, p.i));
    }
    return true;
  }

  if (acao === 'pular') {
    if (!podePular(G, eu)) return false;
    anotar(G, eu, '{p} não pôde jogar e passou');
    of.fechar = true;
    if (o.virado) errar(G, 1);
    if (o.restricao === 'completar') {
      const comFios = ctx.playOrder.filter((p) => meus(G, p).length).length;
      if (++of.pulos >= comFios) {
        of.pulos = 0;
        of.comum = of.restrMonte.shift() ?? null;
        anotar(G, eu, 'Rodada inteira travada: o medidor anda e a restrição muda');
        errar(G, 1);
      }
    }
    return true;
  }
  return false;
}

/** Usa uma carta da bancada que não é parte de um corte. */
function usar(G: FioState, ctx: Ctx, random: Sorte, eu: string, id: number, a: unknown, b: unknown): boolean {
  const of = G.of!, o = regra(G), c = carta(G, id);
  if (!c || !podeUsarEquip(G, eu) || [3, 5, 10].includes(id)) return false;
  if ((id === 9 || id === 11) && eu !== of.vez) return false;
  if (id === 1 || id === 12) {
    const p = ponto(G, a);
    if (!p || G.reguas[p.r].dono !== eu) return false;
    const x = G.reguas[p.r].fios[p.i], y = G.reguas[p.r].fios[p.i + 1];
    if (!y || (x.c && y.c) || x.vir || y.vir || x.x || y.x || (val(x) === val(y)) !== (id === 12)) return false;
    dar(G, p.r, p.i, id === 12 ? '=→' : '≠→');
  } else if (id === 2) {
    const p = ponto(G, a);
    const outro = b as string;
    const semTroca = (q: string) => q === G.capitao && !!o.desastrado;
    if (!p || G.reguas[p.r].dono !== eu || outro === eu || !ctx.playOrder.includes(outro) || semTroca(outro)) return false;
    const f = G.reguas[p.r].fios[p.i];
    if (f.c || f.x || f.vir || !meus(G, outro).some((x) => !x.f.x && !x.f.vir)) return false;
    of.pend.push({ tipo: 'troca', quem: outro, de: eu, meu: p });
  } else if (id === 4) {
    const p = ponto(G, a);
    if (!p || G.reguas[p.r].dono !== eu) return false;
    const f = G.reguas[p.r].fios[p.i];
    // Com fichas de quantidade, vale até num fio já cortado.
    if (f.t !== 'n' || f.vir || f.x || (f.c && o.ficha !== 'contagem') || G.dicas.some((d) => d.r === p.r && d.i === p.i)) return false;
    dar(G, p.r, p.i, o.mentiroso && eu === G.capitao ? `≠${f.v % o.azul + 1}` : ficha(G, p.r, p.i));
  } else if (id === 6) {
    if (G.curto <= G.limite - 5) return false;
    G.curto--;
  } else if (id === 7) {
    const ps = Array.isArray(a) ? a as string[] : [];
    if (!ps.length || ps.length > 2 || new Set(ps).size !== ps.length || ps.some((p) => !ctx.playOrder.includes(p) || !G.poderUsado[p])) return false;
    for (const p of ps) G.poderUsado[p] = false;
  } else if (id === 8) {
    if (!inteiro(a) || a < 1 || a > 12) return false;
    radar(G, eu, a, !!o.desastrado);
  } else if (id === 9) {
    if (of.estavel) return false;
    if (o.novato && eu === G.capitao) return false;
    of.estavel = true;
  } else if (id === 11) {
    const p = a as string;
    if (p === eu || !ctx.playOrder.includes(p) || !meus(G, p).length || !temAcao(G, p)) return false;
    c.usado = true;
    anotar(G, eu, `{p} tomou um cafezinho e passou a vez a ${quem(p)}`);
    of.cortesDaVez = [];
    if (of.naMesa) { of.maos[eu].push(of.naMesa.v); of.naMesa = null; }
    of.estavel = false;
    comecarVez(G, ctx, random, p);
    return true;
  } else if (id === 13) {
    const novas = of.monte.filter((x) => x !== 13).slice(0, 2);
    if (!novas.length) return false;
    of.monte = of.monte.filter((x) => !novas.includes(x));
    of.bancada.push(...novas.map((x) => ({ id: x, usado: false })));
  } else return false;
  of.bancada.find((x) => x.id === id)!.usado = true;
  anotar(G, eu, `{p} usou: ${CARTAS[id].nome}`);
  return true;
}

/** Troca os fios de lugar e refaz a ordem, levando as fichas junto. */
function trocar(G: FioState, a: Ponto, b: Ponto) {
  const marcas = G.dicas.map((d) => ({ d, f: d.i < 0 ? null : G.reguas[d.r].fios[d.i] }));
  const fa = G.reguas[a.r].fios[a.i], fb = G.reguas[b.r].fios[b.i];
  G.reguas[a.r].fios.splice(a.i, 1);
  G.reguas[b.r].fios.splice(b.i, 1);
  const por = (r: number, f: Fio) => {
    const g = G.reguas[r].fios;
    let k = g.findIndex((x) => x.x || x.vir || x.s > f.s);
    if (k < 0) k = g.length;
    g.splice(k, 0, f);
  };
  por(a.r, fb);
  por(b.r, fa);
  G.dicas = marcas.flatMap(({ d, f }) => {
    if (!f) return [d];
    // Setas de "igual/diferente" perdem o vizinho.
    if (d.txt.endsWith('→') && (d.r === a.r || d.r === b.r)) return [];
    if (regra(G).negativas && (f === fa || f === fb)) return [];
    const r = G.reguas.findIndex((g) => g.fios.includes(f));
    return [{ r, i: G.reguas[r].fios.indexOf(f), txt: d.txt }];
  });
}

/** Resolve a primeira pendência. */
function escolher(G: FioState, ctx: Ctx, random: Sorte, eu: string, a: unknown): boolean {
  const of = G.of!, o = regra(G), p = of.pend[0];
  if (!p || p.quem !== eu) return false;
  if (p.tipo === 'alvo') {
    if (!p.opcoes.includes(a as number)) return false;
    of.pend.shift();
    const i = a as number;
    if (p.acao === 'ficha') dar(G, p.r, i, o.mentiroso && eu === G.capitao ? `≠${p.val.map(rotulo).join(' ou ')}` : ficha(G, p.r, i));
    else cortarFios(G, ctx, random, [{ r: p.r, i }, p.meus[p.val.indexOf(valor(G, G.reguas[p.r].fios[i]))]], of.vez);
  } else if (p.tipo === 'troca') {
    const meu = ponto(G, a);
    if (!meu || G.reguas[meu.r].dono !== eu) return false;
    const f = G.reguas[meu.r].fios[meu.i];
    if (f.c || f.x || f.vir) return false;
    of.pend.shift();
    trocar(G, p.meu, meu);
    anotar(G, p.de, `{p} trocou um fio com ${quem(eu)}`);
  } else if (p.tipo === 'seta') {
    if (a !== 'ini' && a !== 'fim') return false;
    of.pend.shift();
    of.seta = a;
    // Na nova ponta pode já haver 2 cortados.
    const i = () => (of.seta === 'fim' ? of.linha.length - 1 : 0);
    while (of.linha.length && cortados(G, of.linha[i()]) >= 2) of.linha.splice(i(), 1);
  } else if (p.tipo === 'presente') {
    const v = a as number;
    if (!inteiro(v) || v < 1 || v > o.azul) return false;
    of.pend.shift();
    fichaDeValor(G, depoisDe(ctx, eu), v, random);
  } else if (p.tipo === 'leilao') {
    const k = a as number;
    if (!inteiro(k) || k >= of.fichasMesa.length) return false;
    of.pend.shift();
    fichaDeValor(G, eu, of.fichasMesa.splice(k, 1)[0], random);
  } else if (p.tipo === 'carta') {
    const v = a as number;
    if (!of.maos[eu]?.includes(v)) return false;
    of.pend.shift();
    of.maos[eu].splice(of.maos[eu].indexOf(v), 1);
    of.naMesa = { p: eu, v };
  } else {
    const q = a as string;
    const v = of.aberto!;
    if (typeof q !== 'string' || !ctx.playOrder.includes(q) || !meus(G, q).some((x) => x.f.t === 'n' && x.f.v === v)) return false;
    of.pend.shift();
    of.vez = q;
    anotar(G, eu, `{p} mandou ${quem(q)} cortar o ${v}`);
    if (!temAcao(G, q)) { perder(G, `${quem(q)} não tem como cortar o ${v}: a bomba explodiu.`); return true; }
  }
  return true;
}

/** Ponto de entrada de todas as jogadas da campanha oficial. */
export function jogada(G: FioState, ctx: Ctx, random: Sorte, eu: string, acao: unknown, a?: unknown, b?: unknown, c?: unknown): boolean {
  const of = G.of!, o = regra(G);
  if (G.fim || !ctx.playOrder.includes(eu)) return false;
  if (of.prazo !== null && Date.now() > of.prazo) { perder(G, 'O tempo acabou: a bomba explodiu.'); return true; }

  if (G.fase === 'dica') {
    if (eu !== of.vez) return false;
    if (o.restricao === 'propria' && !of.restr[eu]) {
      const l = a as string;
      if (acao !== 'restricao' || !['A', 'B', 'C', 'D', 'E'].includes(l) || Object.values(of.restr).includes(l)) return false;
      of.restr[eu] = l;
      G.devem[eu]--;
    } else if (o.negativas) {
      if (acao !== 'negar' || !ausentes(G, eu).includes(a as Val)) return false;
      const meusS = suportes(G, eu);
      dar(G, meusS[(2 - G.devem[eu]) % meusS.length], -1, rotulo(a as Val));
      G.devem[eu]--;
    } else {
      const p = ponto(G, a);
      if (acao !== 'dica' || !p || G.reguas[p.r].dono !== eu || !podeFichaInicial(G, p.r, p.i)) return false;
      if (o.mentiroso && eu === G.capitao) {
        // Ficha falsa: o valor escolhido precisa ser diferente do fio.
        const f = G.reguas[p.r].fios[p.i];
        if (!inteiro(b) || b < 1 || b > o.azul || (f.t === 'n' && f.v === b)) return false;
        dar(G, p.r, p.i, `≠${b}`);
      } else dar(G, p.r, p.i, ficha(G, p.r, p.i));
      G.devem[eu]--;
    }
    anotar(G, eu, '{p} preparou a ficha');
    seguirPreparo(G, ctx, random);
    return true;
  }

  if (acao === 'falou') {
    if (!o.calado) return false;
    anotar(G, eu, '{p} falou um número: o medidor anda');
    errar(G, 1);
    return true;
  }
  if (acao === 'escolher') {
    if (!escolher(G, ctx, random, eu, a)) return false;
    seguir(G, ctx, random);
    return true;
  }
  if (of.pend.length) return false;

  if (acao === 'vez') {
    if (!o.relogio || of.vez !== '') return false;
    const outros = ctx.playOrder.filter((p) => p !== eu && meus(G, p).length);
    if (!meus(G, eu).length || (of.anterior === eu && ctx.numPlayers > 2 && outros.length > 0) || !temAcao(G, eu)) return false;
    of.vez = eu;
    of.dono = eu;
    return true;
  }
  if (acao === 'trocar') {
    if (o.restricao !== 'capitao' || eu !== G.capitao || of.trocou || of.vez === '') return false;
    // A carta trocada sai do jogo: acabou o monte, acabam as restrições.
    of.comum = of.restrMonte.shift() ?? null;
    of.trocou = true;
    anotar(G, eu, '{p} trocou a restrição');
    return true;
  }
  if (acao === 'usar') {
    if (!usar(G, ctx, random, eu, a as number, b, c)) return false;
    seguir(G, ctx, random);
    return true;
  }
  if (eu !== of.vez) return false;
  if (acao === 'acusar') {
    const q = a as string, l = b as string;
    if (o.restricao !== 'secreta' || of.revelado || eu === of.fraco || !ctx.playOrder.includes(q) || q === eu || !Object.hasOwn(RESTRICOES, l)) return false;
    if (of.trocou) return false;
    of.trocou = true;
    if (q === of.fraco && of.restr[q] === l) { revelarElo(G); anotar(G, eu, `{p} descobriu o elo fraco: ${quem(q)}`); }
    else { anotar(G, eu, `{p} acusou ${quem(q)} e errou`); errar(G, 1); }
    return true;
  }
  if (!acaoDaVez(G, ctx, random, eu, acao as string, a)) return false;
  seguir(G, ctx, random);
  return true;
}

/** O que cada um enxerga. */
export function vista(G: FioState, playerID: string | null | undefined): FioState {
  if (G.fim) return G;
  const of = G.of!, o = regra(G);
  const escondido = (f: Fio): Fio => ({ t: '?', v: 0, s: 0, c: false, ...(f.x && { x: true }), ...(f.vir && { vir: true }) });
  const meu = <T,>(x: Record<string, T>) => (playerID != null && playerID in x ? { [playerID]: x[playerID] } : {});
  return {
    ...G,
    segredos: {},
    reguas: G.reguas.map((g) => ({
      dono: g.dono,
      // O fio virado aparece para todos menos para quem o segura.
      fios: g.fios.map((f) => (f.c || (f.vir ? g.dono !== playerID && playerID != null : g.dono === playerID) ? f : escondido(f))),
    })),
    of: {
      ...of,
      // Só quem resolve vê os detalhes: as opções entregariam quais fios combinam ou qual é o desencapado.
      pend: of.pend.map((p) => (p.quem === playerID ? p : { tipo: p.tipo, quem: p.quem } as Pend)),
      monte: of.monte.map(() => 0),
      numeros: of.numeros.map(() => 0),
      maos: meu(of.maos),
      naMesa: of.naMesa && (of.naMesa.p === playerID ? of.naMesa : { p: of.naMesa.p, v: 0 }),
      restr: o.restricao === 'secreta' && !of.revelado ? meu(of.restr) : of.restr,
      restrMonte: of.restrMonte.map(() => ''),
      fraco: of.revelado || playerID === of.fraco ? of.fraco : null,
    },
  };
}
