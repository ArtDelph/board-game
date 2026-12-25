import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, limpo, livre, norm, opcao, type ComRelogio } from '../festa';
import { meta } from './meta';
import { PALAVRAS_ELO } from './palavras';

// Duas equipes, Sol e Lua. O guia de cada uma vê as cores e liga várias palavras com uma dica só.
export type Time = 'sol' | 'lua';
export type Cor = Time | 'nada' | 'eclipse';
export type Fase = 'espera' | 'dica' | 'palpite' | 'fim';
export interface Carta { t: string; cor: Cor | null; aberta: boolean }
export interface EloState extends ComRelogio {
  fase: Fase;
  times: Record<string, Time>;
  guias: Record<Time, string>;
  /** `cor` é null para quem não é guia, até a carta abrir. */
  cartas: Carta[];
  vez: Time;
  segundos: number;
  dica: { t: string; n: number } | null;
  /** Palpites que ainda restam nesta vez. */
  restam: number;
  abriu: number;
  /** Carta que cada um está apontando para a equipe. */
  marcas: Record<string, number>;
  historico: { time: Time; t: string; n: number; abertas: string[] }[];
  venceu: Time | null;
  motivo: 'todas' | 'eclipse' | null;
  ultima: number | null;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: EloState; ctx: Ctx; playerID: string; random: Random };
export const TOTAL = 24;
export const outro = (t: Time): Time => (t === 'sol' ? 'lua' : 'sol');
/** Quantas faltam para cada equipe (8 para quem começa, 7 para a outra). */
export const alvo = (t: Time) => (t === 'sol' ? 8 : 7);
export const achadas = (G: Pick<EloState, 'cartas'>, t: Time) => G.cartas.filter((c) => c.aberta && c.cor === t).length;
export const membros = (G: Pick<EloState, 'times'>, t: Time) => Object.keys(G.times).filter((p) => G.times[p] === t);

/** Por que a dica não vale (null = vale). A tela usa a mesma conta para avisar antes de mandar. */
export function erroDica(G: Pick<EloState, 'cartas'>, t: string): string | null {
  const n = norm(t);
  if (!/[a-z]/.test(n)) return 'Escreva uma palavra';
  if (n.includes(' ')) return 'Use uma palavra só';
  const k = chave(t);
  const bate = G.cartas.find((c) => { const w = chave(c.t); return !c.aberta && (w === k || (Math.min(w.length, k.length) >= 3 && (w.includes(k) || k.includes(w)))); });
  return bate ? `Parecida demais com "${bate.t}", que está na mesa` : null;
}
function passarVez(G: EloState) {
  G.vez = outro(G.vez);
  G.fase = 'dica';
  G.dica = null;
  G.restam = G.abriu = 0;
  G.marcas = {};
  G.fim = G.segundos ? em(G.segundos) : null;
}
function vencer(G: EloState, t: Time, motivo: EloState['motivo']) { G.venceu = t; G.motivo = motivo; G.fase = 'fim'; G.fim = null; G.marcas = {}; }
const adivinha = (G: EloState, p: string) => G.fase === 'palpite' && G.times[p] === G.vez && G.guias[G.vez] !== p;
const cartaOk = (G: EloState, i: unknown): i is number => Number.isInteger(i) && !!G.cartas[i as number] && !G.cartas[i as number].aberta;

