import type { Game } from 'boardgame.io';
import { INVALID_MOVE, Stage } from 'boardgame.io/core';
import { livre, opcao } from '../festa';
import { alta, baralho, FASES, LUME, naipe, NAIPES, valor, type Tipo } from './cartas';
import { meta } from './meta';

export interface Missao { p: string; tipo: Tipo; carta?: number; naipe?: number; n?: number; ordem?: number }
export interface Jogada { p: string; c: number }
export interface Vaza { p: string; cartas: Jogada[] }
export interface Sinal { p: string; naipe: number; tipo: 'quantas' | 'altas'; n: number }
export type Status = 'ok' | 'falha' | 'aberta';
export interface IgarapeState {
  fase: number;
  tentativa: number;
  etapa: 'jogo' | 'resultado';
  /** No navegador, as mãos alheias viram -1 (só o tamanho). */
  maos: Record<string, number[]>;
  vez: string;
  mesa: Jogada[];
  vazas: Vaza[];
  missoes: Missao[];
  sinais: Sinal[];
  venceu: boolean;
  fim?: boolean;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };

export const rodadas = (ids: string[]) => baralho(ids.length).length / ids.length;
export const radios = (G: IgarapeState, n: number) => (FASES[G.fase - 1].radios ?? n) - G.sinais.length;

export function sortearMissoes(fase: number, ids: string[], random: Random): Missao[] {
  const { missoes, ordem } = FASES[fase - 1];
  const res: Missao[] = [];
  const cartas = random.Shuffle(baralho(ids.length).filter((c) => naipe(c) !== LUME));
  const cores = random.Shuffle([0, 1, 2]);
  const exclusivos = new Set<string>();
  let seq = 0;
  // As que limitam o dono saem primeiro (ordem das receitas em FASES).
  for (const tipo of missoes) {
    const so = tipo === 'vazas' || tipo === 'nenhuma';
    const livres = random.Shuffle(ids.filter((p) => !exclusivos.has(p)));
    const carga = (p: string) => res.filter((m) => m.p === p).length;
    const p = livres.sort((a, b) => carga(a) - carga(b))[0];
    const m: Missao = { p, tipo };
    if (so) exclusivos.add(p);
    if (tipo === 'vazas') m.n = 1 + (fase > 5 ? 1 : 0);
    if (tipo === 'naipe') { m.naipe = cores.pop()!; m.n = fase > 5 ? 3 : 2; }
    if (tipo === 'seco') m.naipe = cores.pop()!;
    if (tipo === 'capturar') {
      const proibidos = res.filter((x) => x.p === p && x.tipo === 'seco').map((x) => x.naipe);
      m.carta = cartas.splice(cartas.findIndex((c) => !proibidos.includes(naipe(c))), 1)[0];
      if (ordem) m.ordem = ++seq;
    }
    res.push(m);
  }
  return res;
}

export function status(G: IgarapeState, ids: string[], m: Missao): Status {
  const restam = rodadas(ids) - G.vazas.length;
  const minhas = G.vazas.filter((v) => v.p === m.p);
  const doNaipe = (vs: Vaza[]) => vs.flatMap((v) => v.cartas).filter((j) => naipe(j.c) === m.naipe).length;
  const faltamNaipe = () => baralho(ids.length).filter((c) => naipe(c) === m.naipe).length - doNaipe(G.vazas);
  const se = (ok: boolean, falha: boolean): Status => (falha ? 'falha' : ok ? 'ok' : 'aberta');
  if (m.tipo === 'capturar') {
    const onde = (c: number) => G.vazas.findIndex((v) => v.cartas.some((j) => j.c === c));
    const i = onde(m.carta!);
    if (i < 0) return 'aberta';
    const antes = G.missoes.some((x) => m.ordem && x.ordem && x.ordem < m.ordem && (onde(x.carta!) < 0 || onde(x.carta!) > i));
    return G.vazas[i].p === m.p && !antes ? 'ok' : 'falha';
  }
  if (m.tipo === 'vazas') return se(restam === 0 && minhas.length === m.n, minhas.length > m.n! || minhas.length + restam < m.n!);
  if (m.tipo === 'naipe') return se(doNaipe(minhas) >= m.n!, doNaipe(minhas) + faltamNaipe() < m.n!);
  if (m.tipo === 'seco') return se(faltamNaipe() === 0, doNaipe(minhas) > 0);
  if (m.tipo === 'nenhuma') return se(restam === 0, minhas.length > 0);
  const v = G.vazas[m.tipo === 'primeira' ? 0 : rodadas(ids) - 1];
  return v ? (v.p === m.p ? 'ok' : 'falha') : 'aberta';
}

