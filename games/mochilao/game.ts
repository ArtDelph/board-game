import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { CASAS, DIARIA, INICIAL, NIVEIS, POSTAIS, PREMIO_FESTA, TOTAL, custoObra, diaria, noGrupo, preco, valorVenda } from './tabuleiro';

/** `dinheiro` positivo sai de quem propõe; negativo é pedido ao outro. */
export interface Oferta { de: string; para: string; dou: number[]; quero: number[]; dinheiro: number }
export interface MochilaoState {
  casa: Record<string, number>;
  saldo: Record<string, number>;
  dono: (string | null)[];
  nivel: number[];
  pula: Record<string, boolean>;
  /** Quem faliu, na ordem. */
  fora: string[];
  etapa: 'rolar' | 'escolher' | 'comprar' | 'carona' | 'divida' | 'livre' | 'fim';
  dados: [number, number] | null;
  rodada: number;
  limite: number;
  baralho: number[];
  /** Último cartão-postal virado. */
  postal: number | null;
  oferta: Oferta | null;
  /** Propostas já feitas neste turno. */
  propostas: number;
  vencedores: string[];
  log: { n: number; t: string }[];
  seq: number;
}
type Random = { Shuffle: <T>(a: T[]) => T[]; D6: () => number };
type Events = { endTurn: (a?: { next: string }) => void; setActivePlayers: (a: { value: Record<string, null> }) => void };
type Ctxt = { G: MochilaoState; ctx: Ctx; playerID: string; random: Random; events: Events };

export const MAX_PROPOSTAS = 3;
const anotar = (G: MochilaoState, t: string) => { G.log.push({ n: ++G.seq, t }); if (G.log.length > 40) G.log.shift(); };
const inteiro = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const casaValida = (i: unknown): i is number => inteiro(i) && i >= 0 && i < TOTAL;
export const posses = (G: MochilaoState, p: string) => G.dono.flatMap((d, i) => (d === p ? [i] : []));
export const patrimonio = (G: MochilaoState, p: string) => G.saldo[p] + posses(G, p).reduce((s, i) => s + preco(i) + G.nivel[i] * custoObra(i), 0);
export const cobranca = (G: MochilaoState, i: number) => (G.dono[i] ? diaria(i, G.nivel[i], noGrupo(G.dono, i, G.dono[i]!)) : 0);
export const podeObra = (G: MochilaoState, p: string, i: number) =>
  CASAS[i].tipo === 'destino' && G.dono[i] === p && G.nivel[i] < NIVEIS.length - 1 && noGrupo(G.dono, i, p) >= 2 && G.saldo[p] >= custoObra(i);

function encerrar(G: MochilaoState, ctx: Ctx) {
  const vivos = ctx.playOrder.filter((p) => !G.fora.includes(p));
  const melhor = Math.max(...vivos.map((p) => patrimonio(G, p)));
  G.vencedores = vivos.filter((p) => patrimonio(G, p) === melhor);
  G.etapa = 'fim';
  anotar(G, G.vencedores.length > 1 ? 'A viagem terminou empatada!' : `{${G.vencedores[0]}} fez a melhor viagem!`);
}

function proximo(G: MochilaoState, ctx: Ctx, events: Events) {
  let pos = ctx.playOrder.indexOf(ctx.currentPlayer);
  for (;;) {
    pos += 1;
    if (pos >= ctx.numPlayers) {
      pos = 0;
      if (G.rodada >= G.limite) { encerrar(G, ctx); return; }
      G.rodada += 1;
    }
    const p = ctx.playOrder[pos];
    if (G.fora.includes(p)) continue;
    if (G.pula[p]) { G.pula[p] = false; anotar(G, `{${p}} ficou parado nesta rodada.`); continue; }
    G.etapa = 'rolar';
    G.dados = null;
    G.postal = null;
    G.propostas = 0;
    events.endTurn({ next: p });
    return;
  }
}

/** Depois de pagar: segue o turno, abre a venda de bens ou tira o jogador da viagem. */
function acertar(G: MochilaoState, ctx: Ctx, p: string, events: Events) {
  if (G.saldo[p] >= 0) { G.etapa = 'livre'; return; }
  const bens = posses(G, p);
  if (G.saldo[p] + bens.reduce((s, i) => s + valorVenda(i, G.nivel[i]), 0) >= 0) { G.etapa = 'divida'; return; }
  for (const i of bens) { G.dono[i] = null; G.nivel[i] = 0; }
  G.saldo[p] = 0;
  G.fora.push(p);
  anotar(G, `{${p}} ficou sem dinheiro e voltou para casa.`);
  if (G.fora.length === ctx.numPlayers - 1) encerrar(G, ctx);
  else proximo(G, ctx, events);
}

