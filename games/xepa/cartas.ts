/** Mercadorias: 0..4. O índice 5 das fichas é o fiado (coringa). */
export const BENS = ['tomate', 'milho', 'couve', 'jabuticaba', 'peixe'] as const;
export const FIADO = 5;
export const NOME_FICHA = ['Tomate', 'Milho', 'Couve', 'Jabuticaba', 'Peixe', 'Fiado'];
export const NIVEIS = ['Banca', 'Barraca', 'Armazém'];

export interface CartaXepa { nivel: number; bem: number; pontos: number; custo: number[] }

/** [pontos, ...[passo a partir do próprio bem, quantidade]] */
type Molde = [number, ...[number, number][]];
/** Toda receita mistura pelo menos duas mercadorias. */
const MOLDES: Molde[][] = [
  [[0, [1, 2], [2, 1], [3, 1]], [0, [2, 3], [4, 2]], [0, [3, 4], [1, 1]], [0, [4, 3], [2, 1]], [0, [0, 2], [1, 2], [3, 2]], [1, [2, 3], [3, 3]]],
  [[1, [1, 4], [4, 3]], [2, [0, 4], [2, 4]], [2, [1, 3], [2, 2], [3, 2], [4, 1]], [3, [3, 5], [0, 2], [1, 2]]],
  [[4, [2, 6], [4, 4]], [5, [0, 3], [1, 5], [3, 4]]],
];

export const CARTAS: CartaXepa[] = MOLDES.flatMap((moldes, nivel) => moldes.flatMap(([pontos, ...partes]) => BENS.map((_, bem) => {
  const custo = [0, 0, 0, 0, 0];
  for (const [passo, n] of partes) custo[(bem + passo) % 5] = n;
  return { nivel, bem, pontos, custo };
})));

export interface Fregues { nome: string; pede: number[] }
export const PONTOS_FREGUES = 3;
export const FREGUESES: Fregues[] = [
  { nome: 'Dona Cida', pede: [3, 3, 0, 0, 0] },
  { nome: 'Seu Zeca', pede: [0, 3, 3, 0, 0] },
  { nome: 'Tia Nenê', pede: [0, 0, 3, 3, 0] },
  { nome: 'Chef Bia', pede: [0, 0, 0, 3, 3] },
  { nome: 'Seu Tonho', pede: [3, 0, 0, 0, 3] },
  { nome: 'Dona Lu', pede: [2, 0, 2, 0, 2] },
  { nome: 'Juca do Pastel', pede: [2, 2, 0, 2, 0] },
  { nome: 'Vó Zilda', pede: [0, 2, 0, 2, 2] },
];
