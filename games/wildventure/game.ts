import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE, TurnOrder } from 'boardgame.io/core';
import { meta } from './meta';
import { APRENDIZES, BARALHO, CARTAS, ESPECIES, INICIAIS, type Ef, type Especie, type Gatilho } from './cartas';
import { MAPA, VILA, destinos, fichasIniciais, type Encanto, type Ficha, type Premio } from './mapa';

/** Uma cópia de carta é "numero:id". */
export const idDe = (uid: string) => uid.slice(uid.indexOf(':') + 1);
export const cartaDe = (uid: string) => CARTAS[idDe(uid)];

export interface EmJogo { uid: string; sup: number; encanto?: Encanto; usada?: boolean; usadaLivre?: boolean }
export interface Jogador {
  moedas: number;
  mao: string[];
  habitantes: EmJogo[];
  equips: EmJogo[];
  predios: EmJogo[];
  iniciais: Record<Especie, { melhorada: boolean; usada: boolean }>;
  guardadas: string[];
  nGuardadas: number;
  fichas: Encanto[];
  pos: string;
  aventureiro: Especie | null;
}
export interface Item {
  ef: Ef;
  /** Prédio cujo texto gerou o efeito (é nele que se investe). */
  fonte?: string;
  /** Espiar: cartas vistas e etapa atual. */
  visto?: string[];
  etapa?: 'compra' | 'guarda' | 'descarta' | 'ordem';
}
export interface Placar { habitantes: number; predios: number; equips: number; total: number }
export interface WildState {
  fase: 'escolha' | 'turno' | 'arrumar' | 'fim';
  primeiro: number;
  aprendizes: string[];
  jog: Record<string, Jogador>;
  baralho: string[];
  lixo: string[];
  fichas: Record<string, Ficha>;
  acoes: number;
  fila: Item[];
  /** Turnos finais que faltam (null = o baralho ainda não acabou). */
  restam: number | null;
  log: string[];
  placar: Record<string, Placar> | null;
  vencedores: string[] | null;
}

type Resposta = { cartas?: string[]; destino?: string; n?: number; alvo?: string; acao?: 'ativar' | 'melhorar'; opcao?: number; guardar?: string; jogar?: string };

const anotar = (G: WildState, t: string) => { G.log = [...G.log, t].slice(-10); };
const quem = (p: string) => `{${p}}`;
const tirar = (lista: string[], x: string) => { const i = lista.indexOf(x); if (i >= 0) lista.splice(i, 1); };
const distintas = (cartas: unknown, de: string[], n: number): cartas is string[] => Array.isArray(cartas) && cartas.length === n && new Set(cartas).size === n && cartas.every((c) => de.includes(c));

const BAUS: Record<'ferro' | 'ouro' | 'rubi', Ef[][]> = {
  ferro: [[{ t: 'guarda', n: 1 }], [{ t: 'suprimento', n: 1 }], [{ t: 'considera', n: 3, compra: 1, descarta: 2 }]],
  ouro: [[{ t: 'guarda', n: 2 }], [{ t: 'ativa' }], [{ t: 'considera', n: 5, compra: 2, descarta: 3 }]],
  rubi: [[{ t: 'guarda', n: 3 }], [{ t: 'resgate' }], [{ t: 'considera', n: 5, guarda: 1, compra: 2, descarta: 2 }]],
};

const bate = (g: Gatilho, f: Gatilho): boolean => {
  if (g.ev !== f.ev) return false;
  if (g.ev === 'joga' && f.ev === 'joga') return (!g.tipo || g.tipo === f.tipo) && (!g.especie || g.especie === f.especie);
  if (g.ev === 'ativa' && f.ev === 'ativa') return g.alvo === f.alvo;
  return true;
};

/** Aconteceu algo com `p`: equipamentos de qualquer um pagam uma moeda a `p`; prédios de `p` entram na frente da fila. */
function evento(G: WildState, p: string, feito: Gatilho, menos?: string) {
  const eu = G.jog[p];
  for (const dono of Object.keys(G.jog)) {
    for (const e of G.jog[dono].equips) {
      const c = cartaDe(e.uid);
      if (e.uid === menos || e.sup <= 0 || c.tipo !== 'equip' || !bate(c.gatilho, feito)) continue;
      e.sup -= 1;
      eu.moedas += 1;
      anotar(G, `${c.nome}: ${quem(p)} leva 1 moeda.`);
    }
  }
  const novos: Item[] = [];
  for (const b of eu.predios) {
    const c = cartaDe(b.uid);
    if (b.uid === menos || c.tipo !== 'predio' || !bate(c.gatilho, feito)) continue;
    const ef = b.encanto && c.encanto.modo === 'muda' ? c.encanto.ef : c.ef;
    novos.push(...ef.map((e) => ({ ef: e, fonte: b.uid })));
  }
  G.fila.unshift(...novos);
}

