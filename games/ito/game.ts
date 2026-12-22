import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { meta } from './meta';
import type { Tema } from './temas';

// Ito (cooperativo): cada um recebe um numero secreto (1-100), da dicas pelo tema e a mesa ordena as cartas.
export interface Carta { id: number; dono: string; n: number | null; dica: string; rev: boolean }
export type Fase = 'tema' | 'ordem' | 'revelar' | 'fim';
export interface ItoState {
  fase: Fase;
  /** Numero da rodada na sequencia atual (1 = primeira). */
  rodada: number;
  /** Vitorias seguidas (cada vitoria dá 2 cartas a mais um jogador na proxima). */
  sequencia: number;
  recorde: number;
  /** Numero da carta do topo: define a area de temas (5 por area). */
  topo: number;
  tema: number | null;
  cartas: Carta[];
  /** ids das cartas na linha, do menor para o maior. */
  linha: number[];
  pronto: Record<string, boolean>;
  reveladas: number;
  resultado: 'vitoria' | 'derrota' | null;
  /** Modo Extremo: todos ja tem 2 cartas; as cartas na linha nao mostram o dono nem a dica. */
  extremo: boolean;
  /** Temas da turma (escolhidos por quem criou a sala) e os 5 sorteados nesta rodada. */
  turma?: Tema[];
  areaTurma?: Tema[];
}

type Random = { Shuffle: <T>(a: T[]) => T[] };
type Ctxt = { G: ItoState; ctx: Ctx; playerID: string; random: Random };

function distribuir(G: ItoState, ctx: Ctx, random: Random) {
  const baralho = random.Shuffle(Array.from({ length: 100 }, (_, i) => i + 1));
  G.topo = baralho.pop()!;
  G.tema = null;
  // Com menos de 5 temas, o sorteio repete a lista para completar os 5 botoes.
  if (G.turma?.length) G.areaTurma = Array.from({ length: Math.ceil(5 / G.turma.length) }, () => random.Shuffle([...G.turma!])).flat().slice(0, 5);
  G.linha = [];
  G.reveladas = 0;
  G.resultado = null;
  G.fase = 'tema';
  G.pronto = Object.fromEntries(ctx.playOrder.map((p) => [p, false]));
  const N = ctx.playOrder.length;
  G.extremo = G.sequencia >= N;
  // Cada vitoria soma uma carta (um jogador por vez); o total nunca passa de 99 (o topo fica fora).
  const extras = Math.min(G.sequencia, 99 - N);
  const base = 1 + Math.floor(extras / N);
  const resto = extras % N;
  const donos = ctx.playOrder.flatMap((p, i) => Array(base + (i < resto ? 1 : 0)).fill(p) as string[]);
  // Ids embaralhados: o id nao pode denunciar o dono.
  G.cartas = random.Shuffle(donos).map((dono, id) => ({ id, dono, n: baralho.pop()!, dica: '', rev: false }));
}

/** setupData vem do cliente: limita quantidade e tamanho. */
function temasDe(d: unknown): Tema[] | undefined {
  const l = (d as { temas?: unknown } | undefined)?.temas;
  if (!Array.isArray(l)) return undefined;
  const t = l.filter((x): x is string[] => Array.isArray(x) && x.length === 3 && x.every((s) => typeof s === 'string') && !!x[0]).slice(0, 100);
  return t.length ? t.map((x) => [x[0].slice(0, 90), x[1].slice(0, 40), x[2].slice(0, 40)] as Tema) : undefined;
}

const minha = (G: ItoState, id: number, p: string) => G.cartas.find((c) => c.id === id && c.dono === p);
const zerar = (G: ItoState) => { for (const p of Object.keys(G.pronto)) G.pronto[p] = false; };

