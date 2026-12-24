import { INVALID_MOVE } from 'boardgame.io/core';

/** Sinais da dupla (Truco Paulista e Mineiro). Podem ser mentira: o motor nao confere a mao. */
export const SINAIS = ['zap', 'copas', 'espadas', 'ouros', 'tres', 'nada'] as const;
export type Sinal = (typeof SINAIS)[number];
/** Ultimo sinal de cada um na mao atual; `n` conta quantos ja fez. */
export type Sinais = Record<string, { s: Sinal; n: number }>;
export const MAX_SINAIS = 4;

type ComSinais = { n: number; etapa: string; sinais?: Sinais };
const time = (n: number, p: string) => (n === 4 ? Number(p) % 2 : Number(p));

export const sinalizar = ({ G, playerID }: { G: ComSinais; playerID: string }, s: unknown) => {
  if (G.n !== 4 || G.etapa === 'fim' || !SINAIS.includes(s as Sinal)) return INVALID_MOVE;
  const n = (G.sinais?.[playerID]?.n ?? 0) + 1;
  if (n > MAX_SINAIS) return INVALID_MOVE;
  // Sala antiga, salva antes dos sinais, pode nao ter o campo.
  G.sinais = { ...G.sinais, [playerID]: { s: s as Sinal, n } };
};

/** So os sinais da propria dupla: o adversario e quem assiste nem recebem o dado. */
export const sinaisDe = (G: ComSinais, playerID: string | null | undefined): Sinais =>
  playerID == null || G.n !== 4 ? {} : Object.fromEntries(Object.entries(G.sinais ?? {}).filter(([p]) => time(4, p) === time(4, playerID)));

/** Jogadas do truco: valem mesmo que outra chegue ao mesmo tempo (um sinal nao pode derrubar a carta de alguem); cada uma confere a vez no estado. */
export const jogadasTruco = <T extends object>(m: T) => ({
  ...Object.fromEntries(Object.entries(m).map(([k, move]) => [k, { move: move as any, ignoreStaleStateID: true }])),
  // redact: o sinal nao vai no historico dos outros.
  sinal: { move: sinalizar as any, ignoreStaleStateID: true, redact: true },
});

/** E `p` quem precisa agir agora? (Todos ficam ativos no motor, entao isActive nao serve.) */
export function vezNoTruco(G: { n: number; etapa: string; vez: string; pedido: { de: number } | null; onzeTime?: number | null; dezTime?: number | null }, p: string): boolean {
  const t = time(G.n, p);
  if (G.etapa === 'onze' || G.etapa === 'dez') return t === (G.onzeTime ?? G.dezTime);
  if (G.etapa !== 'jogo') return false;
  return G.pedido ? t !== G.pedido.de : G.vez === p;
}
