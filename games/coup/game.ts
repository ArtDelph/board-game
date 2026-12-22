import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import {
  ACOES,
  CARTA_CORRUPCAO,
  COPIAS_POR_CARTA,
  acoesDisponiveis,
  bloqueadoresDe,
  cartasDoJogo,
  personagemDaAcao,
  type AcaoId,
  type CartaId,
  type OpcoesCoup,
} from './content/cartas';

// Fonte: docs/manuais/coup.md (secoes citadas como "§Secao").
// Promos (Bufao/Burocrata/Burgues/Benfeitor): docs/expansoes-coup.md ("Promo §Secao").
// Decisoes de interpretacao: docs/duvidas.md, secao "Promos oficiais".
// Reforma / Inquisicao / Desordem Ineficaz ("Reforma §X", "Inquisicao §X"): regra oficial transcrita em
// docs/duvidas.md, secao "Reforma e Inquisicao" (manual coup.md ainda nao tem essas secoes).

export interface Carta {
  /** null no playerView quando a carta e oculta de outro jogador. */
  id: CartaId | null;
  revelada: boolean;
}

export interface Jogador {
  moedas: number;
  cartas: Carta[];
}

export type Etapa =
  | 'acao'
  | 'responderAcao'
  | 'responderBloqueio'
  | 'perderInfluencia'
  | 'trocar'
  | 'examinarEntrega'
  | 'examinarDecisao'
  | 'desordemEntrega'
  | 'desordemTroca'
  | 'escolherAlegante'
  | 'escolhaInicial'
  | 'dividendosDeclarar'
  | 'dividendosContestar';
/** 'bloqueado': bloqueio valeu (Desordem ainda tem efeito parcial); 'dividendos': segue a fila de reivindicacoes. */
type Continuacao = 'fimTurno' | 'executar' | 'reabrirAcao' | 'bloqueado' | 'dividendos';

export interface Pendente {
  ator: string;
  acao: AcaoId;
  alvo?: string;
  /** Jogadores que ja passaram na janela atual. */
  passaram: string[];
  /** A acao ja foi contestada (sem sucesso): so resta janela de bloqueio. */
  contestada: boolean;
  bloqueador?: string;
  cartaBloqueio?: CartaId;
  /** Inquisicao x Taxar: jogadores que alegaram o Inquisidor nesta janela (resolve quando todos responderam). */
  alegantes?: string[];
  /** Empate entre alegantes (menos moedas): o Duque (ator) escolhe um destes. */
  empate?: string[];
  /** Cartas compradas no Trocar (ocultas dos outros no playerView). */
  compradas?: (CartaId | null)[];
  /** Examinar (Inquisidor): carta entregue pelo alvo; so o ator ve o id. */
  exame?: { idx: number; carta: CartaId | null };
  /** Desordem (Bufao): carta entregue pelo alvo (fica na mao dele ate concluir); so o ator ve o id. A carta da Corte fica em `compradas`. */
  tomada?: { idx: number; carta: CartaId | null };
  /** Redistribuicao (Benfeitor): definidos na declaracao (publico). */
  redistribuicao?: { doador: string; receptor: string };
  /** Dividendos (Burgues), publico: declarantes (ordem horaria a partir do ator), fila de reivindicacoes
   *  a resolver (fila[0] = em contestacao agora; inclui o ator) e declarantes ja aceitos. */
  dividendos?: { declarantes: string[]; fila: string[]; aceitos: string[] };
}

export interface CoupState {
  jogadores: Record<string, Jogador>;
  /** Baralho da Corte; no playerView vira lista de null (so o tamanho e visivel). */
  corte: (CartaId | null)[];
  etapa: Etapa;
  pendente: Pendente | null;
  /** Fila de jogadores que devem perder 1 influencia (escolhem qual carta). */
  perdas: string[];
  aposPerdas: Continuacao | null;
  /** Ultima contestacao (so p/ a UI animar o resultado); `n` cresce a cada uma. */
  /** Variante: Inquisidor no lugar do Embaixador. */
  inquisidor?: boolean;
  /** Ultimo Examinar resolvido (so p/ a UI animar). */
  examinou?: { n: number; ator: string; alvo: string; trocou: boolean };
  /** Promo na vaga do Embaixador ('bufao'|'benfeitor'); ausente = Embaixador/Inquisidor. */
  embaixador?: CartaId;
  /** Promo na vaga do Duque ('burocrata'|'burgues'); ausente = Duque. */
  duque?: CartaId;
  /** Ultima Desordem resolvida (so p/ a UI). `bloqueada`: o alvo nao entregou carta. */
  desordenou?: { n: number; ator: string; alvo: string; bloqueada: boolean; trocou: boolean };
  /** Ultima Redistribuicao resolvida (so p/ a UI). */
  redistribuiu?: { n: number; ator: string; doador: string; receptor: string; qtd: number };
  /** Blefes que passaram sem contestacao, por jogador (conquistas; oculto ate o fim). */
  blefes?: Record<string, number>;
  /** Ultimos Dividendos pagos (so p/ a UI): declarantes que receberam 1 moeda. */
  pagouDividendos?: { n: number; ator: string; pagos: string[] };
  /** `negacao`: Corrupcao (o acusado alegou NAO ter `carta`; `verdade` = de fato nao tinha).
   *  `mostradas`: cartas ocultas que ele mostrou ao vencer (ja substituidas na mao). */
  contestacao?: {
    n: number; quem: string; acusado: string; carta: CartaId; verdade: boolean;
    negacao?: true; mostradas?: CartaId[];
  };
  /** Variante A Reforma (so presente quando ligada). */
  reforma?: boolean;
  religiao?: Record<string, Religiao>;
  /** Moedas no Asilo (Reforma). */
  asilo?: number;
  /** Variante A Inquisicao (so presente quando ligada; implica inquisidor). */
  inquisicao?: boolean;
  marcador?: 'duque' | 'inquisidor';
  /** Variante Desordem Ineficaz (Bufao). */
  desordemIneficaz?: boolean;
  /** Setup oficial de 2 jogadores: quem ainda deve escolher sua carta inicial (etapa 'escolhaInicial'). */
  escolhaInicial?: string[];
  /** Ultimo Taxar reduzido pela Inquisicao (so p/ a UI). */
  inquisicaoTaxou?: { n: number; ator: string; alegante: string };
}

export type Religiao = 'catolico' | 'protestante';

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = {
  endTurn: () => void;
  endStage: () => void;
  setActivePlayers: (arg: { value: Record<string, string> }) => void;
};
interface Ctx2 {
  G: CoupState;
  ctx: Ctx;
  events: Events;
  random: Random;
  playerID: string;
}

