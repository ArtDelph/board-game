import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import { CARTAS, CASAS, DETENCAO, FIANCA, HOTEL, SALARIO, conjunto, hipotecaDe, obraDe, precoDe, resgateDe } from './casas';

export interface Jog { din: number; pos: number; /** 0 = livre; 1 a 3 = tentativa atual na Detencao. */ preso: number; falido: boolean; /** Cartas de sair da Detencao. */ livres: number[] }
export interface Posse { p: string; obras: number; hip: boolean }
export interface Troca { de: string; para: string; dou: number[]; quero: number[]; /** Dinheiro que quem propoe paga. */ pago: number; /** Dinheiro que quem propoe recebe. */ peco: number }
export type Etapa = 'rolar' | 'comprar' | 'leilao' | 'divida' | 'troca' | 'fim';
export interface ImobState {
  jog: Record<string, Jog>;
  posse: Record<string, Posse>;
  /** Dono do turno. */
  turno: string;
  /** Quem precisa agir agora (leilao e troca passam a vez sem trocar o turno). */
  vez: string;
  etapa: Etapa;
  dados: [number, number];
  /** Conta as rolagens (para a animacao). */
  rolagens: number;
  duplas: number;
  /** Dados iguais: joga de novo depois de resolver a casa. */
  denovo: boolean;
  leilao: { casa: number; lance: number; lider: string | null; ativos: string[] } | null;
  divida: { valor: number; credor: string | null } | null;
  troca: Troca | null;
  /** Etapa para onde voltar depois da resposta. */
  volta: Etapa;
  propostas: number;
  carta: { id: number; n: number } | null;
  monte: number[];
  rodada: number;
  /** 0 = sem limite. */
  limite: number;
  comLeilao: boolean;
  vencedores: string[] | null;
  log: { n: number; t: string }[];
  seq: number;
}

type Random = { Shuffle: <T>(a: T[]) => T[]; D6: () => number };
type Events = { endTurn: (a?: { next: string }) => void };
type Ctxt = { G: ImobState; ctx: Ctx; playerID: string; random: Random; events: Events };

export const LANCE_MIN = 10;
export const MAX_PROPOSTAS = 3;
export const reais = (n: number) => `R$ ${n.toLocaleString('pt-BR')}`;
const nome = (i: number) => CASAS[i].nome;
const anotar = (G: ImobState, t: string) => { G.log.push({ n: ++G.seq, t }); if (G.log.length > 40) G.log.shift(); };
const inteiro = (n: unknown, min = 0): n is number => Number.isInteger(n) && (n as number) >= min;

export const lugaresDe = (G: ImobState, p: string) => Object.keys(G.posse).map(Number).filter((i) => G.posse[i].p === p);
export const vivos = (G: ImobState, ctx: { playOrder: string[] }) => ctx.playOrder.filter((p) => !G.jog[p].falido);
export const fechou = (G: ImobState, p: string, i: number) => conjunto(i).every((k) => G.posse[k]?.p === p);

export function aluguelDe(G: ImobState, i: number, dados = G.dados[0] + G.dados[1]): number {
  const o = G.posse[i], c = CASAS[i];
  if (!o || o.hip) return 0;
  if (c.tipo === 'lugar') return o.obras ? c.aluguel[o.obras] : c.aluguel[0] * (fechou(G, o.p, i) ? 2 : 1);
  const n = conjunto(i).filter((k) => G.posse[k]?.p === o.p).length;
  return c.tipo === 'transporte' ? 25 * 2 ** (n - 1) : dados * (n === 2 ? 10 : 4);
}

/** Dinheiro + lugares (metade se hipotecado) + obras pelo custo. */
export const patrimonio = (G: ImobState, p: string) =>
  G.jog[p].falido ? 0 : G.jog[p].din + lugaresDe(G, p).reduce((s, i) => s + (G.posse[i].hip ? hipotecaDe(i) : precoDe(i)) + G.posse[i].obras * obraDe(i), 0);

