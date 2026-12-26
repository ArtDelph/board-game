// Escolhas da ficha da sala (guardadas no aparelho; o setup do jogo valida de novo).
import { completar, PAPEL, PRONTAS, validar, type Composicao, type Id } from '../../../games/lobisomem/papeis';

export const PERSONALIZADA = 'Personalizada';
export interface LobOpc { preset: string; cartas: Composicao; xerife: boolean; eventos: boolean; revelar: boolean; tNoite: number; tDebate: number; tVoto: number }
export const TEMPOS = [
  { k: 'tNoite', nome: 'Noite (segundos por etapa)', padrao: 35, min: 10, max: 120 },
  { k: 'tDebate', nome: 'Debate (segundos)', padrao: 180, min: 30, max: 600 },
  { k: 'tVoto', nome: 'Voto (segundos)', padrao: 60, min: 15, max: 180 },
] as const;

export function lerLob(v: unknown): LobOpc {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const bool = (k: string, p: boolean) => (typeof o[k] === 'boolean' ? (o[k] as boolean) : p);
  const num = (k: string, p: number) => (typeof o[k] === 'number' ? (o[k] as number) : p);
  const cartas = Object.fromEntries(Object.entries((o.cartas ?? {}) as Record<string, unknown>).filter(([id, q]) => Object.hasOwn(PAPEL, id) && id !== 'aldeao' && Number.isInteger(q))) as Composicao;
  return {
    preset: [...PRONTAS.map((p) => p.nome), PERSONALIZADA].includes(o.preset as string) ? (o.preset as string) : 'Sugerida', cartas,
    xerife: bool('xerife', true), eventos: bool('eventos', false), revelar: bool('revelar', true),
    tNoite: num('tNoite', 35), tDebate: num('tDebate', 180), tVoto: num('tVoto', 60),
  };
}

/** Cartas para `n` pessoas. Combinação pronta que não serve a `n` vira a sugerida; faltando cartas, entram aldeões. */
export function composicao(o: LobOpc, n: number): Composicao {
  if (o.preset === PERSONALIZADA) return completar(n, o.cartas);
  const p = PRONTAS.find((x) => x.nome === o.preset && n >= x.min && n <= x.max) ?? PRONTAS[0];
  return p.papeis(n);
}
export const erroLob = (o: LobOpc, n: number) => validar(n, composicao(o, n));
export const setupLob = (o: LobOpc, n: number) => ({ papeis: composicao(o, n), xerife: o.xerife, eventos: o.eventos, revelar: o.revelar, tNoite: o.tNoite, tDebate: o.tDebate, tVoto: o.tVoto });
export const semZeros = (c: Composicao) => Object.fromEntries(Object.entries(c).filter(([id, q]) => id !== 'aldeao' && q)) as Partial<Record<Id, number>>;