// ---------- utilitarios ----------

const ocultas = (j: Jogador) => j.cartas.filter((c) => !c.revelada);
const vivo = (G: CoupState, p: string) => ocultas(G.jogadores[p]).length > 0;
const vivos = (G: CoupState, ctx: Ctx) => ctx.playOrder.filter((p) => vivo(G, p));
/** Opcoes de cartas da partida (campos ausentes em partidas antigas = jogo base). */
const opcoes = (G: CoupState): OpcoesCoup => ({
  inquisidor: !!G.inquisidor, embaixador: G.embaixador, duque: G.duque,
  reforma: !!G.reforma, inquisicao: !!G.inquisicao, marcador: G.marcador, desordemIneficaz: !!G.desordemIneficaz,
});

/**
 * Reforma §Religiao: true = proibido (Golpe/Assassinar/Extorquir no alvo, ou bloquear a Ajuda Externa do ator)
 * entre jogadores da mesma religiao, salvo se todos os vivos forem da mesma religiao. Sem Reforma: sempre false.
 */
export function religiaoImpede(G: CoupState, ator: string, alvo: string): boolean {
  const r = G.religiao;
  if (!G.reforma || !r || ator === alvo) return false;
  const vs = Object.keys(G.jogadores).filter((p) => vivo(G, p));
  if (vs.every((p) => r[p] === r[vs[0]])) return false;
  return r[ator] === r[alvo];
}

/** Reforma §Corrupcao: contestavel embora nao seja "acao de personagem" (personagemDaAcao = null). */
const contestavel = (acao: AcaoId) => !!personagemDaAcao(acao) || acao === 'corrupcao';

/** §Contestacao: tem a carta -> devolve a Corte, embaralha e compra nova. */
function provarCarta(G: CoupState, p: string, carta: CartaId, random: Random): boolean {
  const c = G.jogadores[p].cartas.find((x) => !x.revelada && x.id === carta);
  if (!c) return false;
  G.corte.push(carta);
  G.corte = random.Shuffle(G.corte);
  c.id = G.corte.pop()!;
  return true;
}

function fimTurno(c: Ctx2) {
  c.G.pendente = null;
  c.G.etapa = 'acao';
  c.G.perdas = [];
  c.G.aposPerdas = null;
  c.events.endTurn();
}

/** Processa a fila de perdas e depois a continuacao. */
function prosseguir(c: Ctx2) {
  const { G } = c;
  while (G.perdas.length) {
    const p = G.perdas[0];
    const restantes = ocultas(G.jogadores[p]);
    if (restantes.length === 0) {
      G.perdas.shift(); // ja eliminado
      continue;
    }
    if (restantes.length === 1) {
      revelarCarta(G, p, restantes[0]); // sem escolha
      G.perdas.shift();
      continue;
    }
    G.etapa = 'perderInfluencia';
    c.events.setActivePlayers({ value: { [p]: 'perderInfluencia' } });
    return;
  }
  const cont = G.aposPerdas;
  G.aposPerdas = null;
  if (cont === 'executar') executar(c);
  else if (cont === 'bloqueado') bloqueioValeu(c);
  else if (cont === 'dividendos') janelaDividendos(c);
  else if (cont === 'reabrirAcao') {
    G.etapa = 'responderAcao';
    abrirJanela(c);
  } else fimTurno(c);
}

/** §Perda de influencia: revela; sem cartas ocultas = eliminado, moedas voltam ao Tesouro. */
function revelarCarta(G: CoupState, p: string, carta: Carta) {
  carta.revelada = true;
  if (!vivo(G, p)) G.jogadores[p].moedas = 0;
}

/** Quem ainda pode responder na janela atual. */
function respondentes(G: CoupState, ctx: Ctx): string[] {
  const pend = G.pendente!;
  let base: string[];
  if (G.etapa === 'responderBloqueio') {
    base = vivos(G, ctx).filter((p) => p !== pend.bloqueador);
  } else if (pend.contestada || !contestavel(pend.acao)) {
    // §Bloqueios: apos contestacao falha (ou acao geral, nao contestavel) so resta bloquear
    // (so o alvo, se houver alvo). Sem bloqueador na partida (ex.: Ajuda Externa com Burgues) ninguem responde.
    base = ACOES[pend.acao].temAlvo
      ? vivos(G, ctx).filter((p) => p === pend.alvo)
      : vivos(G, ctx).filter((p) => p !== pend.ator);
    if (!podeSerBloqueada(G, pend.acao)) base = [];
    // Reforma §Religiao: mesma religiao do ator nao bloqueia a Ajuda Externa.
    if (pend.acao === 'ajudaExterna') base = base.filter((p) => !religiaoImpede(G, p, pend.ator));
  } else {
    base = vivos(G, ctx).filter((p) => p !== pend.ator);
  }
  return base.filter((p) => !pend.passaram.includes(p) && !pend.alegantes?.includes(p));
}

// Promo §Substituicao: a carta substituida perde seus bloqueios.
const podeSerBloqueada = (G: CoupState, acao: AcaoId) => bloqueadoresDe(acao, opcoes(G)).length > 0;

/** §Bloqueios: bloqueio valeu -> acao falha. Promo §Acoes contrarias: Desordem bloqueada ainda deixa o ator comprar/trocar com a Corte. */
function bloqueioValeu(c: Ctx2) {
  const { G } = c;
  const pend = G.pendente;
  if (pend?.acao === 'desordem') {
    // Variante Desordem Ineficaz: "quem tem a Desordem bloqueada nao realiza acao alguma".
    if (!G.desordemIneficaz) return iniciarDesordem(c, false);
    G.desordenou = { n: (G.desordenou?.n ?? 0) + 1, ator: pend.ator, alvo: pend.alvo!, bloqueada: true, trocou: false };
  } else if (pend?.acao === 'taxar' && vivo(G, pend.ator)) {
    // Inquisicao §Taxar: alegacao do Inquisidor vale -> Taxar NAO e cancelado: ator recebe 2 do Tesouro e paga
    // 1 ao alegante (Taxar so e "bloqueavel" com G.inquisicao e marcador 'inquisidor').
    const ator = G.jogadores[pend.ator];
    ator.moedas += 3;
    const b = pend.bloqueador!;
    if (vivo(G, b)) {
      ator.moedas -= 1;
      G.jogadores[b].moedas += 1;
      G.inquisicaoTaxou = { n: (G.inquisicaoTaxou?.n ?? 0) + 1, ator: pend.ator, alegante: b };
    }
  }
  fimTurno(c);
}