const obrasDoGrupo = (G: ImobState, i: number) => conjunto(i).map((k) => G.posse[k]?.obras ?? 0);
const temObraNoGrupo = (G: ImobState, i: number) => CASAS[i].tipo === 'lugar' && obrasDoGrupo(G, i).some((n) => n > 0);

/** O dono do turno pode mexer nos bens agora? */
export const podeGerir = (G: ImobState, p: string) => G.vez === p && G.turno === p && (G.etapa === 'rolar' || G.etapa === 'fim' || G.etapa === 'comprar' || G.etapa === 'divida');
const meu = (G: ImobState, p: string, i: unknown): i is number => inteiro(i) && i < CASAS.length && G.posse[i]?.p === p;

export const podeConstruir = (G: ImobState, p: string, i: number) =>
  podeGerir(G, p) && G.etapa !== 'divida' && meu(G, p, i) && CASAS[i].tipo === 'lugar' && fechou(G, p, i) && conjunto(i).every((k) => !G.posse[k].hip)
  && G.posse[i].obras < HOTEL && G.posse[i].obras === Math.min(...obrasDoGrupo(G, i)) && G.jog[p].din >= obraDe(i);
export const podeVender = (G: ImobState, p: string, i: number) =>
  podeGerir(G, p) && meu(G, p, i) && G.posse[i].obras > 0 && G.posse[i].obras === Math.max(...obrasDoGrupo(G, i));
export const podeHipotecar = (G: ImobState, p: string, i: number) => podeGerir(G, p) && meu(G, p, i) && !G.posse[i].hip && !temObraNoGrupo(G, i);
export const podeResgatar = (G: ImobState, p: string, i: number) =>
  podeGerir(G, p) && G.etapa !== 'divida' && meu(G, p, i) && G.posse[i].hip && G.jog[p].din >= resgateDe(i);
/** Lugar pode entrar em troca? (cor com obras fica travada) */
export const trocavel = (G: ImobState, p: string, i: number) => meu(G, p, i) && !temObraNoGrupo(G, i);
export const podePropor = (G: ImobState, p: string) => podeGerir(G, p) && G.etapa !== 'comprar' && G.propostas < MAX_PROPOSTAS;

function darVez(G: ImobState, ctx: Ctx, events: Events, p: string) {
  G.vez = p;
  if (ctx.currentPlayer !== p) events.endTurn({ next: p });
}

/** Terminou de resolver a casa: joga de novo (dados iguais) ou fecha o turno. */
function resolvido(G: ImobState) {
  G.etapa = G.denovo ? 'rolar' : 'fim';
  G.denovo = false;
}

function prender(G: ImobState, p: string) {
  G.jog[p].pos = DETENCAO;
  G.jog[p].preso = 1;
  G.denovo = false;
  anotar(G, `{${p}} foi para a Detenção.`);
  resolvido(G);
}

function cobrar(G: ImobState, valor: number, credor: string | null, motivo: string) {
  const j = G.jog[G.turno];
  if (valor <= 0) { resolvido(G); return; }
  if (j.din < valor) {
    G.divida = { valor, credor };
    G.etapa = 'divida';
    anotar(G, `{${G.turno}} deve ${reais(valor)} (${motivo}) e não tem o dinheiro.`);
    return;
  }
  j.din -= valor;
  if (credor) G.jog[credor].din += valor;
  anotar(G, `{${G.turno}} pagou ${reais(valor)}${credor ? ` a {${credor}}` : ''} (${motivo}).`);
  resolvido(G);
}

function irPara(G: ImobState, ctx: Ctx, random: Random, casa: number) {
  const p = G.turno, j = G.jog[p];
  if (casa < j.pos) { j.din += SALARIO; anotar(G, `{${p}} passou pela Partida e recebeu ${reais(SALARIO)}.`); }
  j.pos = casa;
  parar(G, ctx, random);
}

