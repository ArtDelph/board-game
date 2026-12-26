import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, limpo, livre, opcao, type ComRelogio } from '../festa';
import { CATEGORIAS } from './categorias';
import { meta } from './meta';

// Na vez, diga uma coisa para cada categoria da mesa; se travar, troque a categoria com uma carta ou leve a pilha.
export interface Dita { t: string; p: string; julgada?: boolean }
/** `cartas`: a de cima (última) é a categoria que vale. */
export interface Pilha { id: number; cartas: string[]; ditas: Dita[]; feita: boolean }
export interface DizAiState extends ComRelogio {
  fase: 'espera' | 'vez' | 'fim';
  segundos: number;
  naMao: number;
  vez: string;
  mesa: Pilha[];
  /** Vazio na visão de quem não é o dono. */
  maos: Record<string, string[]>;
  cartasNaMao: Record<string, number>;
  monte: string[];
  restam: number;
  /** Cartas de penalidade (quanto menos, melhor). */
  penas: Record<string, number>;
  /** Quem já levou o "olha lá!" de um juiz. */
  avisados: string[];
  /** Categorias escritas pela turma antes de começar. */
  turma: string[];
  recado: string;
  proximoId: number;
  vencedores: string[];
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: DizAiState; ctx: Ctx; playerID: string; random: Random };

export const MAX_TURMA = 20;
export const topo = (p: Pilha) => p.cartas[p.cartas.length - 1];
export const jaDita = (p: Pilha, t: string) => p.ditas.some((d) => chave(d.t) === chave(t));

const relogio = (G: DizAiState) => { G.fim = G.segundos ? em(G.segundos) : null; };
const contar = (G: DizAiState) => {
  G.restam = G.monte.length;
  G.cartasNaMao = Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, m.length]));
};
const pilha = (G: DizAiState, carta: string): Pilha => ({ id: G.proximoId++, cartas: [carta], ditas: [], feita: false });

function acabar(G: DizAiState) {
  G.fase = 'fim';
  G.fim = null;
  const ps = Object.keys(G.penas);
  const menos = Math.min(...ps.map((p) => G.penas[p]));
  const empate = ps.filter((p) => G.penas[p] === menos);
  const mao = Math.max(...empate.map((p) => G.maos[p].length));
  G.vencedores = empate.filter((p) => G.maos[p].length === mao);
}
function passar(G: DizAiState, ctx: Ctx) {
  if (G.fase !== 'vez' || G.mesa.some((s) => !s.feita)) return;
  G.vez = ctx.playOrder[(ctx.playOrder.indexOf(G.vez) + 1) % ctx.playOrder.length];
  G.mesa.forEach((s) => { s.feita = false; });
  relogio(G);
}
/** `p` leva a pilha `i`. Penalidade sem carta no monte encerra o jogo. */
function levar(G: DizAiState, ctx: Ctx, p: string, i: number) {
  G.penas[p] += G.mesa[i].cartas.length;
  const vazio = !G.monte.length;
  // A terceira categoria não é reposta. Quem paga não precisa responder a nova; quem está na vez, se não pagou, precisa.
  if (G.mesa.length > 2) G.mesa.splice(i, 1);
  else if (!vazio) G.mesa[i] = { ...pilha(G, G.monte.pop()!), feita: p === G.vez };
  contar(G);
  if (vazio) return acabar(G);
  passar(G, ctx);
  if (G.fase === 'vez') relogio(G);
}
const minhaVez = (G: DizAiState, p: string) => G.fase === 'vez' && G.vez === p;
const pendente = (G: DizAiState, i: unknown): i is number => Number.isInteger(i) && !!G.mesa[i as number] && !G.mesa[i as number].feita;