/** Cartas que `p` pode jogar agora. */
export function validas(G: IgarapeState, p: string): number[] {
  const mao = G.maos[p] ?? [];
  if (!G.mesa.length) return mao;
  const segue = mao.filter((c) => naipe(c) === naipe(G.mesa[0].c));
  return segue.length ? segue : mao;
}

export function vencedor(mesa: Jogada[]): string {
  const forca = (c: number) => (naipe(c) === LUME ? 200 : naipe(c) === naipe(mesa[0].c) ? 100 : 0) + valor(c);
  return mesa.reduce((a, b) => (forca(b.c) > forca(a.c) ? b : a)).p;
}

function distribuir(G: IgarapeState, ids: string[], random: Random) {
  const monte = random.Shuffle(baralho(ids.length));
  const n = rodadas(ids);
  for (const p of ids) G.maos[p] = monte.splice(0, n).sort((a, b) => a - b);
  const lume = (p: string) => Math.max(0, ...G.maos[p].filter((c) => naipe(c) === LUME));
  Object.assign(G, {
    vez: ids.reduce((a, b) => (lume(b) > lume(a) ? b : a)),
    mesa: [], vazas: [], sinais: [], etapa: 'jogo', venceu: false, missoes: sortearMissoes(G.fase, ids, random),
  });
}

export const IgarapeGame: Game<IgarapeState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, d?: unknown) => {
    const G = { fase: opcao(d, 'fase', 1, 1, FASES.length), tentativa: 1, maos: {} } as unknown as IgarapeState;
    distribuir(G, ctx.playOrder, random as unknown as Random);
    return G;
  },
  // Todos ativos: o rádio vale para qualquer um; a vez das cartas é `G.vez`.
  turn: { activePlayers: { all: Stage.NULL } },
  moves: {
    jogar: livre(({ G, ctx, playerID }: any, c: unknown) => {
      if (G.fim || G.etapa !== 'jogo' || playerID !== G.vez || !validas(G, playerID).includes(c as number)) return INVALID_MOVE;
      const ids: string[] = ctx.playOrder;
      G.maos[playerID] = G.maos[playerID].filter((x: number) => x !== c);
      G.mesa.push({ p: playerID, c });
      if (G.mesa.length < ids.length) { G.vez = ids[(ids.indexOf(playerID) + 1) % ids.length]; return; }
      const p = vencedor(G.mesa);
      G.vazas.push({ p, cartas: G.mesa });
      G.mesa = [];
      G.vez = p;
      const s = (G as IgarapeState).missoes.map((m) => status(G, ids, m));
      if (s.includes('falha') || s.every((x) => x === 'ok')) {
        G.etapa = 'resultado';
        G.venceu = !s.includes('falha');
        if (G.venceu && G.fase === FASES.length) G.fim = true;
      }
    }),
    /** Rádio: o servidor conta, então não há como mentir. Só entre vazas. */
    sinal: livre(({ G, ctx, playerID }: any, s: unknown, tipo: unknown) => {
      if (G.fim || G.etapa !== 'jogo' || G.mesa.length || radios(G, ctx.numPlayers) <= 0 || G.sinais.some((x: Sinal) => x.p === playerID)) return INVALID_MOVE;
      if (!NAIPES.some((_, i) => i === s) || (tipo !== 'quantas' && tipo !== 'altas')) return INVALID_MOVE;
      const n = G.maos[playerID].filter((c: number) => naipe(c) === s && (tipo === 'quantas' || valor(c) >= alta(s as number, ctx.numPlayers))).length;
      G.sinais.push({ p: playerID, naipe: s, tipo, n });
    }),
    continuar: livre(({ G, ctx, random }: any) => {
      if (G.fim || G.etapa !== 'resultado') return INVALID_MOVE;
      if (G.venceu) { G.fase += 1; G.tentativa = 1; } else G.tentativa += 1;
      distribuir(G, ctx.playOrder, random);
    }),
  },
  playerView: ({ G, playerID }) => ({
    ...G,
    maos: Object.fromEntries(Object.entries(G.maos).map(([p, m]) => [p, p === playerID ? m : m.map(() => -1)])),
  }),
  endIf: ({ G, ctx }) => (G.fim ? { vencedores: [...ctx.playOrder] } : undefined),
};
