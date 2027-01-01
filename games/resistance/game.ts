import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { livre } from '../festa';
import { BARALHO_15, BARALHO_7, MAUS, type Papel, type Trama } from './cartas';
import { meta } from './meta';

// The Resistance (Don Eskridge), com as opções Avalon (papéis) e Trama (cartas). Ver docs/resistance.md.
export type Fase = 'espera' | 'trama' | 'time' | 'voto' | 'confianca' | 'holofote' | 'missao' | 'vigiar' | 'assassino' | 'fim';
/** 's' = sim no voto, sucesso na missão. '' = já escolheu, mas a escolha está escondida. */
export type Voto = 's' | 'n' | '';
export type Carta = 's' | 'f' | '';
export interface Missao { lider: string; time: string[]; sabotagens: number; falhou: boolean; aberta?: { p: string; c: Carta } }
export interface Votacao { n: number; lider: string; time: string[]; votos: Record<string, Voto>; aprovada: boolean; vetou?: string }
export interface ResistanceState {
  fase: Fase;
  avalon: boolean;
  comTrama: boolean;
  /** Papéis especiais de Avalon pedidos na sala. */
  especiais: Papel[];
  /** Na visão: só o próprio papel (todos no fim). */
  papeis: Record<string, Papel>;
  /** Só existe na visão: quem eu conheço desde o começo. */
  sabe?: Record<string, 'mau' | 'mago'>;
  /** Na visão: só no fim. */
  espioes: string[];
  lider: string;
  time: string[];
  votos: Record<string, Voto>;
  cartas: Record<string, Carta>;
  /** Times rejeitados em seguida nesta missão. */
  rejeicoes: number;
  missoes: Missao[];
  votacao: Votacao | null;
  vencedor: 'resistencia' | 'espioes' | null;
  motivo: 'missoes' | 'rejeicoes' | 'merlin' | null;
  // Trama
  baralho: Trama[];
  /** Compradas pelo líder, esperando a entrega. */
  compradas: Trama[];
  /** Cartas guardadas (abertas na mesa). */
  maos: Record<string, Trama[]>;
  /** Quem vota primeiro e aberto. */
  formadores: string[];
  /** Carta de uso imediato esperando a escolha de `quem`. */
  pendente: { k: 'ouvir' | 'abrir' | 'assumir'; quem: string } | null;
  /** Quem ainda precisa decidir se usa uma carta agora. */
  falta: string[];
  /** Já houve Líder forte desde a última votação. */
  golpe: boolean;
  holofote: string | null;
  /** Cartas de missão já olhadas nesta missão. */
  vigiados: string[];
  /** Privados: lealdades e cartas que cada um viu. */
  visto: Record<string, Record<string, 'bem' | 'mal'>>;
  espiadas: Record<string, { p: string; c: Carta; m: number }[]>;
  /** Últimos usos de cartas, públicos. */
  avisos: { k: Trama; por: string; alvo?: string }[];
}

const ESPIOES: Record<number, number> = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
const TIMES: Record<number, number[]> = {
  5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5],
};
export const qtdEspioes = (n: number) => ESPIOES[n];
export const tamanhos = (n: number) => TIMES[n];
/** Sabotagens necessárias para a missão `i` (0 a 4) falhar: só a 4ª, com 7 ou mais, pede 2. */
export const precisa = (n: number, i: number) => (i === 3 && n >= 7 ? 2 : 1);
const compra = (n: number) => (n <= 6 ? 1 : n <= 8 ? 2 : 3);

type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: ResistanceState; ctx: Ctx; playerID: string; random: Random };