function comprar(G: WildState, p: string, n: number) {
  const c = G.baralho.splice(0, n);
  if (!c.length) return;
  G.jog[p].mao.push(...c);
  anotar(G, `${quem(p)} comprou ${c.length}.`);
  evento(G, p, { ev: 'compra' });
}

function guardarCartas(G: WildState, p: string, cartas: string[]) {
  if (!cartas.length) return;
  G.jog[p].guardadas.push(...cartas);
  G.jog[p].nGuardadas += cartas.length;
  anotar(G, `${quem(p)} guardou ${cartas.length}.`);
  evento(G, p, { ev: 'guarda' });
}

function descartar(G: WildState, p: string, cartas: string[]) {
  if (!cartas.length) return;
  G.lixo.push(...cartas);
  anotar(G, `${quem(p)} descartou ${cartas.length}.`);
  evento(G, p, { ev: 'descarta' });
}

function porNaMesa(G: WildState, p: string, uid: string) {
  const c = cartaDe(uid);
  const j = G.jog[p];
  if (c.tipo === 'predio') j.predios.push({ uid, sup: 0 });
  else (c.tipo === 'habitante' ? j.habitantes : j.equips).push({ uid, sup: c.sup });
  anotar(G, `${quem(p)} jogou ${c.nome}.`);
  evento(G, p, { ev: 'joga', tipo: c.tipo, especie: c.especie }, uid);
}

/** Resolve o efeito da carta (sem gastar suprimento). */
function ativar(G: WildState, p: string, alvo: string) {
  const j = G.jog[p];
  if ((ESPECIES as string[]).includes(alvo)) {
    const e = alvo as Especie;
    const ini = INICIAIS[e];
    anotar(G, `${quem(p)} ativou ${ini.nome}.`);
    G.fila.unshift(...(j.iniciais[e].melhorada ? ini.melhorado : ini.basico).map((ef) => ({ ef })));
    evento(G, p, { ev: 'ativa', alvo: e });
    return;
  }
  const c = cartaDe(alvo);
  if (c.tipo !== 'habitante') return;
  anotar(G, `${quem(p)} ativou ${c.nome}.`);
  G.fila.unshift(...c.ef.map((ef) => ({ ef })));
  evento(G, p, { ev: 'ativa', alvo: 'habitante' });
}

const premioEf = (premio: Premio, compraNoLugar?: boolean): Ef => {
  if (premio.t === 'moedas') return compraNoLugar ? { t: 'compra', n: premio.n } : { t: 'ganha', n: premio.n };
  if (premio.t === 'compra') return { t: 'compra', n: premio.n };
  if (premio.t === 'inicial') return { t: 'inicial', especie: premio.especie };
  return { t: 'escolha', opcoes: BAUS[premio.bau] };
};

function andar(G: WildState, p: string, para: string, compraNoLugar?: boolean) {
  const j = G.jog[p];
  j.pos = para;
  const ficha = G.fichas[para];
  let ef: Ef | null = null;
  if (ficha?.t === 'encanto') {
    const jaTem = j.fichas.includes(ficha.encanto) || j.predios.some((b) => b.encanto === ficha.encanto);
    if (!jaTem) {
      j.fichas.push(ficha.encanto);
      if (--ficha.n <= 0) delete G.fichas[para];
      anotar(G, `${quem(p)} achou um encanto.`);
    }
  } else if (ficha) {
    delete G.fichas[para];
    // "+5" substitui um espaço de moedas, então também vira cartas com a Mergulhadora.
    ef = ficha.t === 'ouro' ? { t: 'escolha', opcoes: BAUS.ouro } : ficha.t === 'cinco' ? premioEf({ t: 'moedas', n: 5 }, compraNoLugar) : { t: 'inicial', especie: 'corvo' };
  } else if (MAPA[para].premio) ef = premioEf(MAPA[para].premio!, compraNoLugar);
  if (ef) G.fila.unshift({ ef });
  evento(G, p, { ev: 'aventura' });
}