/** Inquisicao §Taxar: vale a alegacao de quem tem menos moedas; empate = o Duque (ator) escolhe. */
function resolverAlegantes(c: Ctx2) {
  const { G } = c;
  const pend = G.pendente!;
  const vivosAleg = pend.alegantes!.filter((p) => vivo(G, p));
  if (!vivosAleg.length) return executar(c);
  const min = Math.min(...vivosAleg.map((p) => G.jogadores[p].moedas));
  const cands = vivosAleg.filter((p) => G.jogadores[p].moedas === min);
  if (cands.length > 1 && vivo(G, pend.ator)) {
    pend.empate = cands;
    G.etapa = 'escolherAlegante';
    c.events.setActivePlayers({ value: { [pend.ator]: 'escolherAlegante' } });
    return;
  }
  aceitarAlegante(c, cands[0]);
}

function aceitarAlegante(c: Ctx2, quem: string) {
  const { G } = c;
  const pend = G.pendente!;
  pend.bloqueador = quem;
  pend.empate = undefined;
  pend.passaram = [];
  G.etapa = 'responderBloqueio';
  abrirJanela(c);
}

/** Conta a alegacao que passou sem que o jogador tivesse a carta. So contagem: nao muda regra. */
function contarBlefe(G: CoupState, p: string, carta: CartaId | null | undefined) {
  if (carta && !ocultas(G.jogadores[p]).some((x) => x.id === carta)) (G.blefes ??= {})[p] = (G.blefes[p] ?? 0) + 1;
}

/** Abre (ou atualiza) a janela de contestacao/bloqueio; se ninguem resta, segue. */
function abrirJanela(c: Ctx2) {
  const { G, ctx } = c;
  const lista = respondentes(G, ctx);
  if (lista.length === 0) {
    // §Bloqueios: "Se ninguem contesta o bloqueio, ele vale" -> acao falha.
    if (G.etapa === 'responderBloqueio') {
      contarBlefe(G, G.pendente!.bloqueador!, G.pendente!.cartaBloqueio);
      return bloqueioValeu(c);
    }
    if (G.pendente?.alegantes?.length) return resolverAlegantes(c);
    return executar(c);
  }
  const stage = G.etapa;
  c.events.setActivePlayers({ value: Object.fromEntries(lista.map((p) => [p, stage])) });
}

/** Aplica o efeito da acao (§Acoes gerais / §Acoes de personagem). */
function executar(c: Ctx2) {
  const { G } = c;
  const pend = G.pendente!;
  const ator = G.jogadores[pend.ator];
  if (!pend.contestada) contarBlefe(G, pend.ator, personagemDaAcao(pend.acao));
  switch (pend.acao) {
    case 'ajudaExterna':
      ator.moedas += 2;
      break;
    case 'taxar':
      ator.moedas += 3;
      break;
    case 'extorquir': {
      // §Acoes de personagem: 2 moedas (1 se o alvo so tem 1).
      const alvo = G.jogadores[pend.alvo!];
      const n = Math.min(2, alvo.moedas);
      alvo.moedas -= n;
      ator.moedas += n;
      break;
    }
    case 'assassinar':
      G.perdas = [pend.alvo!];
      G.aposPerdas = 'fimTurno';
      return prosseguir(c);
    case 'trocar':
      // §Acoes de personagem: compra 2 da Corte.
      pend.compradas = [G.corte.pop()!, G.corte.pop()!];
      G.etapa = 'trocar';
      c.events.setActivePlayers({ value: { [pend.ator]: 'trocar' } });
      return;
    case 'trocarInq':
      // Variante: o Inquisidor compra so 1 carta; devolve 1 (mesma etapa de troca).
      pend.compradas = [G.corte.pop()!];
      G.etapa = 'trocar';
      c.events.setActivePlayers({ value: { [pend.ator]: 'trocar' } });
      return;
    case 'examinar': {
      const alvo = pend.alvo!;
      const vivas = G.jogadores[alvo].cartas.map((k, i) => ({ k, i })).filter((x) => !x.k.revelada);
      if (vivas.length === 0) break; // alvo eliminado no meio da jogada
      if (vivas.length === 1) {
        pend.exame = { idx: vivas[0].i, carta: vivas[0].k.id };
        G.etapa = 'examinarDecisao';
        c.events.setActivePlayers({ value: { [pend.ator]: 'examinarDecisao' } });
      } else {
        G.etapa = 'examinarEntrega';
        c.events.setActivePlayers({ value: { [alvo]: 'examinarEntrega' } });
      }
      return;
    }
    case 'desordem':
      return iniciarDesordem(c, true);
    case 'cooperacao':
      // Promo §Acoes de personagem: 3 do Tesouro, 1 delas ao adversario (ator +2 liquido).
      // Alvo eliminado antes de resolver: a moeda dele fica no Tesouro (duvidas.md Promos).
      ator.moedas += 2;
      if (vivo(G, pend.alvo!)) G.jogadores[pend.alvo!].moedas += 1;
      break;
    case 'redistribuicao': {
      // Promo §Acoes de personagem: 3 moedas do mais rico ao mais pobre (ou o que ele tiver).
      const r = pend.redistribuicao;
      if (r && vivo(G, r.doador) && vivo(G, r.receptor)) {
        const qtd = Math.min(3, G.jogadores[r.doador].moedas);
        G.jogadores[r.doador].moedas -= qtd;
        G.jogadores[r.receptor].moedas += qtd;
        G.redistribuiu = { n: (G.redistribuiu?.n ?? 0) + 1, ator: pend.ator, doador: r.doador, receptor: r.receptor, qtd };
      }
      break;
    }
    case 'corrupcao':
      // Reforma §Corrupcao: pega todas as moedas do Asilo.
      if (vivo(G, pend.ator)) {
        ator.moedas += G.asilo ?? 0;
        G.asilo = 0;
      }
      break;
  }
  fimTurno(c);
}

