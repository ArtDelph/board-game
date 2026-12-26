import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, limpo, livre, opcao, type ComRelogio } from '../festa';
import { CATEGORIAS } from './categorias';
import { meta } from './meta';

// Na vez, diga uma coisa para cada categoria da mesa; se travar, troque a categoria com uma carta ou leve a pilha.
export interface Dita { t: string; p: string; julgada?: boolean }
/** `cartas`: a de cima (última) é a categoria que vale. */
export interface Pilha { id: number; cartas: string[]; ditas: Dita[]; feita: boolean; letra?: string }
export interface DizAiState extends ComRelogio {
  fase: 'espera' | 'vez' | 'fim';
  segundos: number;
  naMao: number;
  /** Categorias no centro (1 a 4). */
  centro: number;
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
  /** Opções da sala. */
  tres: boolean;
  casual: boolean;
  letra: boolean;
  /** "Três categorias": a categoria aberta de cada jogador (vazio sem a opção). */
  pessoais: Record<string, Pilha>;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: DizAiState; ctx: Ctx; playerID: string; random: Random };

export const MAX_TURMA = 20;
/** Letras com bastante palavra em português. */
export const LETRAS = 'ABCDEFGLMNPRSTV';
/** O que a vez precisa responder: o centro e, com "três categorias", a própria. */
export const daVez = (G: DizAiState) => (G.pessoais[G.vez] ? [...G.mesa, G.pessoais[G.vez]] : G.mesa);
export const serve = (p: Pilha, t: string) => !p.letra || chave(t).startsWith(p.letra.toLowerCase());
export const topo = (p: Pilha) => p.cartas[p.cartas.length - 1];
export const jaDita = (p: Pilha, t: string) => p.ditas.some((d) => chave(d.t) === chave(t));

const relogio = (G: DizAiState) => { G.fim = G.segundos ? em(G.segundos) : null; };
const contar = (G: DizAiState) => {
  G.restam = G.monte.length;
  G.cartasNaMao = Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, m.length]));
};
const sortear = (random: Random) => random.Shuffle([...LETRAS])[0];
const pilha = (G: DizAiState, carta: string, random: Random): Pilha => ({ id: G.proximoId++, cartas: [carta], ditas: [], feita: false, ...(G.letra ? { letra: sortear(random) } : {}) });

function acabar(G: DizAiState) {
  G.fase = 'fim';
  G.fim = null;
  if (G.casual) return;
  const ps = Object.keys(G.penas);
  const menos = Math.min(...ps.map((p) => G.penas[p]));
  const empate = ps.filter((p) => G.penas[p] === menos);
  const mao = Math.max(...empate.map((p) => G.maos[p].length));
  G.vencedores = empate.filter((p) => G.maos[p].length === mao);
}
function virar(G: DizAiState, ctx: Ctx) {
  G.vez = ctx.playOrder[(ctx.playOrder.indexOf(G.vez) + 1) % ctx.playOrder.length];
  [...G.mesa, ...Object.values(G.pessoais)].forEach((s) => { s.feita = false; });
  relogio(G);
}
function passar(G: DizAiState, ctx: Ctx) {
  if (G.fase !== 'vez' || daVez(G).some((s) => !s.feita)) return;
  virar(G, ctx);
}
/** `p` leva a pilha `id` (a pessoal é sempre de quem paga). Sem carta no monte, encerra o jogo. No casual ninguém paga: troca e passa. */
function levar(G: DizAiState, ctx: Ctx, p: string, id: number, random: Random) {
  const i = G.mesa.findIndex((s) => s.id === id);
  const dono = i < 0 ? Object.keys(G.pessoais).find((k) => G.pessoais[k].id === id)! : null;
  if (!G.casual) G.penas[p] += (dono === null ? G.mesa[i] : G.pessoais[dono]).cartas.length;
  const vazio = !G.monte.length;
  const nova = () => ({ ...pilha(G, G.monte.pop()!, random), feita: p === G.vez });
  // A categoria extra (prêmio) não é reposta. Quem paga não precisa responder a nova; quem está na vez, se não pagou, precisa.
  if (dono !== null) { if (!vazio) G.pessoais[dono] = nova(); }
  else if (G.mesa.length > G.centro) G.mesa.splice(i, 1);
  else if (!vazio) G.mesa[i] = nova();
  contar(G);
  if (vazio) return acabar(G);
  if (G.casual) return virar(G, ctx);
  passar(G, ctx);
  if (G.fase === 'vez') relogio(G);
}
const minhaVez = (G: DizAiState, p: string) => G.fase === 'vez' && G.vez === p;
const pendente = (G: DizAiState, i: unknown): i is number => Number.isInteger(i) && !!daVez(G)[i as number] && !daVez(G)[i as number].feita;

