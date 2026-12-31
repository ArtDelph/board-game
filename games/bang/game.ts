import type { Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { meta } from './meta';
import { BASE, DODGE, PERIGO, TREM, VALE, montar, type Carta } from './cartas';
import { PESSOAS } from './pessoas';
import { repor as reporMercado, todosEquips } from './ouro';
import { pilhaDeEventos, pilhaDoEspetaculo } from './eventos';
import { avancar, empilhar, encerrar, falar, jogarCarta, responder, sortearPoderes, usarPoder, type BangState, type C, type Papel, type Poder, type Resposta, type Sorte, type Uso } from './motor';
import { cartaVagao, novoTrem, VAGOES } from './trem';

export type { BangState };

export interface BangOpc {
  expansoes?: string[];
}
/** Expansoes prontas (o Lobby so oferece estas). */
export const EXPANSOES = [
  { id: 'dodge', nome: 'Cidade Grande', base: 'Dodge City', texto: '40 cartas (inclusive as verdes) e 15 personagens.' },
  { id: 'hn', nome: 'Meio-Dia', base: 'High Noon', texto: '13 eventos virados pelo Xerife, um por rodada (4+ jogadores).' },
  { id: 'fof', nome: 'Chuva de Chumbo', base: 'A Fistful of Cards', texto: '15 eventos. Com o Meio-Dia junto, sorteiam-se 12 + 1.' },
  { id: 'wws', nome: 'Grande Espetáculo', base: 'Wild West Show', texto: '10 cartas viradas por Diligência e Carro-forte, e 8 personagens.' },
  { id: 'vale', nome: 'Vale das Sombras', base: 'The Valley of Shadows', texto: '16 cartas e 8 personagens.' },
  { id: 'perigo', nome: 'Armados e Perigosos', base: 'Armed & Dangerous', texto: '28 cartas com cargas e 8 personagens.' },
  { id: 'trem', nome: 'Grande Assalto', base: 'The Great Train Robbery', texto: 'O trem: 16 cartas, 16 vagões e 8 personagens.' },
  { id: 'promo', nome: 'Promos', base: 'Promos', texto: '5 personagens; com o Meio-Dia, as cartas Nova Cara e Algemas.' },
  { id: 'ouro', nome: 'Febre do Ouro', base: 'Gold Rush', texto: 'Pepitas, 24 equipamentos e 8 personagens.' },
  { id: 'sombra', nome: 'Pistoleiros Sombra', base: 'Gold Rush (variante)', texto: 'Quem cai volta no seu turno para seguir jogando.' },
] as const;
const BARALHOS: Record<string, { cartas: typeof BASE; prefixo: string }> = { dodge: { cartas: DODGE, prefixo: 'd' }, vale: { cartas: VALE, prefixo: 'v' }, perigo: { cartas: PERIGO, prefixo: 'p' }, trem: { cartas: TREM, prefixo: 't' } };

/** Papeis por numero de jogadores (8 e 3: regras do Dodge City). */
export function papeisPara(n: number): Papel[] {
  if (n === 3) return ['ajudante', 'foradalei', 'renegado'];
  const lista: Papel[] = ['xerife', 'renegado', 'foradalei', 'foradalei', 'ajudante', 'foradalei', 'ajudante', 'renegado'];
  return lista.slice(0, n);
}

/** Roda uma acao do motor e acerta o turno do boardgame.io. */
function acao(ctx: { G: BangState; random: Sorte; events: { endTurn(): void } }, f: (c: C) => boolean) {
  const c: C = { G: ctx.G, random: ctx.random };
  const antes = ctx.G.turno;
  if (!f(c)) return INVALID_MOVE;
  avancar(c);
  if (ctx.G.turno !== antes && !ctx.G.vencedor) ctx.events.endTurn();
}

const dono = (G: BangState, p: string | null | undefined) => {
  const t = G.pilha[G.pilha.length - 1];
  return !!t && t.k === 'jogar' && t.espera === p && !G.vencedor;
};

export const BangGame: Game<BangState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, opc?: BangOpc) => {
    const exp = EXPANSOES.map((e) => e.id as string).filter((e) => Array.isArray(opc?.expansoes) && opc.expansoes.includes(e));
    const n = ctx.numPlayers;
    const ordem = [...ctx.playOrder];
    const trio = n === 3;
    const papeis = random.Shuffle(papeisPara(n));
    const pessoas = random.Shuffle(Object.keys(PESSOAS).filter((id) => PESSOAS[id].de === 'base' || exp.includes(PESSOAS[id].de)));
    const baralho = [...montar(BASE), ...exp.flatMap((e) => (BARALHOS[e] ? montar(BARALHOS[e].cartas, BARALHOS[e].prefixo) : []))];
    const G: BangState = {
      ordem, jog: {}, baralho: random.Shuffle(baralho), descarte: [], pilha: [], vez: '', turno: 0, tiros: 0, verdes: [], usos: {}, exp,
      log: [], seq: 0, vencedor: null, trio: null,
      // eventos dependem do Xerife: ficam de fora com 3
      evento: null, eventos: trio ? [] : pilhaDeEventos(exp, (a) => random.Shuffle(a)), turnosXerife: 0, primeiroMorto: null, finadoVoltou: false, obrigado: null,
      wws: null, show: pilhaDoEspetaculo(exp, (a) => random.Shuffle(a)), pula: {}, jogadas: 0, marrom: null, retidas: {}, cubos: {}, trem: null,
      ouro: exp.includes('ouro') ? Object.fromEntries(ordem.map((p) => [p, 0])) : null,
      mercado: [], equipMonte: exp.includes('ouro') ? random.Shuffle(todosEquips()) : [], equipDescarte: [],
    };
    ordem.forEach((p, i) => {
      const pessoa = pessoas[i];
      const max = PESSOAS[pessoa].vida + (papeis[i] === 'xerife' ? 1 : 0);
      G.jog[p] = { papel: papeis[i], vivo: true, vida: max, max, pessoa, mao: [], mesa: [] };
      if (pessoa === 'ringo') G.jog[p].cargas = 4;
      const cartas = pessoa === 'grandao' ? 5 : max;
      G.jog[p].mao = G.baralho.splice(-cartas, cartas);
    });
    // Nova Cara: cada um guarda um segundo personagem
    if (G.eventos.includes('identidade')) ordem.forEach((p, i) => { G.jog[p].reserva = pessoas[n + i]; });
    for (const p of ordem) if (G.jog[p].pessoa === 'baralho') sortearPoderes({ G, random: random as unknown as Sorte }, p);
    if (trio) {
      const de = (r: Papel) => ordem.find((p) => G.jog[p].papel === r)!;
      const [a, f, r] = [de('ajudante'), de('foradalei'), de('renegado')];
      G.trio = { alvo: { [a]: r, [r]: f, [f]: a }, sobrevivencia: false };
    }
    const primeiro = ordem.find((p) => G.jog[p].papel === (trio ? 'ajudante' : 'xerife'))!;
    G.vez = primeiro;
    empilhar(G, { k: 'turno', p: primeiro });
    if (exp.includes('trem')) G.trem = novoTrem({ G, random: random as unknown as Sorte }, random.Die(2) === 1 ? 'ferro' : 'leland', VAGOES.map(cartaVagao));
    if (G.ouro) reporMercado({ G, random: random as unknown as Sorte });
    avancar({ G, random: random as unknown as Sorte });
    return G;
  },

  turn: {
    order: {
      first: ({ G, ctx }) => ctx.playOrder.indexOf(G.vez),
      next: ({ G, ctx }) => ctx.playOrder.indexOf(G.vez),
    },
    // respostas fora da vez: cada jogada confere quem a pilha esta esperando.
    activePlayers: { all: Stage.NULL },
  },

  // client: false -> os movimentos leem informacao oculta/sorteio, so o servidor calcula.
  moves: {
    jogar: {
      client: false,
      move: (x: any, carta: Carta, uso?: Uso) => dono(x.G, x.playerID) && (uso == null || typeof uso === 'object') ? acao(x, (c) => jogarCarta(c, x.playerID, carta, uso ?? {})) : INVALID_MOVE,
    },
    responder: {
      client: false,
      // escolhas com cartas escondidas (ex.: olhar 3) nao podem ir no historico dos outros
      redact: true,
      move: (x: any, r: Resposta) => (r && typeof r === 'object' && (r.cartas === undefined || Array.isArray(r.cartas)) && !x.G.vencedor ? acao(x, (c) => responder(c, x.playerID, r)) : INVALID_MOVE),
    },
    poder: {
      client: false,
      move: (x: any, u: Poder) => (u && typeof u === 'object' && (u.cartas === undefined || Array.isArray(u.cartas)) && !x.G.vencedor && x.G.ordem.includes(x.playerID) ? acao(x, (c) => usarPoder(c, x.playerID, u)) : INVALID_MOVE),
    },
    // Mordaca: so tira a vida de quem manda (o playerID vem do servidor)
    falar: {
      client: false,
      ignoreStaleStateID: true, // duas falas seguidas, ou cruzando outra jogada, tambem pagam
      move: (x: any) => (x.G.ordem.includes(x.playerID) && !x.G.vencedor ? acao(x, (c) => falar(c, x.playerID)) : INVALID_MOVE),
    },
    encerrar: {
      client: false,
      move: (x: any) => dono(x.G, x.playerID) ? acao(x, (c) => encerrar(c, x.playerID)) : INVALID_MOVE,
    },
  },

  endIf: ({ G }) => (G.vencedor ? { winner: G.vencedor.ids[0], vencedores: G.vencedor.ids } : undefined),

  playerView: ({ G, ctx, playerID }) => {
    const fim = !!ctx.gameover || !!G.vencedor;
    const ocultar = (c: Carta[]) => c.map(() => 'x');
    const jog: BangState['jog'] = {};
    const maosAbertas = fim || G.wws === 'cartasabertas';
    for (const [p, j] of Object.entries(G.jog)) {
      const aberto = fim || p === playerID || !j.vivo || j.papel === 'xerife' || !!G.trio;
      jog[p] = { ...j, mao: maosAbertas || p === playerID ? j.mao : ocultar(j.mao), papel: aberto ? j.papel : ('?' as Papel) };
    }
    const pilha = G.pilha.map((t) => {
      if (t.k === 'compra' && t.cartas && t.p !== playerID) return { ...t, cartas: ocultar(t.cartas) };
      // cartas da mao do eliminado: so ele ve a ordem; na partilha so as que estavam na mesa aparecem
      if (t.k === 'espolio' && t.p !== playerID) return { ...t, cartas: ocultar(t.cartas) };
      if (t.k === 'partilha') return { ...t, cartas: (t.cartas as Carta[]).map((c) => (t.emJogo.includes(c) ? c : 'x')) };
      // Poquer: as cartas separadas so aparecem quando todas ja foram entregues
      if (t.k === 'poquer') return { ...t, cartas: ocultar(t.cartas) };
      if ((t.k === 'mapa' || t.k === 'salao' || t.k === 'claus') && t.cartas && t.p !== playerID) return { ...t, cartas: ocultar(t.cartas) };
      return t;
    });
    // a pilha de eventos fica virada para cima: so o proximo aparece
    const eventos = G.eventos.map((e, i) => (i === G.eventos.length - 1 ? e : 'x'));
    const retidas = Object.fromEntries(Object.entries(G.retidas).map(([p, cs]) => [p, p === playerID ? cs : ocultar(cs)]));
    return { ...G, jog, pilha, eventos, retidas, show: ocultar(G.show), baralho: ocultar(G.baralho), equipMonte: ocultar(G.equipMonte), trem: G.trem && { ...G.trem, monte: ocultar(G.trem.monte) } };
  },
};