function sortear(G: ImobState, ctx: Ctx, random: Random) {
  const p = G.turno, j = G.jog[p];
  const id = G.monte.shift()!;
  const { txt, ef } = CARTAS[id];
  G.carta = { id, n: G.seq + 1 };
  anotar(G, `{${p}}: ${txt}`);
  // A carta de sair da Detencao fica com o jogador; as outras voltam para o fim do monte.
  if (ef.t === 'livre') j.livres.push(id);
  else G.monte.push(id);
  switch (ef.t) {
    case 'ganha': j.din += ef.n; break;
    case 'cada':
      for (const o of vivos(G, ctx)) if (o !== p) { const v = Math.min(ef.n, G.jog[o].din); G.jog[o].din -= v; j.din += v; }
      break;
    case 'paga': cobrar(G, ef.n, null, 'carta'); return;
    case 'reforma': {
      const v = lugaresDe(G, p).reduce((s, i) => s + (G.posse[i].obras === HOTEL ? ef.hotel : G.posse[i].obras * ef.casa), 0);
      cobrar(G, v, null, 'reforma');
      return;
    }
    case 'vai': irPara(G, ctx, random, ef.casa); return;
    case 'transporte': irPara(G, ctx, random, conjunto(5).find((k) => k > j.pos) ?? 5); return;
    case 'volta': j.pos = (j.pos - ef.n + CASAS.length) % CASAS.length; parar(G, ctx, random); return;
    case 'preso': prender(G, p); return;
  }
  resolvido(G);
}

function parar(G: ImobState, ctx: Ctx, random: Random) {
  const p = G.turno, i = G.jog[p].pos, c = CASAS[i];
  if (c.tipo === 'vaPreso') { prender(G, p); return; }
  if (c.tipo === 'sorte') { anotar(G, `{${p}} parou em ${c.nome}.`); sortear(G, ctx, random); return; }
  if (c.tipo === 'taxa') { cobrar(G, c.valor, null, c.nome); return; }
  anotar(G, `{${p}} parou em ${c.nome}.`);
  if (!precoDe(i)) { resolvido(G); return; }
  const o = G.posse[i];
  if (!o) { G.etapa = 'comprar'; return; }
  if (o.p === p || o.hip) { resolvido(G); return; }
  cobrar(G, aluguelDe(G, i), o.p, `aluguel de ${c.nome}`);
}

function encerrar(G: ImobState, ctx: Ctx) {
  const v = vivos(G, ctx);
  const topo = Math.max(...v.map((p) => patrimonio(G, p)));
  G.vencedores = v.filter((p) => patrimonio(G, p) === topo);
  anotar(G, `Fim de jogo: {${G.vencedores[0]}} venceu${G.vencedores.length > 1 ? ' (empate)' : ''}!`);
}

function proximoTurno(G: ImobState, ctx: Ctx, events: Events) {
  const n = ctx.numPlayers;
  let k = ctx.playOrder.indexOf(G.turno);
  do {
    k += 1;
    if (k === n) {
      k = 0;
      if (G.limite && G.rodada >= G.limite) { encerrar(G, ctx); return; }
      G.rodada += 1;
    }
  } while (G.jog[ctx.playOrder[k]].falido);
  G.turno = ctx.playOrder[k];
  G.etapa = 'rolar';
  G.duplas = 0;
  G.denovo = false;
  G.propostas = 0;
  G.carta = null;
  darVez(G, ctx, events, G.turno);
}

const rolar = ({ G, ctx, playerID: eu, random }: Ctxt) => {
  if (G.vez !== eu || G.etapa !== 'rolar') return INVALID_MOVE;
  const j = G.jog[eu];
  G.dados = [random.D6(), random.D6()];
  G.rolagens += 1;
  G.carta = null;
  const soma = G.dados[0] + G.dados[1], iguais = G.dados[0] === G.dados[1];
  anotar(G, `{${eu}} tirou ${G.dados[0]} e ${G.dados[1]}.`);
  if (j.preso) {
    if (!iguais && j.preso < 3) { j.preso += 1; G.etapa = 'fim'; return; }
    j.preso = 0;
    G.denovo = false;
    if (iguais) anotar(G, `{${eu}} saiu da Detenção com dados iguais.`);
    // Fianca obrigatoria: se faltar dinheiro vira divida, e a peca so anda depois de paga.
    else if (j.din < FIANCA) { j.preso = 3; G.divida = { valor: FIANCA, credor: null }; G.etapa = 'divida'; anotar(G, `{${eu}} precisa pagar a fiança.`); return; }
    else { j.din -= FIANCA; anotar(G, `{${eu}} pagou a fiança de ${reais(FIANCA)}.`); }
  } else if (iguais) {
    G.duplas += 1;
    if (G.duplas === 3) { anotar(G, 'Três dados iguais seguidos!'); prender(G, eu); return; }
    G.denovo = true;
  }
  irPara(G, ctx, random, (j.pos + soma) % CASAS.length);
};

