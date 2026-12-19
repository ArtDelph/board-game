import type { Ctx, Game } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import {
  ACOES,
  CARTAS,
  COPIAS_POR_CARTA,
  IDS_CARTAS,
  cartasDoJogo,
  personagemDaAcao,
  type AcaoId,
  type CartaId,
} from './content/cartas';

// Fonte: docs/manuais/coup.md (secoes citadas como "§Secao").

export interface Carta {
  /** null no playerView quando a carta e oculta de outro jogador. */
  id: CartaId | null;
  revelada: boolean;
}

export interface Jogador {
  moedas: number;
  cartas: Carta[];
}

export type Etapa = 'acao' | 'responderAcao' | 'responderBloqueio' | 'perderInfluencia' | 'trocar' | 'examinarEntrega' | 'examinarDecisao';
type Continuacao = 'fimTurno' | 'executar' | 'reabrirAcao';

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
  /** Cartas compradas no Trocar (ocultas dos outros no playerView). */
  compradas?: (CartaId | null)[];
  /** Examinar (Inquisidor): carta entregue pelo alvo; so o ator ve o id. */
  exame?: { idx: number; carta: CartaId | null };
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
  contestacao?: { n: number; quem: string; acusado: string; carta: CartaId; verdade: boolean };
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Events = {
  endTurn: () => void;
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
  } else if (pend.contestada) {
    // §Bloqueios: apos contestacao falha so resta bloquear (so o alvo, se houver alvo).
    base = ACOES[pend.acao].temAlvo
      ? vivos(G, ctx).filter((p) => p === pend.alvo)
      : vivos(G, ctx).filter((p) => p !== pend.ator);
    if (!podeSerBloqueada(pend.acao)) base = [];
  } else {
    base = vivos(G, ctx).filter((p) => p !== pend.ator);
  }
  return base.filter((p) => !pend.passaram.includes(p));
}

const podeSerBloqueada = (acao: AcaoId) => IDS_CARTAS.some((c) => CARTAS[c].bloqueia.includes(acao));

/** Abre (ou atualiza) a janela de contestacao/bloqueio; se ninguem resta, segue. */
function abrirJanela(c: Ctx2) {
  const { G, ctx } = c;
  const lista = respondentes(G, ctx);
  if (lista.length === 0) {
    // §Bloqueios: "Se ninguem contesta o bloqueio, ele vale" -> acao falha.
    if (G.etapa === 'responderBloqueio') return fimTurno(c);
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
  }
  fimTurno(c);
}

function declarar(c: Ctx2, acao: AcaoId, alvo?: string) {
  const { G, ctx, playerID } = c;
  if (G.etapa !== 'acao' || playerID !== ctx.currentPlayer) return INVALID_MOVE;
  const eu = G.jogadores[playerID];
  // §Turno: com 10+ moedas no inicio do turno, Golpe e obrigatorio.
  if (eu.moedas >= 10 && acao !== 'golpe') return INVALID_MOVE;
  if (acao === 'trocar' ? G.inquisidor : (acao === 'trocarInq' || acao === 'examinar') && !G.inquisidor) return INVALID_MOVE;
  const def = ACOES[acao];
  if (eu.moedas < def.custo) return INVALID_MOVE;
  if (def.temAlvo) {
    if (alvo === undefined || alvo === playerID || !G.jogadores[alvo] || !vivo(G, alvo)) {
      return INVALID_MOVE;
    }
  } else alvo = undefined;

  eu.moedas -= def.custo; // §Bloqueios: custo pago mesmo se bloqueada

  if (acao === 'renda') {
    eu.moedas += 1; // §Acoes gerais: nao bloqueavel
    return fimTurno(c);
  }
  if (acao === 'golpe') {
    // §Acoes gerais: nao bloqueavel nem contestavel.
    G.perdas = [alvo!];
    G.aposPerdas = 'fimTurno';
    return prosseguir(c);
  }
  G.pendente = { ator: playerID, acao, alvo, passaram: [], contestada: false };
  G.etapa = 'responderAcao';
  abrirJanela(c);
}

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
    if (!CARTAS[carta]?.bloqueia.includes(pend.acao)) return INVALID_MOVE;
    // Com alvo, so o alvo bloqueia; Ajuda Externa, qualquer um.
    if (ACOES[pend.acao].temAlvo && playerID !== pend.alvo) return INVALID_MOVE;
    pend.bloqueador = playerID;
    pend.cartaBloqueio = carta;
    pend.passaram = [];
    G.etapa = 'responderBloqueio';
    abrirJanela(c);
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
      G.aposPerdas = 'fimTurno';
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

// ---------- jogo ----------

export const CoupGame: Game<CoupState> = {
  name: meta.id,
  // Validado pelo servidor ao criar a partida (§Componentes: 2-6 jogadores).
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,

  setup: ({ ctx, random }, setupData?: { inquisidor?: boolean }) => {
    const inquisidor = !!setupData?.inquisidor;
    // §Preparacao 1: 15 cartas embaralhadas, 2 ocultas por jogador, resto e a Corte.
    const baralho: CartaId[] = random.Shuffle(
      cartasDoJogo(inquisidor).flatMap((id) => Array<CartaId>(COPIAS_POR_CARTA).fill(id)),
    );
    const jogadores: Record<string, Jogador> = {};
    for (const p of ctx.playOrder) {
      jogadores[p] = {
        moedas: 2, // §Preparacao 2
        cartas: [baralho.pop()!, baralho.pop()!].map((id) => ({ id, revelada: false })),
      };
    }
    // §Preparacao 4: com 2 jogadores, o primeiro comeca com 1 moeda.
    if (ctx.numPlayers === 2) jogadores[ctx.playOrder[0]].moedas = 1;
    return { jogadores, corte: baralho, etapa: 'acao', pendente: null, perdas: [], aposPerdas: null, inquisidor };
  },

  turn: {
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
      perderInfluencia: { moves: perderInfluencia as any },
      trocar: { moves: trocar as any },
      examinarEntrega: { moves: examinarEntrega as any },
      examinarDecisao: { moves: examinarDecisao as any },
    },
  },

  moves: moves as any,

  // §Fim: vence o ultimo com influencia.
  endIf: ({ G, ctx }) => {
    const v = vivos(G, ctx);
    if (v.length === 1) return { winner: v[0] };
  },

  // Informacao oculta: cartas dos outros escondidas (reveladas visiveis), Corte e compras do Trocar ocultas.
  playerView: ({ G, playerID }) => {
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
      jogadores,
      corte: G.corte.map(() => null),
      pendente:
        pend && pend.ator !== playerID && (pend.compradas || pend.exame)
          ? { ...pend, compradas: pend.compradas?.map(() => null), exame: pend.exame && { ...pend.exame, carta: null } }
          : pend,
    };
  },
};