function andar(G: MochilaoState, p: string, n: number) {
  const alvo = G.casa[p] + n;
  G.casa[p] = (alvo + TOTAL) % TOTAL;
  if (alvo >= TOTAL) { G.saldo[p] += DIARIA; anotar(G, `{${p}} completou uma volta e recebeu ${DIARIA}.`); }
}

function chegar(G: MochilaoState, ctx: Ctx, p: string, random: Random, events: Events) {
  const i = G.casa[p];
  const c = CASAS[i];
  anotar(G, `{${p}} chegou: ${c.nome}.`);
  if (c.tipo === 'destino' || c.tipo === 'transporte') {
    const dono = G.dono[i];
    if (!dono) { G.etapa = 'comprar'; return; }
    if (dono !== p) {
      const v = cobranca(G, i);
      G.saldo[p] -= v;
      G.saldo[dono] += v;
      anotar(G, `{${p}} pagou ${v} para {${dono}}.`);
    }
  } else if (c.tipo === 'festa') {
    G.saldo[p] += PREMIO_FESTA;
    anotar(G, `{${p}} ganhou ${PREMIO_FESTA} na quermesse.`);
  } else if (c.tipo === 'engarrafado') G.pula[p] = true;
  else if (c.tipo === 'carona') { G.etapa = 'carona'; return; }
  else if (c.tipo === 'postal') {
    if (!G.baralho.length) G.baralho = random.Shuffle(POSTAIS.map((_, k) => k));
    G.postal = G.baralho.pop()!;
    const carta = POSTAIS[G.postal];
    anotar(G, `Cartão-postal: ${carta.t}`);
    if (carta.anda) { andar(G, p, carta.anda); chegar(G, ctx, p, random, events); return; }
    if (carta.perde) G.pula[p] = true;
    const meus = posses(G, p);
    G.saldo[p] += (carta.ganha ?? 0) + (carta.porNivel ?? 0) * meus.reduce((s, k) => s + G.nivel[k], 0);
    if (carta.porRegiao) G.saldo[p] += carta.porRegiao * new Set(meus.flatMap((k) => { const x = CASAS[k]; return x.tipo === 'destino' ? [x.regiao] : []; })).size;
    if (carta.todos) for (const q of ctx.playOrder) if (q !== p && !G.fora.includes(q)) { G.saldo[p] -= carta.todos; G.saldo[q] += carta.todos; }
  }
  acertar(G, ctx, p, events);
}

const naVez = (G: MochilaoState, ctx: Ctx, p: string, ...etapas: MochilaoState['etapa'][]) => ctx.currentPlayer === p && !G.oferta && etapas.includes(G.etapa);

const rolar = ({ G, ctx, playerID: p, random }: Ctxt) => {
  if (!naVez(G, ctx, p, 'rolar')) return INVALID_MOVE;
  G.dados = [random.D6(), random.D6()];
  G.etapa = 'escolher';
  anotar(G, `{${p}} tirou ${G.dados[0]} e ${G.dados[1]}.`);
};
/** qual: 0 = primeiro dado, 1 = segundo, 2 = soma. */
const viajar = ({ G, ctx, playerID: p, random, events }: Ctxt, qual: number) => {
  if (!naVez(G, ctx, p, 'escolher') || !G.dados || ![0, 1, 2].includes(qual)) return INVALID_MOVE;
  andar(G, p, qual === 2 ? G.dados[0] + G.dados[1] : G.dados[qual]);
  chegar(G, ctx, p, random, events);
};
const pegarCarona = ({ G, ctx, playerID: p, random, events }: Ctxt, i: number) => {
  if (!naVez(G, ctx, p, 'carona') || !casaValida(i) || CASAS[i].tipo !== 'destino') return INVALID_MOVE;
  G.casa[p] = i;
  chegar(G, ctx, p, random, events);
};
const comprar = ({ G, ctx, playerID: p }: Ctxt) => {
  const i = G.casa[p];
  if (!naVez(G, ctx, p, 'comprar') || G.saldo[p] < preco(i)) return INVALID_MOVE;
  G.saldo[p] -= preco(i);
  G.dono[i] = p;
  G.etapa = 'livre';
  anotar(G, `{${p}} comprou ${CASAS[i].nome} por ${preco(i)}.`);
};
const recusar = ({ G, ctx, playerID: p }: Ctxt) => {
  if (!naVez(G, ctx, p, 'comprar')) return INVALID_MOVE;
  G.etapa = 'livre';
};
const melhorar = ({ G, ctx, playerID: p }: Ctxt, i: number) => {
  if (!naVez(G, ctx, p, 'rolar', 'livre') || !casaValida(i) || !podeObra(G, p, i)) return INVALID_MOVE;
  G.saldo[p] -= custoObra(i);
  G.nivel[i] += 1;
  anotar(G, `{${p}} abriu ${NIVEIS[G.nivel[i]].toLowerCase()} em ${CASAS[i].nome}.`);
};
/** Vende um nível de hospedagem; sem hospedagem, vende a casa. Sempre pela metade. */
const vender = ({ G, ctx, playerID: p }: Ctxt, i: number) => {
  if (!naVez(G, ctx, p, 'rolar', 'comprar', 'livre', 'divida') || !casaValida(i) || G.dono[i] !== p) return INVALID_MOVE;
  const v = valorVenda(i, G.nivel[i]) - (G.nivel[i] ? valorVenda(i, G.nivel[i] - 1) : 0);
  G.saldo[p] += v;
  if (G.nivel[i]) G.nivel[i] -= 1; else G.dono[i] = null;
  anotar(G, `{${p}} vendeu ${G.dono[i] ? 'hospedagem de ' : ''}${CASAS[i].nome} por ${v}.`);
  if (G.etapa === 'divida' && G.saldo[p] >= 0) G.etapa = 'livre';
};
const encerrarVez = ({ G, ctx, playerID: p, events }: Ctxt) => {
  if (!naVez(G, ctx, p, 'livre')) return INVALID_MOVE;
  proximo(G, ctx, events);
};