/** Resolve o que não precisa de escolha; para na primeira que precisa. */
function avancar(G: WildState, p: string) {
  const j = G.jog[p];
  let voltas = 0;
  while (G.fila.length && voltas++ < 200) {
    const item = G.fila[0];
    const e = item.ef;
    const sai = () => G.fila.shift();
    switch (e.t) {
      case 'ganha': sai(); j.moedas += e.n; anotar(G, `${quem(p)} ganhou ${e.n}.`); evento(G, p, { ev: 'ganha' }); break;
      case 'compra': sai(); comprar(G, p, e.n); break;
      case 'guarda': case 'descarta':
        if (j.mao.length > e.n) return;
        sai(); (e.t === 'guarda' ? guardarCartas : descartar)(G, p, j.mao.splice(0)); break;
      case 'aventura':
        if (destinos(j.pos, e.n).length) return;
        sai(); break;
      case 'investe':
        if (j.moedas > 0 && j.predios.some((b) => b.uid === item.fonte)) return;
        sai(); break;
      case 'considera': {
        if (!item.visto) {
          item.visto = G.baralho.splice(0, e.n);
          item.etapa = 'compra';
        }
        const falta = item.etapa === 'ordem' ? 0 : e[item.etapa!] ?? 0;
        if (item.etapa === 'ordem') {
          if (item.visto.length > 1) return;
          G.baralho.unshift(...item.visto);
          sai();
        } else if (falta && item.visto.length) return;
        else item.etapa = item.etapa === 'compra' ? 'guarda' : item.etapa === 'guarda' ? 'descarta' : 'ordem';
        break;
      }
      case 'suprimento': case 'ativa':
        if (j.habitantes.length) return;
        sai(); break;
      case 'paga':
        sai();
        // Quem pode pagar, paga.
        if (j.moedas >= e.n) { j.moedas -= e.n; G.fila.unshift(...e.entao.map((ef) => ({ ef, fonte: item.fonte }))); }
        break;
      case 'troca':
        if (j.mao.length >= e.n) return;
        sai(); break;
      case 'inicial':
        if (!j.iniciais[e.especie].melhorada) return;
        sai(); ativar(G, p, e.especie); break;
      case 'escolha': return;
      case 'resgate':
        if (G.lixo.length) return;
        sai(); break;
    }
  }
}