/** Promo §Desordem: ator compra 1 da Corte; com `comAlvo`, o alvo escolhe 1 carta oculta para entregar. */
function iniciarDesordem(c: Ctx2, comAlvo: boolean) {
  const { G } = c;
  const pend = G.pendente!;
  if (!vivo(G, pend.ator)) return fimTurno(c); // ator eliminado ao contestar o bloqueio
  pend.compradas = [G.corte.pop()!];
  const vivas = comAlvo && pend.alvo
    ? G.jogadores[pend.alvo].cartas.map((k, i) => ({ k, i })).filter((x) => !x.k.revelada)
    : [];
  if (vivas.length >= 2) {
    G.etapa = 'desordemEntrega';
    c.events.setActivePlayers({ value: { [pend.alvo!]: 'desordemEntrega' } });
    return;
  }
  // 1 carta oculta: entrega sem escolha; 0 (eliminado no meio da jogada): so a carta da Corte.
  if (vivas.length === 1) pend.tomada = { idx: vivas[0].i, carta: vivas[0].k.id };
  G.etapa = 'desordemTroca';
  c.events.setActivePlayers({ value: { [pend.ator]: 'desordemTroca' } });
}

/** Burgues: quem ainda pode contestar a reivindicacao atual (fila[0]). */
function contestadoresDiv(G: CoupState, ctx: Ctx): string[] {
  const pend = G.pendente!;
  const quem = pend.dividendos!.fila[0];
  return vivos(G, ctx).filter((p) => p !== quem && !pend.passaram.includes(p));
}

/** Tira a reivindicacao atual da fila; aceita = declarante recebera 1 moeda. */
function avancarDiv(pend: Pendente, aceita: boolean) {
  const d = pend.dividendos!;
  const p = d.fila.shift()!;
  if (aceita && p !== pend.ator) d.aceitos.push(p);
  pend.passaram = [];
}

/** Promo §Dividendos: resolve as reivindicacoes em sentido horario a partir do ator; ao fim, paga. */
function janelaDividendos(c: Ctx2) {
  const { G, ctx } = c;
  const pend = G.pendente!;
  const d = pend.dividendos!;
  for (;;) {
    if (!vivo(G, pend.ator)) return fimTurno(c); // ator eliminado: ninguem recebe (duvidas.md Promos)
    if (d.fila.length && !vivo(G, d.fila[0])) {
      avancarDiv(pend, false); // declarante eliminado no meio: nao recebe
      continue;
    }
    if (!d.fila.length) return pagarDividendos(c);
    const lista = contestadoresDiv(G, ctx);
    if (lista.length) {
      G.etapa = 'dividendosContestar';
      c.events.setActivePlayers({ value: Object.fromEntries(lista.map((p) => [p, 'dividendosContestar'])) });
      return;
    }
    avancarDiv(pend, true); // ninguem contestou
  }
}

/** Promo §Dividendos: ator +4; paga 1 a cada declarante aceito (ordem horaria, ate acabar as moedas). */
function pagarDividendos(c: Ctx2) {
  const { G } = c;
  const pend = G.pendente!;
  const ator = G.jogadores[pend.ator];
  ator.moedas += 4;
  const pagos: string[] = [];
  for (const p of pend.dividendos!.aceitos) {
    if (ator.moedas <= 0) break;
    if (!vivo(G, p)) continue;
    ator.moedas -= 1;
    G.jogadores[p].moedas += 1;
    pagos.push(p);
  }
  G.pagouDividendos = { n: (G.pagouDividendos?.n ?? 0) + 1, ator: pend.ator, pagos };
  fimTurno(c);
}

/** Burgues: janela de declaracoes (os demais vivos declaram ou passam); depois monta a fila horaria. */
function abrirDeclaracoes(c: Ctx2) {
  const { G, ctx } = c;
  const pend = G.pendente!;
  const d = pend.dividendos!;
  const faltam = vivos(G, ctx).filter((p) => p !== pend.ator && !d.declarantes.includes(p) && !pend.passaram.includes(p));
  if (faltam.length) {
    c.events.setActivePlayers({ value: Object.fromEntries(faltam.map((p) => [p, 'dividendosDeclarar'])) });
    return;
  }
  const ordem = ctx.playOrder;
  const i0 = ordem.indexOf(pend.ator);
  const horario = (p: string) => (ordem.indexOf(p) - i0 + ordem.length) % ordem.length;
  d.declarantes.sort((a, b) => horario(a) - horario(b));
  d.fila = [pend.ator, ...d.declarantes];
  pend.passaram = [];
  janelaDividendos(c);
}

function declarar(c: Ctx2, acao: AcaoId, alvo?: string, extra?: Partial<Pendente>) {
  const { G, ctx, playerID } = c;
  if (G.etapa !== 'acao' || playerID !== ctx.currentPlayer) return INVALID_MOVE;
  const eu = G.jogadores[playerID];
  // §Turno: com 10+ moedas no inicio do turno, Golpe e obrigatorio.
  if (eu.moedas >= 10 && acao !== 'golpe') return INVALID_MOVE;
  // So acoes dos personagens desta partida (Promo §Substituicao: a carta substituida perde sua acao).
  if (!acoesDisponiveis(opcoes(G)).includes(acao)) return INVALID_MOVE;
  const def = ACOES[acao];
  if (eu.moedas < def.custo) return INVALID_MOVE;
  if (def.temAlvo) {
    if (alvo === undefined || alvo === playerID || !G.jogadores[alvo] || !vivo(G, alvo)) {
      return INVALID_MOVE;
    }
  } else alvo = undefined;
  // Reforma §Religiao: nao Golpe/Assassinar/Extorquir na mesma religiao (salvo todos iguais).
  if ((acao === 'golpe' || acao === 'assassinar' || acao === 'extorquir') && religiaoImpede(G, playerID, alvo!)) {
    return INVALID_MOVE;
  }

  eu.moedas -= def.custo; // §Bloqueios: custo pago mesmo se bloqueada

  if (acao === 'renda') {
    eu.moedas += 1; // §Acoes gerais: nao bloqueavel
    return fimTurno(c);
  }
  if (acao === 'subverter') {
    // Inquisicao §Subverter: acao geral (1 moeda ao Tesouro, ja paga), vira o marcador; resolve na hora.
    G.marcador = G.marcador === 'duque' ? 'inquisidor' : 'duque';
    return fimTurno(c);
  }
  if (acao === 'golpe') {
    // §Acoes gerais: nao bloqueavel nem contestavel.
    G.perdas = [alvo!];
    G.aposPerdas = 'fimTurno';
    return prosseguir(c);
  }
  G.pendente = { ator: playerID, acao, alvo, passaram: [], contestada: false, ...extra };
  if (acao === 'dividendos') {
    // Promo §Dividendos: primeiro todas as declaracoes, depois as contestacoes (inclusive a do ator).
    G.pendente.dividendos = { declarantes: [], fila: [], aceitos: [] };
    G.etapa = 'dividendosDeclarar';
    return abrirDeclaracoes(c);
  }
  G.etapa = 'responderAcao';
  abrirJanela(c);
}