const listaDe = (G: MochilaoState, l: unknown, p: string): l is number[] =>
  Array.isArray(l) && new Set(l).size === l.length && l.every((i) => casaValida(i) && G.dono[i] === p && G.nivel[i] === 0);
export function ofertaValida(G: MochilaoState, o: Oferta) {
  return listaDe(G, o.dou, o.de) && listaDe(G, o.quero, o.para) && inteiro(o.dinheiro) && o.dou.length + o.quero.length > 0
    && o.dinheiro <= G.saldo[o.de] && -o.dinheiro <= G.saldo[o.para];
}
const propor = ({ G, ctx, playerID: p, events }: Ctxt, para: string, dou: number[], quero: number[], dinheiro: number) => {
  if (!naVez(G, ctx, p, 'rolar', 'livre') || G.propostas >= MAX_PROPOSTAS || para === p || !ctx.playOrder.includes(para) || G.fora.includes(para)) return INVALID_MOVE;
  const o: Oferta = { de: p, para, dou, quero, dinheiro };
  if (!ofertaValida(G, o)) return INVALID_MOVE;
  G.oferta = o;
  G.propostas += 1;
  anotar(G, `{${p}} fez uma proposta para {${para}}.`);
  events.setActivePlayers({ value: { [p]: null, [para]: null } });
};
const responder = ({ G, playerID: p, events }: Ctxt, aceita: boolean) => {
  const o = G.oferta;
  // Quem propôs só pode retirar a proposta.
  if (!o || typeof aceita !== 'boolean' || (p !== o.para && (p !== o.de || aceita))) return INVALID_MOVE;
  if (aceita) {
    if (!ofertaValida(G, o)) return INVALID_MOVE;
    for (const i of o.dou) G.dono[i] = o.para;
    for (const i of o.quero) G.dono[i] = o.de;
    G.saldo[o.de] -= o.dinheiro;
    G.saldo[o.para] += o.dinheiro;
  }
  anotar(G, aceita ? `{${o.para}} aceitou a troca com {${o.de}}.` : p === o.de ? `{${p}} retirou a proposta.` : `{${p}} recusou a proposta.`);
  G.oferta = null;
  events.setActivePlayers({ value: {} });
};

const jogada = (move: unknown) => ({ move: move as any, client: false });

export const MochilaoGame: Game<MochilaoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  setup: ({ ctx, random }, dados?: { rodadas?: unknown }) => {
    const r = dados?.rodadas;
    const por = <T,>(v: T) => Object.fromEntries(ctx.playOrder.map((p) => [p, v]));
    return {
      casa: por(0), saldo: por(INICIAL), dono: CASAS.map(() => null), nivel: CASAS.map(() => 0), pula: por(false), fora: [],
      etapa: 'rolar', dados: null, rodada: 1, limite: inteiro(r) && r >= 5 && r <= 60 ? r : 20,
      baralho: (random as Random).Shuffle(POSTAIS.map((_, k) => k)), postal: null, oferta: null, propostas: 0, vencedores: [], log: [], seq: 0,
    };
  },
  moves: {
    rolar: jogada(rolar), viajar: jogada(viajar), pegarCarona: jogada(pegarCarona), comprar: jogada(comprar), recusar: jogada(recusar),
    melhorar: jogada(melhorar), vender: jogada(vender), encerrarVez: jogada(encerrarVez), propor: jogada(propor), responder: jogada(responder),
  },
  endIf: ({ G, ctx }) => (G.vencedores.length ? { winner: G.vencedores[0], vencedores: G.vencedores, pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, patrimonio(G, p)])) } : undefined),
  // A ordem dos postais fica só no servidor.
  playerView: ({ G }) => ({ ...G, baralho: [] }),
};