const sairPreso = ({ G, playerID: eu }: Ctxt, como: 'pagar' | 'carta') => {
  const j = G.jog[eu];
  if (G.vez !== eu || G.etapa !== 'rolar' || !j.preso) return INVALID_MOVE;
  if (como === 'carta' && j.livres.length) { G.monte.push(j.livres.pop()!); anotar(G, `{${eu}} usou a carta e saiu da Detenção.`); }
  else if (como === 'pagar' && j.din >= FIANCA) { j.din -= FIANCA; anotar(G, `{${eu}} pagou ${reais(FIANCA)} e saiu da Detenção.`); }
  else return INVALID_MOVE;
  j.preso = 0;
};

const comprar = ({ G, playerID: eu }: Ctxt) => {
  const i = G.jog[eu].pos;
  if (G.vez !== eu || G.etapa !== 'comprar' || G.jog[eu].din < precoDe(i)) return INVALID_MOVE;
  G.jog[eu].din -= precoDe(i);
  G.posse[i] = { p: eu, obras: 0, hip: false };
  anotar(G, `{${eu}} comprou ${nome(i)} por ${reais(precoDe(i))}.`);
  if (fechou(G, eu, i) && CASAS[i].tipo === 'lugar') anotar(G, `{${eu}} fechou a cor!`);
  resolvido(G);
};

/** Passa o leilao adiante; quem nao cobre o lance minimo sai sozinho. */
function seguirLeilao(G: ImobState, ctx: Ctx, events: Events, de: string) {
  const l = G.leilao!;
  l.ativos = l.ativos.filter((p) => p === l.lider || G.jog[p].din >= l.lance + LANCE_MIN);
  const base = ctx.playOrder.indexOf(de), n = ctx.numPlayers;
  const prox = Array.from({ length: n }, (_, k) => ctx.playOrder[(base + 1 + k) % n]).find((p) => l.ativos.includes(p) && p !== l.lider);
  if (prox) { darVez(G, ctx, events, prox); return; }
  if (l.lider) {
    G.jog[l.lider].din -= l.lance;
    G.posse[l.casa] = { p: l.lider, obras: 0, hip: false };
    anotar(G, `{${l.lider}} arrematou ${nome(l.casa)} por ${reais(l.lance)}.`);
  } else anotar(G, `Ninguém quis ${nome(l.casa)}.`);
  G.leilao = null;
  resolvido(G);
  darVez(G, ctx, events, G.turno);
}

const recusar = ({ G, ctx, playerID: eu, events }: Ctxt) => {
  if (G.vez !== eu || G.etapa !== 'comprar') return INVALID_MOVE;
  const casa = G.jog[eu].pos;
  if (!G.comLeilao) { anotar(G, `{${eu}} não comprou ${nome(casa)}.`); resolvido(G); return; }
  anotar(G, `{${eu}} recusou: ${nome(casa)} vai a leilão.`);
  G.etapa = 'leilao';
  G.leilao = { casa, lance: 0, lider: null, ativos: vivos(G, ctx) };
  seguirLeilao(G, ctx, events, eu);
};

const lance = ({ G, ctx, playerID: eu, events }: Ctxt, valor: number) => {
  const l = G.leilao;
  if (!l || G.vez !== eu || G.etapa !== 'leilao' || !inteiro(valor, l.lance + LANCE_MIN) || valor > G.jog[eu].din) return INVALID_MOVE;
  l.lance = valor;
  l.lider = eu;
  anotar(G, `{${eu}} deu ${reais(valor)} em ${nome(l.casa)}.`);
  seguirLeilao(G, ctx, events, eu);
};