/** Redistribuicao: unico mais rico/pobre e calculado; com empate o ator precisa indicar (Promo §Benfeitor). */
const escolherEmpate = (lista: string[], p?: string | null): string | null =>
  lista.length === 1 ? (p == null || p === lista[0] ? lista[0] : null) : p != null && lista.includes(p) ? p : null;

// ---------- moves ----------

type Move = (c: Ctx2, ...args: any[]) => unknown;

const moves: Record<string, Move> = {
  renda: (c) => declarar(c, 'renda'),
  ajudaExterna: (c) => declarar(c, 'ajudaExterna'),
  golpe: (c, alvo: string) => declarar(c, 'golpe', alvo),
  taxar: (c) => declarar(c, 'taxar'),
  assassinar: (c, alvo: string) => declarar(c, 'assassinar', alvo),
  extorquir: (c, alvo: string) => declarar(c, 'extorquir', alvo),
  trocar: (c) => declarar(c, 'trocar'),
  trocarInq: (c) => declarar(c, 'trocarInq'),
  examinar: (c, alvo: string) => declarar(c, 'examinar', alvo),
  desordem: (c, alvo: string) => declarar(c, 'desordem', alvo),
  cooperacao: (c, alvo: string) => declarar(c, 'cooperacao', alvo),
  dividendos: (c) => declarar(c, 'dividendos'),
  // Reforma §Corrupcao: alega NAO ter a carta da vaga do Duque; contestavel (logica invertida em `contestar`).
  corrupcao: (c) => declarar(c, 'corrupcao'),
  // Inquisicao §Subverter.
  subverter: (c) => declarar(c, 'subverter'),
  /** Reforma §Conversao: sem alvo (ou alvo = si) paga 1 e troca a propria religiao; alvo vivo paga 2 e troca a dele. */
  conversao: (c, alvo?: string | null) => {
    const { G, ctx, playerID } = c;
    if (G.etapa !== 'acao' || playerID !== ctx.currentPlayer || !G.reforma || !G.religiao) return INVALID_MOVE;
    const eu = G.jogadores[playerID];
    if (eu.moedas >= 10) return INVALID_MOVE; // §Turno: Golpe obrigatorio com 10+
    const quem = alvo == null || alvo === playerID ? playerID : alvo;
    if (!G.jogadores[quem] || !vivo(G, quem)) return INVALID_MOVE;
    const custo = quem === playerID ? 1 : 2;
    if (eu.moedas < custo) return INVALID_MOVE;
    eu.moedas -= custo;
    G.asilo = (G.asilo ?? 0) + custo; // Reforma §Conversao: moedas vao ao Asilo
    G.religiao[quem] = G.religiao[quem] === 'catolico' ? 'protestante' : 'catolico';
    fimTurno(c);
  },
  redistribuicao: (c, doador?: string | null, receptor?: string | null) => {
    const { G, ctx } = c;
    if (G.etapa !== 'acao' || c.playerID !== ctx.currentPlayer) return INVALID_MOVE;
    // Promo §Benfeitor: entre jogadores vivos (inclui o ator); todos iguais = sem efeito -> invalido.
    const v = vivos(G, ctx);
    const m = (p: string) => G.jogadores[p].moedas;
    const max = Math.max(...v.map(m));
    const min = Math.min(...v.map(m));
    if (max === min) return INVALID_MOVE;
    const d = escolherEmpate(v.filter((p) => m(p) === max), doador);
    const r = escolherEmpate(v.filter((p) => m(p) === min), receptor);
    if (!d || !r) return INVALID_MOVE;
    return declarar(c, 'redistribuicao', undefined, { redistribuicao: { doador: d, receptor: r } });
  },
};

function passar(c: Ctx2) {
  const pend = c.G.pendente;
  if (!pend || (c.G.etapa !== 'responderAcao' && c.G.etapa !== 'responderBloqueio')) return INVALID_MOVE;
  if (!respondentes(c.G, c.ctx).includes(c.playerID)) return INVALID_MOVE;
  pend.passaram.push(c.playerID);
  abrirJanela(c);
}

const responderAcao: Record<string, Move> = {
  passar,
  // §Contestacao: qualquer jogador contesta a declaracao de personagem.
  contestar: (c) => {
    const { G, playerID, random } = c;
    const pend = G.pendente;
    if (G.etapa !== 'responderAcao' || !pend || pend.contestada) return INVALID_MOVE;
    if (!respondentes(G, c.ctx).includes(playerID)) return INVALID_MOVE;
    if (pend.acao === 'corrupcao') {
      // Reforma §Corrupcao: contestador acusa o ator de TER a carta da vaga do Duque.
      const carta = CARTA_CORRUPCAO(opcoes(G));
      const minhas = ocultas(G.jogadores[pend.ator]);
      const possui = minhas.some((x) => x.id === carta);
      pend.contestada = true;
      if (possui) {
        // Deve admitir: nada pego (Asilo fica), ator perde 1 (escolhe qual); contestador nada perde.
        G.contestacao = { n: (G.contestacao?.n ?? 0) + 1, quem: playerID, acusado: pend.ator, carta, verdade: false, negacao: true };
        G.perdas = [pend.ator];
        G.aposPerdas = 'fimTurno';
      } else {
        // Mostra as ocultas, que vao a Corte e sao substituidas ao acaso; contestador perde 1; Corrupcao resolve.
        const mostradas = minhas.map((x) => x.id as CartaId);
        G.contestacao = { n: (G.contestacao?.n ?? 0) + 1, quem: playerID, acusado: pend.ator, carta, verdade: true, negacao: true, mostradas };
        G.corte.push(...mostradas);
        G.corte = random.Shuffle(G.corte);
        for (const x of minhas) x.id = G.corte.pop()!;
        G.perdas = [playerID];
        G.aposPerdas = 'executar';
      }
      return prosseguir(c);
    }
    const carta = personagemDaAcao(pend.acao);
    if (!carta) return INVALID_MOVE; // acao geral nao e contestavel
    const verdade = provarCarta(G, pend.ator, carta, random);
    G.contestacao = { n: (G.contestacao?.n ?? 0) + 1, quem: playerID, acusado: pend.ator, carta, verdade };
    if (verdade) {
      // Contestador errado perde 1; acao segue (ainda pode ser bloqueada).
      pend.contestada = true;
      pend.passaram = [];
      G.perdas = [playerID];
      G.aposPerdas = 'reabrirAcao';
    } else {
      // Blefe: ator perde 1, acao falha, custo devolvido.
      G.jogadores[pend.ator].moedas += ACOES[pend.acao].custo;
      G.perdas = [pend.ator];
      G.aposPerdas = 'fimTurno';
    }
    prosseguir(c);
  },
  // §Bloqueios: Duque x Ajuda Externa; Condessa x Assassinar; Capitao/Embaixador x Extorquir.
  bloquear: (c, carta: CartaId) => {
    const { G, playerID } = c;
    const pend = G.pendente;
    if (G.etapa !== 'responderAcao' || !pend) return INVALID_MOVE;
    if (!respondentes(G, c.ctx).includes(playerID)) return INVALID_MOVE;
    // So cartas desta partida (Promo §Acoes contrarias: Bufao x Extorquir/Desordem; Burocrata x Ajuda Externa; Benfeitor x Redistribuicao).
    if (!bloqueadoresDe(pend.acao, opcoes(G)).includes(carta)) return INVALID_MOVE;
    // Com alvo, so o alvo bloqueia; sem alvo (Ajuda Externa, Redistribuicao), qualquer um.
    if (ACOES[pend.acao].temAlvo && playerID !== pend.alvo) return INVALID_MOVE;
    // Reforma §Religiao: nao bloqueia a Ajuda Externa de quem e da mesma religiao.
    if (pend.acao === 'ajudaExterna' && religiaoImpede(G, playerID, pend.ator)) return INVALID_MOVE;
    pend.cartaBloqueio = carta;
    if (pend.acao === 'taxar') {
      // Inquisicao §Taxar: varios podem alegar; a janela fecha quando todos responderam e vale o de menos moedas.
      (pend.alegantes ??= []).push(playerID);
      return abrirJanela(c);
    }
    pend.bloqueador = playerID;
    pend.passaram = [];
    G.etapa = 'responderBloqueio';
    abrirJanela(c);
  },
};