function responder(G: WildState, p: string, r: Resposta): boolean {
  const item = G.fila[0];
  if (!item || !r) return false;
  const j = G.jog[p];
  const e = item.ef;
  switch (e.t) {
    case 'guarda': case 'descarta': case 'troca': {
      const n = e.n;
      if (!distintas(r.cartas, j.mao, n)) return false;
      G.fila.shift();
      r.cartas.forEach((c) => tirar(j.mao, c));
      if (e.t === 'troca') G.fila.unshift(...e.entao.map((ef) => ({ ef, fonte: item.fonte })));
      (e.t === 'guarda' ? guardarCartas : descartar)(G, p, r.cartas);
      return true;
    }
    case 'aventura':
      if (!destinos(j.pos, e.n).includes(r.destino!)) return false;
      G.fila.shift();
      andar(G, p, r.destino!, e.compraNoLugar);
      return true;
    case 'investe': {
      const b = j.predios.find((x) => x.uid === item.fonte);
      if (!b || !Number.isInteger(r.n) || r.n! < 0 || r.n! > Math.min(e.n, j.moedas)) return false;
      G.fila.shift();
      j.moedas -= r.n!;
      b.sup += r.n!;
      anotar(G, `${quem(p)} investiu ${r.n} em ${cartaDe(b.uid).nome}.`);
      return true;
    }
    case 'considera': {
      const visto = item.visto!;
      if (item.etapa === 'ordem') {
        if (!distintas(r.cartas, visto, visto.length)) return false;
        G.fila.shift();
        G.baralho.unshift(...r.cartas);
        return true;
      }
      const etapa = item.etapa!;
      if (!distintas(r.cartas, visto, Math.min(e[etapa] ?? 0, visto.length))) return false;
      r.cartas.forEach((c) => tirar(visto, c));
      item.etapa = etapa === 'compra' ? 'guarda' : etapa === 'guarda' ? 'descarta' : 'ordem';
      // Os gatilhos entram na frente; a espiada continua depois deles.
      if (etapa === 'compra') { j.mao.push(...r.cartas); evento(G, p, { ev: 'compra' }); } else if (etapa === 'guarda') guardarCartas(G, p, r.cartas); else descartar(G, p, r.cartas);
      return true;
    }
    case 'suprimento': {
      const h = j.habitantes.find((x) => x.uid === r.alvo);
      if (!h) return false;
      h.sup += 1;
      anotar(G, `${quem(p)} reabasteceu ${cartaDe(h.uid).nome}.`);
      if (e.n > 1) item.ef = { t: 'suprimento', n: e.n - 1 }; else G.fila.shift();
      return true;
    }
    case 'ativa':
      if (!j.habitantes.some((x) => x.uid === r.alvo)) return false;
      G.fila.shift();
      ativar(G, p, r.alvo!);
      return true;
    case 'inicial':
      if (r.acao !== 'ativar' && r.acao !== 'melhorar') return false;
      G.fila.shift();
      if (r.acao === 'ativar') ativar(G, p, e.especie);
      else { j.iniciais[e.especie].melhorada = true; anotar(G, `${quem(p)} melhorou ${INICIAIS[e.especie].nome}.`); }
      return true;
    case 'escolha': {
      const op = e.opcoes[r.opcao!];
      if (!op) return false;
      G.fila.shift();
      G.fila.unshift(...op.map((ef) => ({ ef })));
      return true;
    }
    case 'resgate': {
      // Pega até 2 do descarte: uma vai guardada, a outra entra na mesa sem custo.
      const { guardar, jogar } = r;
      if (!guardar || !G.lixo.includes(guardar)) return false;
      if (G.lixo.length > 1 && (!jogar || jogar === guardar || !G.lixo.includes(jogar))) return false;
      G.fila.shift();
      tirar(G.lixo, guardar);
      if (G.lixo.includes(jogar!)) { tirar(G.lixo, jogar!); porNaMesa(G, p, jogar!); }
      guardarCartas(G, p, [guardar]);
      return true;
    }
    default: return false;
  }
}

export const vazias = (j: Jogador) => [...j.habitantes, ...j.equips].filter((c) => c.sup <= 0);

/** Guarda uma carta sem suprimentos; equipamento deixa a relíquia. */
function recolher(G: WildState, p: string, uid: string, comReliquia = true) {
  const j = G.jog[p];
  const c = cartaDe(uid);
  j.habitantes = j.habitantes.filter((x) => x.uid !== uid);
  j.equips = j.equips.filter((x) => x.uid !== uid);
  if (c.tipo === 'equip' && comReliquia) G.fila.push(...c.reliquia.map((ef) => ({ ef })));
  anotar(G, `${c.nome} se despede de ${quem(p)}.`);
  guardarCartas(G, p, [uid]);
}

export function pontuar(j: Jogador): Placar {
  const habs = j.guardadas.filter((u) => cartaDe(u)?.tipo === 'habitante');
  const grupos = ESPECIES.map((e) => habs.filter((u) => cartaDe(u)?.especie === e).length);
  const habitantes = Math.min(...grupos) * Math.max(...grupos);
  const predios = j.predios.reduce((t, b) => t + b.sup, 0);
  const equips = j.guardadas.filter((u) => cartaDe(u)?.tipo === 'equip').length * j.predios.filter((b) => b.encanto).length;
  return { habitantes, predios, equips, total: habitantes + predios + equips };
}

function terminar(G: WildState) {
  // Equipamento esvaziado no último turno é guardado sem relíquia.
  for (const [p, j] of Object.entries(G.jog)) {
    for (const c of vazias(j)) recolher(G, p, c.uid, false);
    G.lixo.push(...j.mao.splice(0));
  }
  G.fila = [];
  G.fase = 'fim';
  G.placar = Object.fromEntries(Object.entries(G.jog).map(([p, j]) => [p, pontuar(j)]));
  // Desempate do manual: mais moedas, depois mais pontos de habitantes.
  const chave = (p: string) => [G.placar![p].total, G.jog[p].moedas, G.placar![p].habitantes];
  const cmp = (a: string, b: string) => chave(b).map((v, i) => v - chave(a)[i]).find((d) => d !== 0) ?? 0;
  const ordem = Object.keys(G.jog).sort(cmp);
  G.vencedores = ordem.filter((p) => cmp(ordem[0], p) === 0);
}

