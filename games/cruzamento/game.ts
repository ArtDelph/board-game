import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, livre, opcao, type ComRelogio } from '../festa';
import { meta } from './meta';
import { PALAVRAS } from './palavras';

export const LETRAS = 'ABCDE';
export const MAX_DICA = 20;
/** Casa = linha * n + coluna. */
export const nomeCasa = (casa: number, n: number) => `${LETRAS[casa % n]}${Math.floor(casa / n) + 1}`;

export interface CruzamentoState extends ComRelogio {
  fase: 'espera' | 'jogo' | 'fim';
  grade: number;
  segundos: number;
  cols: string[];
  lins: string[];
  /** SEGREDO. */
  baralho: number[];
  restam: number;
  /** Só uma casa em jogo: quem dá a dica nesta rodada. */
  vez: string;
  /** Jogada com rodada velha não vale. */
  rodada: number;
  /** SEGREDO: a coordenada da rodada, só quem está na vez vê. */
  carta: number | null;
  dica: { texto: string; marca: number | null } | null;
  /** Casas acertadas e a dica que acertou. */
  casas: Record<number, string>;
  acertos: number;
  erros: number;
  /** Última rodada; casa null = vez passada. No erro, a coordenada verdadeira não aparece. */
  ultimo: { p: string; texto: string; casa: number | null; ok: boolean } | null;
}

/** Motivo de a dica não valer, ou null. */
export function problema(texto: string, palavras: string[]): string | null {
  const t = texto.trim();
  if (!t) return 'Escreva uma dica.';
  if (/\s/.test(t)) return 'Uma palavra só.';
  if (t.length > MAX_DICA || !/^\p{L}+(-\p{L}+)*$/u.test(t)) return 'Use só letras (até 20).';
  const c = chave(t);
  if (!c) return 'Use só letras (até 20).';
  const usada = palavras.find((p) => c.includes(chave(p)));
  return usada ? `Não pode usar "${usada}", que está na grade.` : null;
}

type C = { G: CruzamentoState; ctx: Ctx; playerID: string };

/** Tempo esgotado: a jogada atrasada só encerra a partida. */
function venceu(G: CruzamentoState) {
  if (!acabou(G)) return false;
  G.fase = 'fim';
  return true;
}
/** Quem não é a vez age sobre a rodada atual. */
const doGrupo = (G: CruzamentoState, playerID: string, rodada: unknown) => G.fase === 'jogo' && playerID !== G.vez && rodada === G.rodada;
const valeCasa = (G: CruzamentoState, casa: unknown): casa is number =>
  Number.isInteger(casa) && (casa as number) >= 0 && (casa as number) < G.grade * G.grade && G.casas[casa as number] === undefined;
function comprar(G: CruzamentoState) {
  G.carta = G.baralho.pop() ?? null;
  G.restam = G.baralho.length;
}
function proxima(G: CruzamentoState, ctx: Ctx) {
  G.vez = ctx.playOrder[(ctx.playOrder.indexOf(G.vez) + 1) % ctx.playOrder.length];
  G.rodada += 1;
  G.dica = null;
  comprar(G);
  if (G.carta === null) G.fase = 'fim';
}

export const CruzamentoGame: Game<CruzamentoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, d?: unknown) => {
    const grade = opcao(d, 'grade', 4, 3, 5);
    const palavras = random.Shuffle(PALAVRAS).slice(0, grade * 2);
    const G: CruzamentoState = {
      fase: 'espera', fim: null, grade, segundos: opcao(d, 'segundos', 0, 0, 1800),
      cols: palavras.slice(0, grade), lins: palavras.slice(grade),
      baralho: random.Shuffle(Array.from({ length: grade * grade }, (_, i) => i)), restam: 0,
      vez: ctx.playOrder[0], rodada: 1, carta: null, dica: null,
      casas: {}, acertos: 0, erros: 0, ultimo: null,
    };
    comprar(G);
    return G;
  },
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => ({
    ...G,
    baralho: [],
    carta: playerID === G.vez ? G.carta : null,
    agora: hora(G),
  }),
  moves: {
    comecar: livre(({ G }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      G.fase = 'jogo';
      G.fim = G.segundos ? em(G.segundos) : null;
    }),
    dica: livre(({ G, playerID }: C, texto: unknown) => {
      if (G.fase !== 'jogo') return INVALID_MOVE;
      if (venceu(G)) return;
      if (playerID !== G.vez || G.dica || typeof texto !== 'string' || problema(texto, [...G.cols, ...G.lins])) return INVALID_MOVE;
      G.dica = { texto: texto.trim(), marca: null };
    }),
    marcar: livre(({ G, playerID }: C, rodada: unknown, casa: unknown) => {
      if (venceu(G)) return;
      if (!doGrupo(G, playerID, rodada) || !G.dica || !valeCasa(G, casa)) return INVALID_MOVE;
      G.dica.marca = casa;
    }),
    confirmar: livre(({ G, ctx, playerID }: C, rodada: unknown, casa: unknown) => {
      if (venceu(G)) return;
      if (!doGrupo(G, playerID, rodada) || !G.dica || !valeCasa(G, casa) || G.dica.marca !== casa) return INVALID_MOVE;
      const { texto } = G.dica, ok = G.carta === casa;
      if (ok) {
        G.casas[casa] = texto;
        G.acertos += 1;
      } else G.erros += 1;
      G.ultimo = { p: G.vez, texto, casa, ok };
      proxima(G, ctx);
    }),
    /** Quem dá a dica caiu: o grupo passa a vez. A carta volta ao baralho, sem custar ponto. */
    pular: livre(({ G, ctx, playerID, random }: C & { random: { Shuffle: <T>(a: T[]) => T[] } }, rodada: unknown) => {
      if (venceu(G)) return;
      if (!doGrupo(G, playerID, rodada) || G.dica) return INVALID_MOVE;
      G.baralho = random.Shuffle([...G.baralho, G.carta!]);
      G.ultimo = { p: G.vez, texto: '', casa: null, ok: false };
      proxima(G, ctx);
    }),
    /** Qualquer um avisa que o tempo pode ter acabado; só o servidor decide. */
    tique: livre(({ G }: C) => {
      if (G.fase !== 'jogo' || !venceu(G)) return INVALID_MOVE;
    }),
  },
  endIf: ({ G, ctx }) => (G.fase === 'fim'
    ? { vencedores: G.acertos === G.grade * G.grade ? ctx.playOrder : [], acertos: G.acertos, total: G.grade * G.grade }
    : undefined),
};
