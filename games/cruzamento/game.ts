import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, livre, opcao, type ComRelogio } from '../festa';
import { meta } from './meta';
import { PALAVRAS } from './palavras';

export const LETRAS = 'ABCDE';
export const MAX_DICA = 20;
/** Casa = linha * n + coluna. */
export const nomeCasa = (casa: number, n: number) => `${LETRAS[casa % n]}${Math.floor(casa / n) + 1}`;

export interface Dica {
  texto: string;
  /** Número único: clique velho não vale para dica nova. */
  n: number;
  marca: number | null;
}
export interface CruzamentoState extends ComRelogio {
  fase: 'espera' | 'jogo' | 'fim';
  grade: number;
  segundos: number;
  cols: string[];
  lins: string[];
  /** SEGREDO. */
  baralho: number[];
  restam: number;
  /** SEGREDO: cada um só vê a própria coordenada. */
  cartas: Record<string, number | null>;
  dicas: Record<string, Dica | null>;
  /** Casas acertadas e a dica que acertou. */
  casas: Record<number, string>;
  acertos: number;
  erros: number;
  seq: number;
  /** Última confirmação. No erro, a coordenada verdadeira não aparece. */
  ultimo: { p: string; texto: string; casa: number; ok: boolean } | null;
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
function alvo(G: CruzamentoState, ctx: Ctx, playerID: string, autor: unknown, n: unknown, casa: unknown): Dica | null {
  if (G.fase !== 'jogo' || typeof autor !== 'string' || !ctx.playOrder.includes(autor) || autor === playerID) return null;
  const d = G.dicas[autor];
  if (!d || d.n !== n || !Number.isInteger(casa)) return null;
  const c = casa as number;
  return c >= 0 && c < G.grade * G.grade && G.casas[c] === undefined ? d : null;
}
function comprar(G: CruzamentoState, p: string) {
  G.cartas[p] = G.baralho.pop() ?? null;
  G.restam = G.baralho.length;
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
      cartas: {}, dicas: Object.fromEntries(ctx.playOrder.map((p) => [p, null])),
      casas: {}, acertos: 0, erros: 0, seq: 0, ultimo: null,
    };
    for (const p of ctx.playOrder) comprar(G, p);
    return G;
  },
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => ({
    ...G,
    baralho: [],
    cartas: Object.fromEntries(Object.entries(G.cartas).map(([p, c]) => [p, p === playerID ? c : null])),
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
      if (G.cartas[playerID] == null || G.dicas[playerID] || typeof texto !== 'string' || problema(texto, [...G.cols, ...G.lins])) return INVALID_MOVE;
      G.dicas[playerID] = { texto: texto.trim(), n: ++G.seq, marca: null };
    }),
    marcar: livre(({ G, ctx, playerID }: C, autor: unknown, n: unknown, casa: unknown) => {
      if (venceu(G)) return;
      const d = alvo(G, ctx, playerID, autor, n, casa);
      if (!d) return INVALID_MOVE;
      d.marca = casa as number;
    }),
    confirmar: livre(({ G, ctx, playerID }: C, autor: unknown, n: unknown, casa: unknown) => {
      if (venceu(G)) return;
      const d = alvo(G, ctx, playerID, autor, n, casa);
      if (!d || d.marca !== casa) return INVALID_MOVE;
      const p = autor as string, c = casa as number, ok = G.cartas[p] === c;
      if (ok) {
        G.casas[c] = d.texto;
        G.acertos += 1;
        for (const o of Object.values(G.dicas)) if (o?.marca === c) o.marca = null;
      } else G.erros += 1;
      G.ultimo = { p, texto: d.texto, casa: c, ok };
      G.dicas[p] = null;
      comprar(G, p);
      if (Object.values(G.cartas).every((v) => v == null)) G.fase = 'fim';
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