/** Setup oficial de 2 jogadores: cada um guarda 1 carta do seu conjunto (o resto sai do jogo). */
const escolhaInicial: Record<string, Move> = {
  escolher: (c, id: CartaId) => {
    const { G, playerID } = c;
    if (G.etapa !== 'escolhaInicial' || !G.escolhaInicial?.includes(playerID)) return INVALID_MOVE;
    if (!cartasDoJogo(opcoes(G)).includes(id)) return INVALID_MOVE;
    G.jogadores[playerID].cartas.push({ id, revelada: false });
    G.escolhaInicial = G.escolhaInicial.filter((p) => p !== playerID);
    c.events.endStage();
    if (!G.escolhaInicial.length) {
      G.escolhaInicial = undefined;
      G.etapa = 'acao';
    }
  },
};

const escolherAlegante: Record<string, Move> = {
  escolher: (c, quem: string) => {
    const pend = c.G.pendente;
    if (c.G.etapa !== 'escolherAlegante' || !pend?.empate?.includes(quem) || c.playerID !== pend.ator) return INVALID_MOVE;
    aceitarAlegante(c, quem);
  },
};

const responderBloqueio: Record<string, Move> = {
  passar,
  // §Bloqueios: "O bloqueio tambem pode ser contestado".
  contestar: (c) => {
    const { G, playerID, random } = c;
    const pend = G.pendente;
    if (G.etapa !== 'responderBloqueio' || !pend) return INVALID_MOVE;
    if (!respondentes(G, c.ctx).includes(playerID)) return INVALID_MOVE;
    const verdade = provarCarta(G, pend.bloqueador!, pend.cartaBloqueio!, random);
    G.contestacao = { n: (G.contestacao?.n ?? 0) + 1, quem: playerID, acusado: pend.bloqueador!, carta: pend.cartaBloqueio!, verdade };
    if (verdade) {
      G.perdas = [playerID]; // bloqueio vale
      G.aposPerdas = 'bloqueado';
    } else {
      G.perdas = [pend.bloqueador!]; // bloqueio falha, acao acontece
      G.aposPerdas = 'executar';
    }
    prosseguir(c);
  },
};

const perderInfluencia: Record<string, Move> = {
  revelar: (c, indice: number) => {
    const { G, playerID } = c;
    if (G.etapa !== 'perderInfluencia' || G.perdas[0] !== playerID) return INVALID_MOVE;
    const carta = G.jogadores[playerID].cartas[indice];
    if (!carta || carta.revelada) return INVALID_MOVE;
    revelarCarta(G, playerID, carta);
    G.perdas.shift();
    prosseguir(c);
  },
};

const trocar: Record<string, Move> = {
  /** `manter`: indices em [cartas ocultas do jogador..., compradas...]; mantem tantas quantas tinha ocultas. */
  concluirTroca: (c, manter: number[]) => {
    const { G, playerID, random } = c;
    const pend = G.pendente;
    if (G.etapa !== 'trocar' || !pend || pend.ator !== playerID || !pend.compradas) return INVALID_MOVE;
    const minhas = ocultas(G.jogadores[playerID]);
    const pool = [...minhas.map((x) => x.id as CartaId), ...(pend.compradas as CartaId[])];
    const unicos = new Set(manter);
    if (
      !Array.isArray(manter) ||
      manter.length !== minhas.length ||
      unicos.size !== manter.length ||
      manter.some((i) => !Number.isInteger(i) || i < 0 || i >= pool.length)
    ) {
      return INVALID_MOVE;
    }
    minhas.forEach((carta, k) => (carta.id = pool[manter[k]]));
    // §Acoes de personagem: devolve 2 a Corte.
    G.corte.push(...pool.filter((_, i) => !unicos.has(i)));
    G.corte = random.Shuffle(G.corte);
    fimTurno(c);
  },
};

const examinarEntrega: Record<string, Move> = {
  /** O alvo escolhe qual carta oculta entregar ao Inquisidor. */
  entregar: (c, indice: number) => {
    const { G, playerID } = c;
    const pend = G.pendente;
    if (G.etapa !== 'examinarEntrega' || !pend || pend.alvo !== playerID) return INVALID_MOVE;
    const carta = G.jogadores[playerID].cartas[indice];
    if (!carta || carta.revelada) return INVALID_MOVE;
    pend.exame = { idx: indice, carta: carta.id };
    G.etapa = 'examinarDecisao';
    c.events.setActivePlayers({ value: { [pend.ator]: 'examinarDecisao' } });
  },
};

