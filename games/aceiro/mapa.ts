export const FRENTES = ['Amazônia', 'Cerrado', 'Pantanal', 'Caatinga'];
export const SIMBOLO = ['▲', '●', '≈', '✚'];
export const COR = ['#c9e2c0', '#ffe08a', '#bfd6f2', '#f4b8a8'];

/** Grade de 4 colunas e 5 linhas: índice = linha * 4 + coluna. [nome, frente] */
export const CIDADES: [string, number][] = [
  ['Manaus', 0], ['Santarém', 0], ['Belém', 0], ['Fortaleza', 3],
  ['Porto Velho', 0], ['Marabá', 0], ['Teresina', 3], ['Mossoró', 3],
  ['Cuiabá', 2], ['Palmas', 1], ['Barreiras', 1], ['Juazeiro', 3],
  ['Cáceres', 2], ['Coxim', 2], ['Goiânia', 1], ['Caetité', 3],
  ['Corumbá', 2], ['Dourados', 2], ['Brasília', 1], ['Uberaba', 1],
];
export const L = 400, A = 500;
export const ponto = (i: number) => ({ x: 50 + (i % 4) * 100, y: 40 + Math.floor(i / 4) * 100 });

/** Vizinhas na grade, mais uma diagonal em algumas quadras (nenhuma estrada cruza outra). */
export const ESTRADAS: [number, number][] = [
  ...CIDADES.flatMap((_, i) => [...(i % 4 < 3 ? [[i, i + 1]] : []), ...(i < 16 ? [[i, i + 4]] : [])] as [number, number][]),
  [1, 4], [2, 7], [5, 8], [6, 9], [10, 15], [13, 16], [14, 19],
];
export const VIZINHAS = CIDADES.map((_, i) => ESTRADAS.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
export const BRASILIA = 18;