const seguinte = (ctx: Ctx, p: string) => ctx.playOrder[(ctx.playOrder.indexOf(p) + 1) % ctx.playOrder.length];
export const vizinhos = (ordem: string[], p: string) => {
  const i = ordem.indexOf(p);
  return [ordem[(i + ordem.length - 1) % ordem.length], ordem[(i + 1) % ordem.length]];
};
const donos = (G: ResistanceState, ctx: Ctx, k: Trama) => ctx.playOrder.filter((p) => G.maos[p]?.includes(k));
function gastar(G: ResistanceState, p: string, k: Trama, alvo?: string) {
  G.maos[p].splice(G.maos[p].indexOf(k), 1);
  G.avisos = [...G.avisos, { k, por: p, alvo }].slice(-3);
}
const lado = (G: ResistanceState, p: string) => (MAUS.includes(G.papeis[p]) ? 'mal' : 'bem') as 'bem' | 'mal';
const mostrar = (G: ResistanceState, quemVe: string, de: string) => { (G.visto[quemVe] ??= {})[de] = lado(G, de); };

function acabar(G: ResistanceState, v: 'resistencia' | 'espioes', motivo: NonNullable<ResistanceState['motivo']>) {
  G.vencedor = v;
  G.motivo = motivo;
  G.falta = [];
  G.cartas = {};
  G.fase = 'fim';
}
/** Começa a vez de um líder: limpa a mesa e abre a janela do Líder forte. */
function abrirVez(G: ResistanceState, ctx: Ctx) {
  G.time = [];
  G.votos = {};
  G.cartas = {};
  G.holofote = null;
  G.vigiados = [];
  G.falta = G.golpe ? [] : donos(G, ctx, 'lider').filter((p) => p !== G.lider);
}
function novaMissao(G: ResistanceState, ctx: Ctx) {
  G.compradas = G.comTrama ? G.baralho.splice(0, compra(ctx.numPlayers)) : [];
  G.fase = G.compradas.length ? 'trama' : 'time';
  abrirVez(G, ctx);
}
function rejeitar(G: ResistanceState, ctx: Ctx) {
  if (++G.rejeicoes >= 5) return acabar(G, 'espioes', 'rejeicoes');
  G.lider = seguinte(ctx, G.lider);
  G.fase = 'time';
  abrirVez(G, ctx);
}
function abrirMissao(G: ResistanceState) { G.falta = []; G.fase = 'missao'; }
/** Equipe confirmada: só aqui as rejeições zeram. */
function confirmar(G: ResistanceState, ctx: Ctx) {
  G.rejeicoes = 0;
  G.cartas = {};
  G.falta = donos(G, ctx, 'holofote');
  G.fase = 'holofote';
  if (!G.falta.length) abrirMissao(G);
}
function resolver(G: ResistanceState, ctx: Ctx) {
  const sabotagens = Object.values(G.cartas).filter((x) => x === 'f').length;
  // A carta do holofote fica registrada: a mesa é limpa logo em seguida.
  const aberta = G.holofote ? { p: G.holofote, c: G.cartas[G.holofote] } : undefined;
  G.missoes.push({ lider: G.lider, time: [...G.time], sabotagens, falhou: sabotagens >= precisa(ctx.numPlayers, G.missoes.length), ...(aberta && { aberta }) });
  const falhas = G.missoes.filter((m) => m.falhou).length;
  if (falhas >= 3) return acabar(G, 'espioes', 'missoes');
  if (G.missoes.length - falhas >= 3) {
    if (!G.avalon) return acabar(G, 'resistencia', 'missoes');
    G.falta = [];
    G.cartas = {};
    G.fase = 'assassino';
    return;
  }
  G.lider = seguinte(ctx, G.lider);
  novaMissao(G, ctx);
}
/** Segue depois que alguém decidiu (ou passou) numa janela. */
function fecharJanela(G: ResistanceState, ctx: Ctx) {
  if (G.falta.length) return;
  if (G.fase === 'confianca') confirmar(G, ctx);
  else if (G.fase === 'holofote') abrirMissao(G);
  else if (G.fase === 'vigiar') resolver(G, ctx);
}
const fimDaEntrega = (G: ResistanceState) => { if (!G.compradas.length && !G.pendente) G.fase = 'time'; };