/** Depois de qualquer jogada: resolve a fila e, na arrumação, guarda as vazias e passa a vez. */
function seguir(G: WildState, ctx: Ctx, passar: (next: string) => void) {
  const p = ctx.currentPlayer;
  const j = G.jog[p];
  avancar(G, p);
  while (G.fase === 'arrumar' && !G.fila.length) {
    const v = vazias(j);
    if (v.length > 1) return; // o jogador escolhe a ordem
    if (v.length === 1) { recolher(G, p, v[0].uid); avancar(G, p); continue; }
    for (const c of [...j.habitantes, ...j.predios]) { delete c.usada; delete c.usadaLivre; }
    for (const e of ESPECIES) j.iniciais[e].usada = false;
    if (G.restam !== null) G.restam -= 1;
    else if (!G.baralho.length) { G.restam = 2; anotar(G, 'O baralho acabou: cada um joga mais um turno.'); }
    if (G.restam === 0) { terminar(G); return; }
    G.fase = 'turno';
    G.acoes = 2;
    passar(ctx.playOrder[(ctx.playOrderPos + 1) % ctx.playOrder.length]);
    return;
  }
}

const livreParaAgir = (G: WildState) => G.fase === 'turno' && !G.fila.length;

type Jogada = NonNullable<Game<WildState>['moves']>;
const emServidor = (m: Jogada): Jogada => Object.fromEntries(Object.entries(m).map(([k, move]) => [k, { move, client: false }])) as Jogada;