const sairLeilao = ({ G, ctx, playerID: eu, events }: Ctxt) => {
  const l = G.leilao;
  if (!l || G.vez !== eu || G.etapa !== 'leilao') return INVALID_MOVE;
  l.ativos = l.ativos.filter((p) => p !== eu);
  anotar(G, `{${eu}} saiu do leilão.`);
  seguirLeilao(G, ctx, events, eu);
};

const construir = ({ G, playerID: eu }: Ctxt, i: number) => {
  if (!meu(G, eu, i) || !podeConstruir(G, eu, i)) return INVALID_MOVE;
  G.jog[eu].din -= obraDe(i);
  G.posse[i].obras += 1;
  anotar(G, `{${eu}} construiu ${G.posse[i].obras === HOTEL ? 'um hotel' : 'uma casa'} em ${nome(i)}.`);
};
const vender = ({ G, playerID: eu }: Ctxt, i: number) => {
  if (!meu(G, eu, i) || !podeVender(G, eu, i)) return INVALID_MOVE;
  G.jog[eu].din += obraDe(i) / 2;
  G.posse[i].obras -= 1;
  anotar(G, `{${eu}} vendeu uma obra em ${nome(i)}.`);
};
const hipotecar = ({ G, playerID: eu }: Ctxt, i: number) => {
  if (!meu(G, eu, i) || !podeHipotecar(G, eu, i)) return INVALID_MOVE;
  G.jog[eu].din += hipotecaDe(i);
  G.posse[i].hip = true;
  anotar(G, `{${eu}} hipotecou ${nome(i)}.`);
};
const resgatar = ({ G, playerID: eu }: Ctxt, i: number) => {
  if (!meu(G, eu, i) || !podeResgatar(G, eu, i)) return INVALID_MOVE;
  G.jog[eu].din -= resgateDe(i);
  G.posse[i].hip = false;
  anotar(G, `{${eu}} resgatou ${nome(i)}.`);
};

const propor = ({ G, ctx, playerID: eu, events }: Ctxt, o: { para: string; dou: number[]; quero: number[]; pago: number; peco: number }) => {
  if (!podePropor(G, eu) || !o || typeof o !== 'object') return INVALID_MOVE;
  const { para, dou, quero, pago, peco } = o;
  if (typeof para !== 'string' || para === eu || !vivos(G, ctx).includes(para) || !Array.isArray(dou) || !Array.isArray(quero)) return INVALID_MOVE;
  if (!inteiro(pago) || !inteiro(peco) || (pago && peco) || pago > G.jog[eu].din || peco > G.jog[para].din) return INVALID_MOVE;
  if (new Set([...dou, ...quero]).size !== dou.length + quero.length || !(dou.length + quero.length)) return INVALID_MOVE;
  if (!dou.every((i) => trocavel(G, eu, i)) || !quero.every((i) => trocavel(G, para, i))) return INVALID_MOVE;
  G.troca = { de: eu, para, dou: [...dou], quero: [...quero], pago, peco };
  G.volta = G.etapa;
  G.etapa = 'troca';
  G.propostas += 1;
  anotar(G, `{${eu}} propôs uma troca a {${para}}.`);
  darVez(G, ctx, events, para);
};

const responder = ({ G, ctx, playerID: eu, events }: Ctxt, aceita: boolean) => {
  const t = G.troca;
  if (!t || G.vez !== eu || G.etapa !== 'troca' || typeof aceita !== 'boolean') return INVALID_MOVE;
  if (aceita) {
    for (const i of t.dou) G.posse[i].p = t.para;
    for (const i of t.quero) G.posse[i].p = t.de;
    G.jog[t.de].din += t.peco - t.pago;
    G.jog[t.para].din += t.pago - t.peco;
  }
  anotar(G, `{${eu}} ${aceita ? 'aceitou' : 'recusou'} a troca de {${t.de}}.`);
  G.troca = null;
  G.etapa = G.volta;
  darVez(G, ctx, events, t.de);
};