function distribuir(G: ResistanceState, ctx: Ctx, random: Random) {
  const n = ctx.numPlayers;
  const maus = ESPIOES[n];
  let bons: Papel[] = [];
  let ruins: Papel[] = [];
  if (G.avalon) {
    ruins = ['assassino', ...G.especiais.filter((p) => MAUS.includes(p))];
    bons = ['merlin', ...G.especiais.filter((p) => !MAUS.includes(p))];
  }
  while (ruins.length < maus) ruins.push(G.avalon ? 'capanga' : 'espiao');
  while (bons.length < n - maus) bons.push(G.avalon ? 'leal' : 'agente');
  const papeis = random.Shuffle([...ruins.slice(0, maus), ...bons]);
  G.papeis = Object.fromEntries(ctx.playOrder.map((p, i) => [p, papeis[i]]));
  G.espioes = ctx.playOrder.filter((p) => MAUS.includes(G.papeis[p]));
}

/** O que `eu` sabe na largada (os papéis completos só existem no servidor). */
function conhecidos(G: ResistanceState, eu: string): Record<string, 'mau' | 'mago'> {
  const meu = G.papeis[eu];
  if (!meu) return {};
  const outros = Object.keys(G.papeis).filter((p) => p !== eu);
  const marcar = (l: string[], v: 'mau' | 'mago') => Object.fromEntries(l.map((p) => [p, v]));
  if (meu === 'merlin') return marcar(outros.filter((p) => MAUS.includes(G.papeis[p]) && G.papeis[p] !== 'mordred'), 'mau');
  if (meu === 'percival') return marcar(outros.filter((p) => G.papeis[p] === 'merlin' || G.papeis[p] === 'morgana'), 'mago');
  if (MAUS.includes(meu) && meu !== 'oberon') return marcar(outros.filter((p) => MAUS.includes(G.papeis[p]) && G.papeis[p] !== 'oberon'), 'mau');
  return {};
}