export const WildVentureGame: Game<WildState> = {
  name: meta.id,
  minPlayers: 2,
  maxPlayers: 2,

  setup: ({ ctx, random }) => {
    const baralho = random.Shuffle(BARALHO.map((id, i) => `${i}:${id}`));
    const jog = Object.fromEntries(ctx.playOrder.map((p) => [p, {
      moedas: 5, mao: baralho.splice(0, 5), habitantes: [], equips: [], predios: [],
      iniciais: { corvo: { melhorada: false, usada: false }, sapo: { melhorada: false, usada: false }, coelho: { melhorada: false, usada: false } },
      guardadas: [], nGuardadas: 0, fichas: ['sol' as Encanto], pos: VILA, aventureiro: null,
    } satisfies Jogador]));
    return {
      fase: 'escolha', primeiro: random.Die(2) - 1, aprendizes: APRENDIZES.map((a, i) => `a${i}:${a.id}`),
      jog, baralho, lixo: [], fichas: fichasIniciais(), acoes: 2, fila: [], restam: null, log: [], placar: null, vencedores: null,
    };
  },

  // Quem não começa escolhe o aprendiz primeiro.
  turn: { order: { ...TurnOrder.DEFAULT, first: ({ G }) => 1 - G.primeiro, playOrder: ({ ctx }) => ctx.playOrder } },

  // Só no servidor: o cliente vê o baralho e a mão do rival como cartas em branco.
  moves: emServidor({
    escolherAprendiz: ({ G, ctx, events }, uid: string) => {
      const j = G.jog[ctx.currentPlayer];
      if (G.fase !== 'escolha' || j.aventureiro || !G.aprendizes.includes(uid)) return INVALID_MOVE;
      tirar(G.aprendizes, uid);
      j.aventureiro = cartaDe(uid).especie;
      j.habitantes.push({ uid, sup: 2 });
      anotar(G, `${quem(ctx.currentPlayer)} começa com ${cartaDe(uid).nome}.`);
      const primeiro = ctx.playOrder[G.primeiro];
      if (G.aprendizes.length === 1) { G.lixo.push(...G.aprendizes.splice(0)); G.fase = 'turno'; }
      events.endTurn({ next: primeiro });
    },

    jogar: ({ G, ctx, events }, uid: string) => {
      const p = ctx.currentPlayer;
      const j = G.jog[p];
      if (!livreParaAgir(G) || G.acoes <= 0 || !j.mao.includes(uid) || cartaDe(uid).custo > j.moedas) return INVALID_MOVE;
      G.acoes -= 1;
      j.moedas -= cartaDe(uid).custo;
      tirar(j.mao, uid);
      porNaMesa(G, p, uid);
      seguir(G, ctx, (next) => events.endTurn({ next }));
    },

    /** Ação principal: carta inicial (de graça) ou habitante (gasta 1 suprimento). */
    ativarCarta: ({ G, ctx, events }, alvo: string) => {
      const p = ctx.currentPlayer;
      const j = G.jog[p];
      if (!livreParaAgir(G) || G.acoes <= 0) return INVALID_MOVE;
      if ((ESPECIES as string[]).includes(alvo)) {
        const i = j.iniciais[alvo as Especie];
        if (i.usada) return INVALID_MOVE;
        i.usada = true;
      } else {
        const h = j.habitantes.find((x) => x.uid === alvo);
        const c = h && cartaDe(h.uid);
        if (!h || c?.tipo !== 'habitante' || c.livre || h.usada || h.sup <= 0) return INVALID_MOVE;
        h.usada = true;
        h.sup -= 1;
      }
      G.acoes -= 1;
      ativar(G, p, alvo);
      seguir(G, ctx, (next) => events.endTurn({ next }));
    },

    ativarLivre: ({ G, ctx, events }, uid: string) => {
      const p = ctx.currentPlayer;
      const h = G.jog[p].habitantes.find((x) => x.uid === uid);
      const c = h && cartaDe(h.uid);
      if (!livreParaAgir(G) || !h || c?.tipo !== 'habitante' || !c.livre || h.usadaLivre || h.sup <= 0) return INVALID_MOVE;
      h.usadaLivre = true;
      h.sup -= 1;
      ativar(G, p, uid);
      seguir(G, ctx, (next) => events.endTurn({ next }));
    },

    encantar: ({ G, ctx, events }, uid: string, encanto: Encanto) => {
      const j = G.jog[ctx.currentPlayer];
      const b = j.predios.find((x) => x.uid === uid);
      if (!livreParaAgir(G) || !b || b.encanto || !j.fichas.includes(encanto)) return INVALID_MOVE;
      const c = cartaDe(uid);
      if (c.tipo !== 'predio') return INVALID_MOVE;
      j.fichas = j.fichas.filter((f) => f !== encanto);
      b.encanto = encanto;
      anotar(G, `${quem(ctx.currentPlayer)} encantou ${c.nome}.`);
      if (c.encanto.modo === 'unico') G.fila.push(...c.encanto.ef.map((ef) => ({ ef, fonte: uid })));
      seguir(G, ctx, (next) => events.endTurn({ next }));
    },

    resolver: ({ G, ctx, events }, r: Resposta) => {
      if ((G.fase !== 'turno' && G.fase !== 'arrumar') || !responder(G, ctx.currentPlayer, r)) return INVALID_MOVE;
      seguir(G, ctx, (next) => events.endTurn({ next }));
    },

    encerrar: ({ G, ctx, events }) => {
      if (!livreParaAgir(G) || G.acoes > 0) return INVALID_MOVE;
      const j = G.jog[ctx.currentPlayer];
      if (!MAPA[j.pos].prox.length) j.pos = VILA;
      G.fase = 'arrumar';
      seguir(G, ctx, (next) => events.endTurn({ next }));
    },

    /** Escolhe a ordem ao guardar várias cartas vazias. */
    recolherCarta: ({ G, ctx, events }, uid: string) => {
      if (G.fase !== 'arrumar' || G.fila.length || !vazias(G.jog[ctx.currentPlayer]).some((c) => c.uid === uid)) return INVALID_MOVE;
      recolher(G, ctx.currentPlayer, uid);
      seguir(G, ctx, (next) => events.endTurn({ next }));
    },
  }),

  // Mão, baralho, cartas espiadas e guardadas são secretos.
  playerView: ({ G, ctx, playerID }) => ({
    ...G,
    baralho: G.baralho.map(() => 'x'),
    jog: Object.fromEntries(Object.entries(G.jog).map(([p, j]) => [p, { ...j, mao: p === playerID || G.fase === 'fim' ? j.mao : j.mao.map(() => 'x'), guardadas: G.fase === 'fim' ? j.guardadas : [] }])),
    fila: playerID === ctx.currentPlayer ? G.fila : G.fila.map((i) => ({ ...i, visto: i.visto?.map(() => 'x') })),
  }),

  endIf: ({ G }) => (G.vencedores ? { vencedores: G.vencedores } : undefined),
};