const pagar = ({ G, ctx, playerID: eu, random }: Ctxt) => {
  const d = G.divida, j = G.jog[eu];
  if (!d || G.vez !== eu || G.etapa !== 'divida' || j.din < d.valor) return INVALID_MOVE;
  G.divida = null;
  if (j.preso) {
    j.din -= d.valor;
    j.preso = 0;
    anotar(G, `{${eu}} pagou a fiança de ${reais(d.valor)}.`);
    irPara(G, ctx, random, (j.pos + G.dados[0] + G.dados[1]) % CASAS.length);
    return;
  }
  cobrar(G, d.valor, d.credor, 'dívida');
};

/** Falencia: por divida (bens vao para o credor) ou desistencia no proprio turno (bens voltam ao banco). */
const falir = ({ G, ctx, playerID: eu, events }: Ctxt) => {
  if (!podeGerir(G, eu)) return INVALID_MOVE;
  const credor = G.divida?.credor ?? null, j = G.jog[eu];
  for (const i of lugaresDe(G, eu)) {
    j.din += (G.posse[i].obras * obraDe(i)) / 2;
    if (credor) G.posse[i] = { p: credor, obras: 0, hip: G.posse[i].hip };
    else delete G.posse[i];
  }
  if (credor) { G.jog[credor].din += j.din; G.jog[credor].livres.push(...j.livres); }
  else G.monte.push(...j.livres);
  Object.assign(j, { din: 0, livres: [], preso: 0, falido: true });
  G.divida = null;
  anotar(G, `{${eu}} faliu${credor ? ` e entregou tudo a {${credor}}` : ''}.`);
  if (vivos(G, ctx).length === 1) { encerrar(G, ctx); return; }
  proximoTurno(G, ctx, events);
};

const passar = ({ G, ctx, playerID: eu, events }: Ctxt) => {
  if (G.vez !== eu || G.etapa !== 'fim') return INVALID_MOVE;
  proximoTurno(G, ctx, events);
};

const srv = (move: unknown) => ({ move: move as any, client: false });

export const ImobiliariaGame: Game<ImobState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  setup: ({ ctx, random }, dados?: { rodadas?: number; leilao?: boolean }) => {
    const r = Number(dados?.rodadas ?? 30);
    const G: ImobState = {
      jog: {}, posse: {}, turno: ctx.playOrder[0], vez: ctx.playOrder[0], etapa: 'rolar', dados: [1, 1], rolagens: 0, duplas: 0, denovo: false,
      leilao: null, divida: null, troca: null, volta: 'fim', propostas: 0, carta: null, monte: (random as unknown as Random).Shuffle(CARTAS.map((_, i) => i)),
      rodada: 1, limite: Number.isFinite(r) ? Math.min(100, Math.max(0, Math.floor(r))) : 30, comLeilao: dados?.leilao !== false, vencedores: null, log: [], seq: 0,
    };
    for (const p of ctx.playOrder) G.jog[p] = { din: 1500, pos: 0, preso: 0, falido: false, livres: [] };
    return G;
  },
  moves: {
    rolar: srv(rolar), sairPreso: srv(sairPreso), comprar: srv(comprar), recusar: srv(recusar), lance: srv(lance), sairLeilao: srv(sairLeilao),
    construir: srv(construir), vender: srv(vender), hipotecar: srv(hipotecar), resgatar: srv(resgatar), propor: srv(propor), responder: srv(responder),
    pagar: srv(pagar), falir: srv(falir), passar: srv(passar),
  },
  endIf: ({ G, ctx }) => (G.vencedores ? { winner: G.vencedores[0], vencedores: G.vencedores, pontos: Object.fromEntries(ctx.playOrder.map((p) => [p, patrimonio(G, p)])) } : undefined),
  // So a ordem do monte e segredo.
  playerView: ({ G }) => ({ ...G, monte: [] }),
};