export const ResistanceGame: Game<ResistanceState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }, d?: unknown) => {
    const o = (d ?? {}) as Record<string, unknown>;
    const avalon = o.modo === 'avalon';
    // O Assassino já ocupa um lugar do Mal: os outros especiais maus só entram se couberem.
    const ruins = (['morgana', 'mordred', 'oberon'] as const).filter((p) => o[p] === true).slice(0, ESPIOES[ctx.numPlayers] - 1);
    return {
      fase: 'espera', avalon, comTrama: o.trama === true, especiais: avalon ? [...(o.percival === true ? ['percival' as const] : []), ...ruins] : [],
      papeis: {}, espioes: [], lider: '0', time: [], votos: {}, cartas: {}, rejeicoes: 0, missoes: [], votacao: null, vencedor: null, motivo: null,
      baralho: [], compradas: [], maos: Object.fromEntries(ctx.playOrder.map((p) => [p, []])), formadores: [], pendente: null, falta: [], golpe: false,
      holofote: null, vigiados: [], visto: {}, espiadas: {}, avisos: [],
    };
  },
  turn: { activePlayers: ActivePlayers.ALL },
  // Também roda no navegador sobre o estado já filtrado: precisa dar o mesmo resultado na segunda vez.
  playerView: ({ G, playerID }) => {
    const fim = G.fase === 'fim';
    const eu = playerID ?? '';
    const meu = <T,>(o: Record<string, T>) => (eu in o ? { [eu]: o[eu] } : {}) as Record<string, T>;
    const esconder = <T extends string>(o: Record<string, T>, aberto: (p: string) => boolean) => Object.fromEntries(Object.entries(o).map(([p, v]) => [p, p === eu || aberto(p) ? v : ''])) as Record<string, T>;
    return {
      ...G,
      sabe: G.sabe ?? conhecidos(G, eu),
      papeis: fim ? G.papeis : meu(G.papeis),
      espioes: fim ? G.espioes : [],
      baralho: [],
      votos: G.fase === 'voto' ? esconder(G.votos, (p) => G.formadores.includes(p)) : G.votos,
      // Cartas de missão nunca são reveladas por pessoa, só a de quem está no holofote.
      cartas: esconder(G.cartas, (p) => p === G.holofote),
      visto: meu(G.visto),
      espiadas: meu(G.espiadas),
    };
  },
  moves: {
    comecar: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      distribuir(G, ctx, random);
      G.lider = random.Shuffle([...ctx.playOrder])[0];
      if (G.comTrama) G.baralho = random.Shuffle([...(ctx.numPlayers <= 6 ? BARALHO_7 : BARALHO_15)]);
      novaMissao(G, ctx);
    }),
    /** O líder entrega a carta comprada `i` a outra pessoa. */
    dar: livre(({ G, ctx, playerID }: C, i: unknown, alvo: unknown) => {
      if (G.fase !== 'trama' || playerID !== G.lider || G.falta.length || G.pendente) return INVALID_MOVE;
      if (typeof i !== 'number' || !G.compradas[i] || typeof alvo !== 'string' || alvo === playerID || !ctx.playOrder.includes(alvo)) return INVALID_MOVE;
      const [k] = G.compradas.splice(i, 1);
      G.avisos = [...G.avisos, { k, por: playerID, alvo }].slice(-3);
      if (k === 'opiniao') { if (!G.formadores.includes(alvo)) G.formadores.push(alvo); }
      else if (k === 'confiar') mostrar(G, alvo, playerID);
      else if (k === 'ouvir' || k === 'abrir') G.pendente = { k, quem: alvo };
      else if (k === 'assumir') { if (ctx.playOrder.some((p) => p !== alvo && G.maos[p].length)) G.pendente = { k, quem: alvo }; }
      else G.maos[alvo].push(k);
      fimDaEntrega(G);
    }),
    /** Resolve a carta de uso imediato: quem olhar, a quem mostrar ou de quem pegar (carta `i`). */
    escolher: livre(({ G, ctx, playerID }: C, alvo: unknown, i: unknown) => {
      const pd = G.pendente;
      if (G.fase !== 'trama' || !pd || pd.quem !== playerID || typeof alvo !== 'string' || alvo === playerID || !ctx.playOrder.includes(alvo)) return INVALID_MOVE;
      if (pd.k === 'ouvir') { if (!vizinhos(ctx.playOrder, playerID).includes(alvo)) return INVALID_MOVE; mostrar(G, playerID, alvo); }
      else if (pd.k === 'abrir') mostrar(G, alvo, playerID);
      else {
        if (typeof i !== 'number' || !G.maos[alvo][i]) return INVALID_MOVE;
        const [k] = G.maos[alvo].splice(i, 1);
        G.maos[playerID].push(k);
      }
      G.pendente = null;
      fimDaEntrega(G);
    }),
    /** Usa a carta que a janela aberta permite. */
    usar: livre(({ G, ctx, playerID }: C, alvo: unknown) => {
      if (!G.falta.includes(playerID)) return INVALID_MOVE;
      if (G.fase === 'trama' || G.fase === 'time') {
        gastar(G, playerID, 'lider');
        G.lider = playerID;
        G.golpe = true;
        G.falta = [];
      } else if (G.fase === 'confianca') {
        gastar(G, playerID, 'semconfianca');
        if (G.votacao) G.votacao.vetou = playerID;
        rejeitar(G, ctx);
      } else if (G.fase === 'holofote') {
        if (typeof alvo !== 'string' || !G.time.includes(alvo)) return INVALID_MOVE;
        gastar(G, playerID, 'holofote', alvo);
        G.holofote = alvo;
        abrirMissao(G);
      } else if (G.fase === 'vigiar') {
        if (typeof alvo !== 'string' || alvo === playerID || !G.time.includes(alvo) || G.vigiados.includes(alvo)) return INVALID_MOVE;
        gastar(G, playerID, 'vigiar', alvo);
        G.vigiados.push(alvo);
        (G.espiadas[playerID] ??= []).push({ p: alvo, c: G.cartas[alvo], m: G.missoes.length + 1 });
        G.falta = G.falta.filter((p) => p !== playerID);
        fecharJanela(G, ctx);
      } else return INVALID_MOVE;
    }),
    passar: livre(({ G, ctx, playerID }: C) => {
      if (!G.falta.includes(playerID)) return INVALID_MOVE;
      G.falta = G.falta.filter((p) => p !== playerID);
      fecharJanela(G, ctx);
    }),
    propor: livre(({ G, ctx, playerID }: C, ids: unknown) => {
      if (G.fase !== 'time' || playerID !== G.lider || G.falta.length || !Array.isArray(ids)) return INVALID_MOVE;
      const time = ctx.playOrder.filter((p) => ids.includes(p));
      const n = TIMES[ctx.numPlayers][G.missoes.length];
      if (ids.length !== n || time.length !== n) return INVALID_MOVE;
      G.time = time;
      G.votos = {};
      G.fase = 'voto';
    }),
    /** Pode trocar enquanto faltar alguém (menos quem vota aberto); revela tudo junto. Empate rejeita. */
    votar: livre(({ G, ctx, playerID }: C, v: unknown) => {
      if (G.fase !== 'voto' || (v !== 's' && v !== 'n') || !ctx.playOrder.includes(playerID)) return INVALID_MOVE;
      if (G.formadores.includes(playerID) ? playerID in G.votos : !G.formadores.every((p) => p in G.votos)) return INVALID_MOVE;
      G.votos[playerID] = v;
      if (!ctx.playOrder.every((p) => p in G.votos)) return;
      const sim = Object.values(G.votos).filter((x) => x === 's').length;
      const aprovada = sim * 2 > ctx.numPlayers;
      G.votacao = { n: (G.votacao?.n ?? 0) + 1, lider: G.lider, time: [...G.time], votos: { ...G.votos }, aprovada };
      G.golpe = false;
      if (!aprovada) return rejeitar(G, ctx);
      G.falta = donos(G, ctx, 'semconfianca');
      G.fase = 'confianca';
      fecharJanela(G, ctx);
    }, true),
    /** `redact`: a carta não pode ir para o histórico dos outros. */
    jogar: livre(({ G, ctx, playerID }: C, c: unknown) => {
      if (G.fase !== 'missao' || (c !== 's' && c !== 'f') || !G.time.includes(playerID) || playerID in G.cartas) return INVALID_MOVE;
      if (c === 'f' && !MAUS.includes(G.papeis[playerID])) return INVALID_MOVE;
      G.cartas[playerID] = c;
      if (!G.time.every((p) => p in G.cartas)) return;
      G.falta = donos(G, ctx, 'vigiar');
      G.fase = 'vigiar';
      fecharJanela(G, ctx);
    }, true),
    /** Avalon: o Assassino tem uma chance de achar Merlin. */
    assassinar: livre(({ G, ctx, playerID }: C, alvo: unknown) => {
      if (G.fase !== 'assassino' || G.papeis[playerID] !== 'assassino' || typeof alvo !== 'string' || alvo === playerID || !ctx.playOrder.includes(alvo)) return INVALID_MOVE;
      if (G.papeis[alvo] === 'merlin') acabar(G, 'espioes', 'merlin');
      else acabar(G, 'resistencia', 'missoes');
    }),
  },
  endIf: ({ G, ctx }) => {
    if (G.fase !== 'fim') return undefined;
    return { vencedores: ctx.playOrder.filter((p) => G.espioes.includes(p) === (G.vencedor === 'espioes')) };
  },
};