const examinarDecisao: Record<string, Move> = {
  /** O Inquisidor viu a carta: devolve (false) ou obriga o alvo a trocar por outra da Corte (true). */
  decidir: (c, trocar: boolean) => {
    const { G, playerID, random } = c;
    const pend = G.pendente;
    if (G.etapa !== 'examinarDecisao' || !pend?.exame || pend.ator !== playerID || typeof trocar !== 'boolean') return INVALID_MOVE;
    const carta = G.jogadores[pend.alvo!].cartas[pend.exame.idx];
    if (trocar) {
      G.corte.push(carta.id);
      G.corte = random.Shuffle(G.corte);
      carta.id = G.corte.pop()!;
    }
    G.examinou = { n: (G.examinou?.n ?? 0) + 1, ator: pend.ator, alvo: pend.alvo!, trocou: trocar };
    fimTurno(c);
  },
};

const desordemEntrega: Record<string, Move> = {
  /** Promo §Desordem: o alvo escolhe qual carta oculta entregar ao Bufao. */
  entregarDesordem: (c, indice: number) => {
    const { G, playerID } = c;
    const pend = G.pendente;
    if (G.etapa !== 'desordemEntrega' || !pend || pend.alvo !== playerID) return INVALID_MOVE;
    const carta = G.jogadores[playerID].cartas[indice];
    if (!carta || carta.revelada) return INVALID_MOVE;
    pend.tomada = { idx: indice, carta: carta.id };
    G.etapa = 'desordemTroca';
    c.events.setActivePlayers({ value: { [pend.ator]: 'desordemTroca' } });
  },
};

const desordemTroca: Record<string, Move> = {
  /**
   * Promo §Desordem. Opcoes = [carta da Corte (0), carta do alvo (1, se entregue)].
   * `trocaIndiceMao`: indice em G.jogadores[ator].cartas (oculta) a trocar pela opcao `pegar`; null = nao troca.
   * `paraAlvo`: qual opcao (apos a troca) volta ao alvo, na mesma posicao; a outra vai a Corte (embaralha).
   * Defaults: pegar=0 (Corte), paraAlvo=1 (o que estiver no lugar da carta do alvo). Sem carta do alvo (bloqueada): so a opcao 0.
   */
  concluirDesordem: (c, trocaIndiceMao?: number | null, pegarArg?: number | null, paraAlvoArg?: number | null) => {
    const { G, playerID, random } = c;
    const pend = G.pendente;
    if (G.etapa !== 'desordemTroca' || !pend || pend.ator !== playerID || !pend.compradas?.length) return INVALID_MOVE;
    const pegar = pegarArg ?? 0;
    const paraAlvo = paraAlvoArg ?? 1;
    const opcoesCartas: CartaId[] = [pend.compradas[0] as CartaId];
    if (pend.tomada) opcoesCartas.push(pend.tomada.carta as CartaId);
    const valido = (i: number) => Number.isInteger(i) && i >= 0 && i < opcoesCartas.length;
    if (!valido(pegar) || (pend.tomada && !valido(paraAlvo))) return INVALID_MOVE;
    const trocou = trocaIndiceMao != null;
    if (trocaIndiceMao != null) {
      const minha = G.jogadores[playerID].cartas[trocaIndiceMao];
      if (!Number.isInteger(trocaIndiceMao) || !minha || minha.revelada) return INVALID_MOVE;
      const pegou = opcoesCartas[pegar];
      opcoesCartas[pegar] = minha.id as CartaId;
      minha.id = pegou;
    }
    if (pend.tomada) {
      G.jogadores[pend.alvo!].cartas[pend.tomada.idx].id = opcoesCartas[paraAlvo];
      G.corte.push(opcoesCartas[1 - paraAlvo]);
    } else G.corte.push(opcoesCartas[0]);
    G.corte = random.Shuffle(G.corte);
    G.desordenou = { n: (G.desordenou?.n ?? 0) + 1, ator: pend.ator, alvo: pend.alvo!, bloqueada: !pend.tomada, trocou };
    fimTurno(c);
  },
};

/** Burgues: os demais vivos declaram (ou nao) influenciar o Burgues. */
function responderDeclaracao(c: Ctx2, declara: boolean) {
  const { G, ctx, playerID } = c;
  const pend = G.pendente;
  const d = pend?.dividendos;
  if (G.etapa !== 'dividendosDeclarar' || !pend || !d) return INVALID_MOVE;
  if (playerID === pend.ator || !vivo(G, playerID) || !ctx.playOrder.includes(playerID)) return INVALID_MOVE;
  if (d.declarantes.includes(playerID) || pend.passaram.includes(playerID)) return INVALID_MOVE;
  if (declara) d.declarantes.push(playerID);
  else pend.passaram.push(playerID);
  abrirDeclaracoes(c);
}

const dividendosDeclarar: Record<string, Move> = {
  declararDividendos: (c) => responderDeclaracao(c, true),
  passarDividendos: (c) => responderDeclaracao(c, false),
};

const dividendosContestar: Record<string, Move> = {
  passar: (c) => {
    const { G, ctx, playerID } = c;
    const pend = G.pendente;
    if (G.etapa !== 'dividendosContestar' || !pend?.dividendos) return INVALID_MOVE;
    if (!contestadoresDiv(G, ctx).includes(playerID)) return INVALID_MOVE;
    pend.passaram.push(playerID);
    janelaDividendos(c);
  },
  // §Contestacao aplicada a reivindicacao atual (fila[0]) de influenciar o Burgues.
  contestar: (c) => {
    const { G, ctx, playerID, random } = c;
    const pend = G.pendente;
    if (G.etapa !== 'dividendosContestar' || !pend?.dividendos) return INVALID_MOVE;
    if (!contestadoresDiv(G, ctx).includes(playerID)) return INVALID_MOVE;
    const acusado = pend.dividendos.fila[0];
    const verdade = provarCarta(G, acusado, 'burgues', random);
    G.contestacao = { n: (G.contestacao?.n ?? 0) + 1, quem: playerID, acusado, carta: 'burgues', verdade };
    avancarDiv(pend, verdade);
    if (verdade) {
      G.perdas = [playerID]; // contestador errado perde 1; reivindicacao vale
      G.aposPerdas = 'dividendos';
    } else {
      G.perdas = [acusado];
      // Promo §Dividendos: ator pego no blefe -> acao inteira falha (ninguem recebe).
      G.aposPerdas = acusado === pend.ator ? 'fimTurno' : 'dividendos';
    }
    prosseguir(c);
  },
};

// ---------- jogo ----------