export const DizAiGame: Game<DizAiState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera', segundos: opcao(d, 'segundos', 30, 0, 120), naMao: opcao(d, 'mao', 3, 1, 5), centro: opcao(d, 'centro', 2, 1, 4), vez: ctx.playOrder[0], mesa: [],
    maos: Object.fromEntries(ctx.playOrder.map((p) => [p, []])), cartasNaMao: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])),
    monte: [], restam: 0, penas: Object.fromEntries(ctx.playOrder.map((p) => [p, 0])), avisados: [], turma: [], recado: '',
    proximoId: 1, vencedores: [], fim: null, pessoais: {},
    ...(Object.fromEntries(['tres', 'casual', 'letra'].map((k) => [k, (d as Record<string, unknown> | undefined)?.[k] === true])) as Pick<DizAiState, 'tres' | 'casual' | 'letra'>),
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
      const total = n * G.naMao + n * (G.tres ? 4 : 3) + G.centro - 2;
      const turma = G.turma.slice(0, total);
      const resto = random.Shuffle(CATEGORIAS.filter((c) => !turma.some((t) => chave(t) === chave(c)))).slice(0, total - turma.length);
      const baralho = random.Shuffle([...turma, ...resto]);
      for (const p of ctx.playOrder) G.maos[p] = baralho.splice(0, G.naMao);
      // Monte: 3 cartas por jogador, contando as que abrem a mesa (além de 2 no centro, entra uma a mais por categoria).
      G.monte = baralho;
      G.mesa = Array.from({ length: G.centro }, () => pilha(G, G.monte.pop()!, random));
      if (G.tres) for (const p of ctx.playOrder) G.pessoais[p] = pilha(G, G.monte.pop()!, random);
      G.vez = random.Shuffle([...ctx.playOrder])[0];
      G.fase = 'vez';
      contar(G);
      relogio(G);
    }),
    falar: livre(({ G, ctx, playerID }: C, i: unknown, t: unknown) => {
      const c = limpo(t, 60);
      if (!minhaVez(G, playerID) || !pendente(G, i)) return INVALID_MOVE;
      const s = daVez(G)[i];
      if (!chave(c) || jaDita(s, c) || !serve(s, c)) return INVALID_MOVE;
      s.ditas.push({ t: c, p: playerID });
      s.feita = true;
      G.recado = '';
      passar(G, ctx);
    }),
    /** Uma resposta que serve para duas categorias: descarta uma penalidade ou compra uma carta e abre uma extra no centro. Não existe com 1 no centro. */
    dupla: livre(({ G, ctx, playerID, random }: C, i: unknown, j: unknown, t: unknown, premio: unknown) => {
      const c = limpo(t, 60);
      if (G.centro < 2 || !minhaVez(G, playerID) || i === j || !pendente(G, i) || !pendente(G, j) || !chave(c)) return INVALID_MOVE;
      // Guardadas antes: abrir a extra do centro muda o índice da pessoal.
      const alvos = [daVez(G)[i], daVez(G)[j]];
      if (alvos.some((s) => jaDita(s, c) || !serve(s, c))) return INVALID_MOVE;
      if (premio === 'descartar') {
        if (!G.penas[playerID]) return INVALID_MOVE;
        G.penas[playerID] -= 1;
      } else if (premio === 'terceira') {
        if (G.mesa.length > G.centro || G.monte.length < 2) return INVALID_MOVE;
        G.maos[playerID].push(G.monte.pop()!);
        G.mesa.push({ ...pilha(G, G.monte.pop()!, random), feita: true });
      } else return INVALID_MOVE;
      for (const s of alvos) { s.ditas.push({ t: c, p: playerID }); s.feita = true; }
      G.recado = premio === 'terceira' ? `Valeu para as duas: agora são ${G.mesa.length} categorias no centro!` : 'Valeu para as duas: uma penalidade a menos!';
      contar(G);
      passar(G, ctx);
    }),
    /** Põe a carta `k` da mão em cima da pilha `i` (ou da categoria de outra pessoa, `dono`); quem tem a categoria precisa responder a nova. */
    trocar: livre(({ G, playerID, random }: C, i: unknown, k: unknown, dono?: unknown) => {
      if (!minhaVez(G, playerID) || !Number.isInteger(k) || G.maos[playerID][k as number] === undefined) return INVALID_MOVE;
      const outro = dono !== undefined;
      if (outro ? typeof dono !== 'string' || dono === playerID || !Object.hasOwn(G.pessoais, dono) : !pendente(G, i)) return INVALID_MOVE;
      const s = outro ? G.pessoais[dono as string] : daVez(G)[i as number];
      const [carta] = G.maos[playerID].splice(k as number, 1);
      s.cartas.push(carta);
      s.ditas = [];
      if (G.letra) s.letra = sortear(random);
      G.recado = '';
      contar(G);
      // Cobrir a de outra pessoa não dá tempo a mais.
      if (!outro) relogio(G);
    }),
    /** `id` evita que um toque atrasado leve a pilha que entrou no lugar. */
    pagar: livre(({ G, ctx, playerID, random }: C, id: unknown) => {
      const i = daVez(G).findIndex((s) => s.id === id);
      if (!minhaVez(G, playerID) || !pendente(G, i)) return INVALID_MOVE;
      G.recado = '';
      levar(G, ctx, playerID, id as number, random);
    }),
    /** Carta de juiz: a primeira vez é aviso; a segunda faz o autor levar a pilha. */
    juiz: livre(({ G, ctx, playerID, random }: C, id: unknown, k: unknown) => {
      const todas = [...G.mesa, ...Object.values(G.pessoais)];
      const alvo = todas.find((s) => s.id === id);
      const d = Number.isInteger(k) ? alvo?.ditas[k as number] : undefined;
      if (G.casual || G.fase !== 'vez' || !d || d.julgada || d.p === playerID) return INVALID_MOVE;
      // Uma resposta que valeu para duas é julgada uma vez só.
      for (const s of todas) for (const x of s.ditas) if (x.p === d.p && x.t === d.t) x.julgada = true;
      if (!G.avisados.includes(d.p)) { G.avisados.push(d.p); G.recado = `aviso:${d.p}`; return; }
      G.avisados = G.avisados.filter((p) => p !== d.p);
      G.recado = `fora:${d.p}`;
      // A penalidade do juiz não passa a vez de outra pessoa.
      levar(G, ctx, d.p, alvo!.id, random);
    }),
    tempo: livre(({ G, ctx, random }: C) => {
      if (G.fase !== 'vez' || !acabou(G)) return INVALID_MOVE;
      G.recado = `tempo:${G.vez}`;
      const s = daVez(G).find((x) => !x.feita);
      if (s) levar(G, ctx, G.vez, s.id, random);
    }),
    /** Casual não tem fim por pontos: qualquer pessoa da mesa encerra. */
    encerrar: livre(({ G, playerID }: C) => {
      if (!G.casual || G.fase !== 'vez' || !Object.hasOwn(G.penas, playerID)) return INVALID_MOVE;
      acabar(G);
    }),
  },
  // `draw` no casual: o histórico não conta derrota para ninguém.
  endIf: ({ G }) => (G.fase === 'fim' ? { vencedores: G.vencedores, ...(G.casual ? { draw: true } : {}) } : undefined),
};