export const DizAiGame: Game<DizAiState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera', segundos: opcao(d, 'segundos', 30, 0, 120), naMao: opcao(d, 'mao', 3, 1, 5), vez: ctx.playOrder[0], mesa: [],
    maos: Object.fromEntries(ctx.playOrder.map((p) => [p, []])), cartasNaMao: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
    monte: [], restam: 0, penas: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), avisados: [], turma: [], recado: '',
    proximoId: 1, vencedores: [], fim: null,
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => ({
    ...G,
    agora: hora(G),
    monte: [],
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : []])),
    // As da turma só aparecem para quem for tirá-las.
    turma: G.fase === 'espera' ? G.turma : [],
  }),
  moves: {
    sugerir: livre(({ G }: C, t: unknown) => {
      const c = limpo(t, 60);
      if (G.fase !== 'espera' || chave(c).length < 3 || G.turma.length >= MAX_TURMA || G.turma.some((x) => chave(x) === chave(c))) return INVALID_MOVE;
      G.turma.push(c);
    }),
    comecar: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      const n = ctx.numPlayers;
      const total = n * G.naMao + n * 3;
      const turma = G.turma.slice(0, total);
      const resto = random.Shuffle(CATEGORIAS.filter((c) => !turma.some((t) => chave(t) === chave(c)))).slice(0, total - turma.length);
      const baralho = random.Shuffle([...turma, ...resto]);
      for (const p of ctx.playOrder) G.maos[p] = baralho.splice(0, G.naMao);
      // Monte: 3 cartas por jogador, contando as 2 que abrem a mesa.
      G.monte = baralho;
      G.mesa = [pilha(G, G.monte.pop()!), pilha(G, G.monte.pop()!)];
      G.vez = random.Shuffle([...ctx.playOrder])[0];
      G.fase = 'vez';
      contar(G);
      relogio(G);
    }),
    falar: livre(({ G, ctx, playerID }: C, i: unknown, t: unknown) => {
      const c = limpo(t, 60);
      if (!minhaVez(G, playerID) || !pendente(G, i) || !chave(c) || jaDita(G.mesa[i], c)) return INVALID_MOVE;
      G.mesa[i].ditas.push({ t: c, p: playerID });
      G.mesa[i].feita = true;
      G.recado = '';
      passar(G, ctx);
    }),
    /** Uma resposta que serve para duas categorias: descarta uma penalidade ou compra uma carta e abre a terceira. */
    dupla: livre(({ G, ctx, playerID }: C, i: unknown, j: unknown, t: unknown, premio: unknown) => {
      const c = limpo(t, 60);
      if (!minhaVez(G, playerID) || i === j || !pendente(G, i) || !pendente(G, j) || !chave(c) || jaDita(G.mesa[i], c) || jaDita(G.mesa[j], c)) return INVALID_MOVE;
      if (premio === 'descartar') {
        if (!G.penas[playerID]) return INVALID_MOVE;
        G.penas[playerID] -= 1;
      } else if (premio === 'terceira') {
        if (G.mesa.length > 2 || G.monte.length < 2) return INVALID_MOVE;
        G.maos[playerID].push(G.monte.pop()!);
        G.mesa.push({ ...pilha(G, G.monte.pop()!), feita: true });
      } else return INVALID_MOVE;
      for (const k of [i, j]) { G.mesa[k].ditas.push({ t: c, p: playerID }); G.mesa[k].feita = true; }
      G.recado = premio === 'terceira' ? 'Valeu para as duas: agora são três categorias!' : 'Valeu para as duas: uma penalidade a menos!';
      contar(G);
      passar(G, ctx);
    }),
    /** Põe a carta `k` da mão em cima da pilha `i`; a categoria nova precisa ser respondida. */
    trocar: livre(({ G, playerID }: C, i: unknown, k: unknown) => {
      if (!minhaVez(G, playerID) || !pendente(G, i) || !Number.isInteger(k) || G.maos[playerID][k as number] === undefined) return INVALID_MOVE;
      const [carta] = G.maos[playerID].splice(k as number, 1);
      G.mesa[i].cartas.push(carta);
      G.mesa[i].ditas = [];
      G.recado = '';
      contar(G);
      relogio(G);
    }),
    /** `id` evita que um toque atrasado leve a pilha que entrou no lugar. */
    pagar: livre(({ G, ctx, playerID }: C, id: unknown) => {
      const i = G.mesa.findIndex((s) => s.id === id);
      if (!minhaVez(G, playerID) || !pendente(G, i)) return INVALID_MOVE;
      G.recado = '';
      levar(G, ctx, playerID, i);
    }),
    /** Carta de juiz: a primeira vez é aviso; a segunda faz o autor levar a pilha. */
    juiz: livre(({ G, ctx, playerID }: C, id: unknown, k: unknown) => {
      const i = G.mesa.findIndex((s) => s.id === id);
      const d = Number.isInteger(k) ? G.mesa[i]?.ditas[k as number] : undefined;
      if (G.fase !== 'vez' || !d || d.julgada || d.p === playerID) return INVALID_MOVE;
      // Uma resposta que valeu para duas é julgada uma vez só.
      for (const s of G.mesa) for (const x of s.ditas) if (x.p === d.p && x.t === d.t) x.julgada = true;
      if (!G.avisados.includes(d.p)) { G.avisados.push(d.p); G.recado = `aviso:${d.p}`; return; }
      G.avisados = G.avisados.filter((p) => p !== d.p);
      G.recado = `fora:${d.p}`;
      // A penalidade do juiz não passa a vez de outra pessoa.
      levar(G, ctx, d.p, i);
    }),
    tempo: livre(({ G, ctx }: C) => {
      if (G.fase !== 'vez' || !acabou(G)) return INVALID_MOVE;
      G.recado = `tempo:${G.vez}`;
      const i = G.mesa.findIndex((s) => !s.feita);
      if (i >= 0) levar(G, ctx, G.vez, i);
    }),
  },
  endIf: ({ G }) => (G.fase === 'fim' ? { vencedores: G.vencedores } : undefined),
};