export const CoupGame: Game<CoupState> = {
  name: meta.id,
  // Validado pelo servidor ao criar a partida (§Componentes: 2-6 jogadores).
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: (
    { ctx, random },
    setupData?: {
      inquisidor?: boolean; embaixador?: 'bufao' | 'benfeitor'; duque?: 'burocrata' | 'burgues';
      reforma?: boolean; inquisicao?: boolean; desordemIneficaz?: boolean; setup2p?: boolean;
    },
  ) => {
    // Inquisicao: exige Inquisidor e o Duque original -> ignora promos das duas vagas.
    const inquisicao = !!setupData?.inquisicao;
    // Promo §Substituicao: uma carta por vaga; promo na vaga do Embaixador vence o Inquisidor.
    const embaixador: CartaId | undefined =
      !inquisicao && (setupData?.embaixador === 'bufao' || setupData?.embaixador === 'benfeitor') ? setupData.embaixador : undefined;
    const duque: CartaId | undefined =
      !inquisicao && (setupData?.duque === 'burocrata' || setupData?.duque === 'burgues') ? setupData.duque : undefined;
    const inquisidor = inquisicao || (!embaixador && !!setupData?.inquisidor);
    const reforma = !!setupData?.reforma;
    const desordemIneficaz = !!setupData?.desordemIneficaz && embaixador === 'bufao';
    // §Preparacao 1: 15 cartas embaralhadas, 2 ocultas por jogador, resto e a Corte.
    const baralho: CartaId[] = random.Shuffle(
      cartasDoJogo({ inquisidor, embaixador, duque }).flatMap((id) => Array<CartaId>(COPIAS_POR_CARTA).fill(id)),
    );
    const jogadores: Record<string, Jogador> = {};
    // Setup oficial de 2 jogadores (opt-in): 3 conjuntos de 5; cada um guarda 1 do seu (escolha apos o setup)
    // e recebe 1 do terceiro conjunto embaralhado; as 3 restantes formam a Corte.
    const setup2p = !!setupData?.setup2p && ctx.numPlayers === 2;
    if (setup2p) {
      const terceiro = random.Shuffle(cartasDoJogo({ inquisidor, embaixador, duque }));
      for (const p of ctx.playOrder) jogadores[p] = { moedas: 2, cartas: [{ id: terceiro.pop()!, revelada: false }] };
      baralho.length = 0;
      baralho.push(...terceiro);
    } else {
      for (const p of ctx.playOrder) {
        jogadores[p] = {
          moedas: 2, // §Preparacao 2
          cartas: [baralho.pop()!, baralho.pop()!].map((id) => ({ id, revelada: false })),
        };
      }
    }
    // §Preparacao 4: com 2 jogadores, o primeiro comeca com 1 moeda.
    if (ctx.numPlayers === 2) jogadores[ctx.playOrder[0]].moedas = 1;
    return {
      jogadores, corte: baralho, etapa: setup2p ? 'escolhaInicial' : 'acao', pendente: null,
      ...(setup2p && { escolhaInicial: [...ctx.playOrder] }), perdas: [], aposPerdas: null, inquisidor,
      ...(embaixador && { embaixador }),
      ...(duque && { duque }),
      // Reforma §Preparacao: religioes alternadas a partir de playOrder[0] = catolico (duvidas.md); Asilo vazio.
      ...(reforma && {
        reforma: true,
        religiao: Object.fromEntries(
          ctx.playOrder.map((p, i) => [p, (i % 2 === 0 ? 'catolico' : 'protestante') as Religiao]),
        ),
        asilo: 0,
      }),
      // Inquisicao §Preparacao: marcador comeca no Inquisidor.
      ...(inquisicao && { inquisicao: true, marcador: 'inquisidor' as const }),
      ...(desordemIneficaz && { desordemIneficaz: true }),
    };
  },

  turn: {
    // Setup de 2 jogadores: os dois escolhem a carta inicial ao mesmo tempo antes do 1o turno.
    onBegin: ({ G, events }) => {
      if (G.etapa === 'escolhaInicial' && G.escolhaInicial) {
        events.setActivePlayers({ value: Object.fromEntries(G.escolhaInicial.map((p) => [p, 'escolhaInicial'])) });
      }
    },
    order: {
      first: () => 0,
      // Pula eliminados.
      next: ({ G, ctx }) => {
        for (let i = 1; i <= ctx.numPlayers; i++) {
          const pos = (ctx.playOrderPos + i) % ctx.playOrder.length;
          if (vivo(G, ctx.playOrder[pos])) return pos;
        }
        return undefined;
      },
    },
    stages: {
      responderAcao: { moves: responderAcao as any },
      responderBloqueio: { moves: responderBloqueio as any },
      escolherAlegante: { moves: escolherAlegante as any },
      escolhaInicial: { moves: escolhaInicial as any },
      perderInfluencia: { moves: perderInfluencia as any },
      trocar: { moves: trocar as any },
      examinarEntrega: { moves: examinarEntrega as any },
      examinarDecisao: { moves: examinarDecisao as any },
      desordemEntrega: { moves: desordemEntrega as any },
      desordemTroca: { moves: desordemTroca as any },
      dividendosDeclarar: { moves: dividendosDeclarar as any },
      dividendosContestar: { moves: dividendosContestar as any },
    },
  },

  moves: moves as any,

  // §Fim: vence o ultimo com influencia.
  endIf: ({ G, ctx }) => {
    const v = vivos(G, ctx);
    if (v.length === 1) return { winner: v[0] };
  },

  // Informacao oculta: cartas dos outros escondidas (reveladas visiveis), Corte e compras do Trocar ocultas.
  playerView: ({ G, ctx, playerID }) => {
    const jogadores: Record<string, Jogador> = {};
    for (const [p, j] of Object.entries(G.jogadores)) {
      jogadores[p] = {
        moedas: j.moedas,
        cartas: j.cartas.map((c) => (p === playerID || c.revelada ? c : { id: null, revelada: false })),
      };
    }
    const pend = G.pendente;
    return {
      ...G,
      blefes: ctx.gameover ? G.blefes : undefined,
      jogadores,
      corte: G.corte.map(() => null),
      pendente:
        pend && pend.ator !== playerID && (pend.compradas || pend.exame || pend.tomada)
          ? {
              ...pend,
              compradas: pend.compradas?.map(() => null),
              exame: pend.exame && { ...pend.exame, carta: null },
              // Desordem: so o ator ve as duas cartas (o alvo ve a sua na propria mao).
              tomada: pend.tomada && { ...pend.tomada, carta: null },
            }
          : pend,
    };
  },
};
