export const CORES = ['vermelho', 'azul', 'verde', 'amarelo', 'roxo'] as const;
export type Cor = (typeof CORES)[number];
/** Símbolo de cada cor, para não depender só da cor. */
export const SIMBOLOS: Record<Cor, string> = { vermelho: '●', azul: '▲', verde: '■', amarelo: '★', roxo: '◆' };
export const VALORES = [1, 2, 3, 4, 5] as const;
const COPIAS = [1, 1, 1, 2, 2, 3, 3, 4, 4, 5];
export const BARALHO: { cor: Cor; valor: number }[] = CORES.flatMap((cor) => COPIAS.map((valor) => ({ cor, valor })));