export const ItoGame: Game<ItoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  setup: ({ ctx, random }, setupData?: unknown) => {
    const G = { fase: 'tema', rodada: 1, sequencia: 0, recorde: 0, topo: 1, tema: null, cartas: [], linha: [], pronto: {}, reveladas: 0, resultado: null, extremo: false } as ItoState;
    const turma = temasDe(setupData);
    if (turma) G.turma = turma;
    distribuir(G, ctx, random);
    return G;
  },
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => ({
    ...G,
    cartas: G.cartas.map((c) => {
      const vejo = c.rev || c.dono === playerID;
      return { ...c, n: vejo ? c.n : null, dono: vejo || !G.extremo ? c.dono : '', dica: vejo || !G.extremo ? c.dica : '' };
    }),
  }),
  moves: {
    /** Escolhe, em conjunto, um dos 5 temas da area do topo. Pode trocar enquanto ninguem estiver pronto. */
    escolherTema: ({ G }: Ctxt, i: number) => {
      if ((G.fase !== 'tema' && G.fase !== 'ordem') || !Number.isInteger(i) || i < 0 || i > 4) return INVALID_MOVE;
      if (Object.values(G.pronto).some(Boolean)) return INVALID_MOVE;
      G.tema = i;
      G.fase = 'ordem';
    },
    dica: ({ G, playerID }: Ctxt, id: number, texto: string) => {
      if (G.fase !== 'ordem' || !minha(G, id, playerID) || typeof texto !== 'string') return INVALID_MOVE;
      minha(G, id, playerID)!.dica = texto.trim().slice(0, 60);
    },
    /** Poe (ou move) a propria carta na linha, na posicao pos (0 = antes de todas). */
    colocar: ({ G, playerID }: Ctxt, id: number, pos: number) => {
      if (G.fase !== 'ordem' || !minha(G, id, playerID) || !Number.isInteger(pos)) return INVALID_MOVE;
      G.linha = G.linha.filter((x) => x !== id);
      G.linha.splice(Math.max(0, Math.min(pos, G.linha.length)), 0, id);
      zerar(G);
    },
    tirar: ({ G, playerID }: Ctxt, id: number) => {
      if (G.fase !== 'ordem' || !minha(G, id, playerID)) return INVALID_MOVE;
      G.linha = G.linha.filter((x) => x !== id);
      zerar(G);
    },
    /** Alterna "pronto"; quando todos estiverem prontos comeca a revelacao. */
    pronto: ({ G, ctx, playerID }: Ctxt) => {
      if (G.fase !== 'ordem' || G.tema === null) return INVALID_MOVE;
      const todas = G.cartas.filter((c) => c.dono === playerID).every((c) => G.linha.includes(c.id));
      if (!todas) return INVALID_MOVE;
      G.pronto[playerID] = !G.pronto[playerID];
      if (ctx.playOrder.every((p) => G.pronto[p])) G.fase = 'revelar';
    },
    /** Desfaz o "pronto" geral e volta a ordenar. */
    voltar: ({ G }: Ctxt) => {
      if (G.fase !== 'revelar' || G.reveladas > 0) return INVALID_MOVE;
      G.fase = 'ordem';
      zerar(G);
    },
    /** Vira a proxima carta da linha (so o servidor conhece os numeros). */
    revelar: {
      client: false,
      move: ({ G }: Ctxt) => {
        if (G.fase !== 'revelar') return INVALID_MOVE;
        const c = G.cartas.find((x) => x.id === G.linha[G.reveladas])!;
        const ant = G.reveladas > 0 ? G.cartas.find((x) => x.id === G.linha[G.reveladas - 1])!.n! : 0;
        c.rev = true;
        if (c.n! < ant) {
          G.cartas.forEach((x) => { x.rev = true; });
          G.resultado = 'derrota';
          G.sequencia = 0;
          G.fase = 'fim';
          return;
        }
        G.reveladas += 1;
        if (G.reveladas === G.linha.length) {
          G.resultado = 'vitoria';
          G.sequencia += 1;
          G.recorde = Math.max(G.recorde, G.sequencia);
          G.fase = 'fim';
        }
      },
    },
    novaRodada: {
      client: false,
      move: ({ G, ctx, random }: Ctxt) => {
        if (G.fase !== 'fim') return INVALID_MOVE;
        G.rodada = G.resultado === 'vitoria' ? G.rodada + 1 : 1;
        distribuir(G, ctx, random);
      },
    },
  },
};
