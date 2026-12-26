import type { Ctx, Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { acabou, chave, em, hora, limpo, livre, opcao, type ComRelogio } from '../festa';
import { meta } from './meta';
import { PALAVRAS_GRAMPO } from './palavras';

// Duas linhas (equipes). Cada uma transmite um código de 3 números por dicas; a outra tenta grampear.
export type Time = 'vermelha' | 'azul';
export type Fase = 'espera' | 'dicas' | 'palpite' | 'fim';
type PorTime<T> = Record<Time, T>;
export interface Registro {
  rodada: number; time: Time; dicas: string[]; codigo: number[];
  /** Palpite da própria equipe ([] = não mandou). */
  proprio: number[];
  /** Palpite da adversária (null = não havia interceptação nesta rodada). */
  intercepta: number[] | null;
}
export interface GrampoState extends ComRelogio {
  fase: Fase;
  times: Record<string, Time>;
  rodada: number;
  segundos: number;
  /** As 4 palavras; [] para quem não é da equipe. */
  palavras: PorTime<string[]>;
  codificador: PorTime<string>;
  /** Código da rodada; null para quem não é o codificador. */
  codigo: PorTime<number[] | null>;
  /** null = ainda não mandou; [] = mandou, mas está escondido de quem vê. */
  dicas: PorTime<string[] | null>;
  /** Palpite de cada equipe sobre o próprio código (mesma convenção das dicas). */
  proprio: PorTime<number[] | null>;
  /** Palpite de cada equipe sobre o código da OUTRA. */
  intercepta: PorTime<number[] | null>;
  historico: Registro[];
  interceptacoes: PorTime<number>;
  erros: PorTime<number>;
  venceu: Time | 'empate' | null;
}
type Random = { Shuffle: <T>(a: T[]) => T[] };
type C = { G: GrampoState; ctx: Ctx; playerID: string; random: Random };

export const TIMES: Time[] = ['vermelha', 'azul'];
export const RODADAS = 8;
export const outro = (t: Time): Time => (t === 'vermelha' ? 'azul' : 'vermelha');
export const membros = (G: Pick<GrampoState, 'times'>, t: Time) => Object.keys(G.times).filter((p) => G.times[p] === t).sort((a, b) => Number(a) - Number(b));

/** Por que a dica não vale (null = vale). `palavras` são só as da própria equipe: comparar com as outras as revelaria. */
export function erroDica(palavras: string[], dica: string): string | null {
  const k = chave(dica);
  if (!/[a-z]/.test(k)) return 'Escreva uma dica';
  return palavras.some((w) => chave(w) === k) ? 'A dica não pode ser uma das suas palavras secretas' : null;
}
/** 3 números diferentes de 1 a 4. */
export const codigoOk = (c: unknown): c is number[] => Array.isArray(c) && c.length === 3 && c.every((n) => Number.isInteger(n) && n >= 1 && n <= 4) && new Set(c).size === 3;
const igual = (a: number[], b: number[]) => a.length === b.length && a.every((n, i) => n === b[i]);
const porTime = <T>(f: (t: Time) => T): PorTime<T> => ({ vermelha: f('vermelha'), azul: f('azul') });
const relogio = (G: GrampoState) => (G.segundos ? em(G.segundos) : null);

function novaRodada(G: GrampoState, random: Random) {
  G.rodada += 1;
  G.fase = 'dicas';
  G.codificador = porTime((t) => { const m = membros(G, t); return m[(G.rodada - 1) % m.length]; });
  G.codigo = porTime(() => random.Shuffle([1, 2, 3, 4]).slice(0, 3));
  G.dicas = porTime(() => null);
  G.proprio = porTime(() => null);
  G.intercepta = porTime(() => null);
  G.fim = relogio(G);
}

function resolver(G: GrampoState, random: Random) {
  const intercepta = G.rodada > 1;
  if (TIMES.some((t) => !G.proprio[t] || (intercepta && !G.intercepta[t]))) return;
  for (const t of TIMES) {
    const codigo = G.codigo[t]!;
    const rival = intercepta ? G.intercepta[outro(t)]! : null;
    if (!igual(G.proprio[t]!, codigo)) G.erros[t] += 1;
    if (rival && igual(rival, codigo)) G.interceptacoes[outro(t)] += 1;
    G.historico.push({ rodada: G.rodada, time: t, dicas: G.dicas[t]!, codigo, proprio: G.proprio[t]!, intercepta: rival });
  }
  const fechou = TIMES.filter((t) => G.interceptacoes[t] >= 2 || G.erros[outro(t)] >= 2);
  if (!fechou.length && G.rodada < RODADAS) return novaRodada(G, random);
  const saldo = (t: Time) => G.interceptacoes[t] - G.erros[t];
  G.venceu = fechou.length === 1 ? fechou[0] : saldo('vermelha') === saldo('azul') ? 'empate' : saldo('vermelha') > saldo('azul') ? 'vermelha' : 'azul';
  G.fase = 'fim';
  G.fim = null;
}

/** As duas transmissões chegaram (ou o tempo acabou): abre os palpites. Quem não transmitiu erra a rodada. */
function abrirPalpites(G: GrampoState, random: Random) {
  G.fase = 'palpite';
  G.fim = relogio(G);
  for (const t of TIMES) {
    if (G.dicas[t]!.some(Boolean)) continue;
    G.proprio[t] = [];
    if (G.rodada > 1) G.intercepta[outro(t)] = [];
  }
  resolver(G, random);
}

export const GrampoGame: Game<GrampoState> = {
  name: meta.id,
  minPlayers: meta.minPlayers,
  maxPlayers: meta.maxPlayers,
  disableUndo: true,
  // Palavras e códigos não nascem aqui: o estado inicial vai inteiro para o navegador de todos.
  setup: ({ ctx }, d?: unknown) => ({
    fase: 'espera',
    times: Object.fromEntries(ctx.playOrder.map((p, i) => [p, i % 2 ? 'azul' : 'vermelha'])),
    rodada: 0,
    segundos: opcao(d, 'segundos', 180, 0, 600),
    palavras: porTime(() => []),
    codificador: porTime(() => ''),
    codigo: porTime(() => null),
    dicas: porTime(() => null),
    proprio: porTime(() => null),
    intercepta: porTime(() => null),
    historico: [],
    interceptacoes: porTime(() => 0),
    erros: porTime(() => 0),
    venceu: null,
    fim: null,
  }),
  turn: { activePlayers: ActivePlayers.ALL },
  playerView: ({ G, playerID }) => {
    const meu = playerID != null ? G.times[playerID] : undefined;
    const acabouJogo = G.fase === 'fim';
    const tapar = <T>(v: T[] | null, t: Time, aberto: boolean) => (aberto || t === meu || !v ? v : []);
    return {
      ...G,
      agora: hora(G),
      palavras: porTime((t) => (acabouJogo || t === meu ? G.palavras[t] : [])),
      codigo: porTime((t) => (acabouJogo || (playerID != null && G.codificador[t] === playerID) ? G.codigo[t] : null)),
      dicas: porTime((t) => tapar(G.dicas[t], t, G.fase !== 'dicas')),
      proprio: porTime((t) => tapar(G.proprio[t], t, acabouJogo)),
      intercepta: porTime((t) => tapar(G.intercepta[t], t, acabouJogo)),
    };
  },
  moves: {
    trocarTime: livre(({ G, playerID }: C) => {
      if (G.fase !== 'espera' || membros(G, G.times[playerID]).length <= 1) return INVALID_MOVE;
      G.times[playerID] = outro(G.times[playerID]);
    }),
    comecar: livre(({ G, random }: C) => {
      if (G.fase !== 'espera' || TIMES.some((t) => membros(G, t).length < 2)) return INVALID_MOVE;
      const p = random.Shuffle([...PALAVRAS_GRAMPO]);
      G.palavras = { vermelha: p.slice(0, 4), azul: p.slice(4, 8) };
      novaRodada(G, random);
    }),
    dicas: livre(({ G, playerID, random }: C, lista: unknown) => {
      const t = G.times[playerID];
      if (G.fase !== 'dicas' || G.codificador[t] !== playerID || G.dicas[t] || !Array.isArray(lista) || lista.length !== 3) return INVALID_MOVE;
      const d = lista.map((x) => limpo(x, 30));
      if (d.some((x) => erroDica(G.palavras[t], x)) || new Set(d.map(chave)).size !== 3) return INVALID_MOVE;
      G.dicas[t] = d;
      if (TIMES.every((x) => G.dicas[x])) abrirPalpites(G, random);
    }, true),
    decifrar: livre(({ G, playerID, random }: C, c: unknown) => {
      const t = G.times[playerID];
      if (G.fase !== 'palpite' || G.codificador[t] === playerID || G.proprio[t] || !codigoOk(c)) return INVALID_MOVE;
      G.proprio[t] = [...c];
      resolver(G, random);
    }, true),
    interceptar: livre(({ G, playerID, random }: C, c: unknown) => {
      const t = G.times[playerID];
      if (G.fase !== 'palpite' || G.rodada < 2 || G.intercepta[t] || !codigoOk(c)) return INVALID_MOVE;
      G.intercepta[t] = [...c];
      resolver(G, random);
    }, true),
    tempo: livre(({ G, random }: C) => {
      if ((G.fase !== 'dicas' && G.fase !== 'palpite') || !acabou(G)) return INVALID_MOVE;
      if (G.fase === 'dicas') {
        for (const t of TIMES) G.dicas[t] ??= ['', '', ''];
        return abrirPalpites(G, random);
      }
      for (const t of TIMES) {
        G.proprio[t] ??= [];
        if (G.rodada > 1) G.intercepta[t] ??= [];
      }
      resolver(G, random);
    }),
  },
  endIf: ({ G }) => {
    if (G.fase !== 'fim' || !G.venceu) return undefined;
    return G.venceu === 'empate' ? { draw: true, vencedores: [] } : { vencedores: membros(G, G.venceu) };
  },
};