export const EloGame: Game<EloState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  setup: ({ ctx, random }, d?: unknown) => {
    const [a, b] = ctx.playOrder;
    return {
      fase: 'espera', times: Object.fromEntries(ctx.playOrder.map((p, i) => [p, i % 2 ? 'lua' : 'sol'])), guias: { sol: a, lua: b },
      cartas: random.Shuffle([...new Set(PALAVRAS_ELO)]).slice(0, TOTAL).map((t) => ({ t, cor: null, aberta: false })),
      vez: 'sol', segundos: opcao(d, 'segundos', 120, 0, 300), dica: null, restam: 0, abriu: 0, marcas: {}, historico: [], venceu: null, motivo: null, ultima: null, fim: null,
    } as EloState;
  },
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => {
    const guia = G.fase !== 'espera' && playerID != null && (G.guias.sol === playerID || G.guias.lua === playerID);
    const tudo = G.fase === 'fim' || guia;
    return { ...G, agora: hora(G), cartas: G.cartas.map((c) => (tudo || c.aberta ? c : { ...c, cor: null })) };
  },
  moves: {
    trocarTime: livre(({ G, playerID }: C) => {
      if (G.fase !== 'espera') return INVALID_MOVE;
      const de = G.times[playerID], para = outro(de);
      if (membros(G, de).length <= 1) return INVALID_MOVE;
      G.times[playerID] = para;
      if (G.guias[de] === playerID) G.guias[de] = membros(G, de)[0];
    }),
    serGuia: livre(({ G, playerID }: C) => { if (G.fase !== 'espera') return INVALID_MOVE; G.guias[G.times[playerID]] = playerID; }),
    comecar: livre(({ G, random }: C) => {
      if (G.fase !== 'espera' || membros(G, 'sol').length < 2 || membros(G, 'lua').length < 2) return INVALID_MOVE;
      // Só agora, e não no setup: o estado inicial vai inteiro para o navegador de todos.
      const cores = random.Shuffle<Cor>([...Array<Cor>(8).fill('sol'), ...Array<Cor>(7).fill('lua'), ...Array<Cor>(8).fill('nada'), 'eclipse']);
      G.cartas.forEach((c, i) => { c.cor = cores[i]; });
      G.fase = 'dica';
      G.fim = G.segundos ? em(G.segundos) : null;
    }),
    dica: livre(({ G, playerID }: C, t: unknown, n: unknown) => {
      const x = limpo(t, 24);
      if (G.fase !== 'dica' || G.guias[G.vez] !== playerID || erroDica(G, x) || !Number.isInteger(n) || (n as number) < 1 || (n as number) > 8) return INVALID_MOVE;
      G.dica = { t: x, n: n as number };
      G.restam = (n as number) + 1;
      G.historico.push({ time: G.vez, t: x, n: n as number, abertas: [] });
      G.fase = 'palpite';
      G.fim = G.segundos ? em(G.segundos) : null;
    }),
    marcar: livre(({ G, playerID }: C, i: unknown) => {
      if (!adivinha(G, playerID) || !cartaOk(G, i)) return INVALID_MOVE;
      if (G.marcas[playerID] === i) delete G.marcas[playerID]; else G.marcas[playerID] = i;
    }),
    abrir: livre(({ G, playerID }: C, i: unknown) => {
      // Só abre a carta que a própria pessoa já apontou: evita abrir no toque errado.
      if (!adivinha(G, playerID) || !cartaOk(G, i) || G.marcas[playerID] !== i) return INVALID_MOVE;
      const c = G.cartas[i];
      c.aberta = true;
      G.ultima = i;
      G.abriu += 1;
      G.marcas = {};
      G.historico[G.historico.length - 1].abertas.push(c.t);
      if (c.cor === 'eclipse') return vencer(G, outro(G.vez), 'eclipse');
      for (const t of ['sol', 'lua'] as const) if (achadas(G, t) === alvo(t)) return vencer(G, t, 'todas');
      G.restam -= 1;
      if (c.cor !== G.vez || G.restam === 0) passarVez(G);
    }),
    passar: livre(({ G, playerID }: C) => { if (!adivinha(G, playerID) || G.abriu === 0) return INVALID_MOVE; passarVez(G); }),
    tempo: livre(({ G }: C) => { if ((G.fase !== 'dica' && G.fase !== 'palpite') || !acabou(G)) return INVALID_MOVE; passarVez(G); }),
  },
  endIf: ({ G }) => (G.fase === 'fim' && G.venceu ? { vencedores: membros(G, G.venceu) } : undefined),
};
