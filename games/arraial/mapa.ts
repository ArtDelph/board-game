/** Geometria fixa do mapa: 17 terrenos em linhas de 3-4-3-4-3. Terrenos e números são sorteados no setup. */
export const RECURSOS = ['Madeira', 'Barro', 'Mandioca', 'Algodão', 'Pedra'] as const;
export const SIMBOLO = ['♣', '■', '❦', '✿', '▲'] as const;
export const PAPEL = ['#9fc08a', '#e8a57f', '#f6d98a', '#f3efe6', '#c3c6d1'] as const;
export const NOME_TERRENO = ['Mata', 'Barreiro', 'Roçado', 'Algodoal', 'Pedreira', 'Lagoa'] as const;
export const LAGOA = 5;
export const TERRENOS = [...Array(4).fill(0), ...Array(3).fill(1), ...Array(3).fill(2), ...Array(3).fill(3), ...Array(3).fill(4), LAGOA] as number[];
export const NUMEROS = [2, 3, 3, 4, 4, 5, 5, 6, 8, 9, 9, 10, 10, 11, 11, 12];

/** Lado do hexágono em unidades do SVG e margem em volta. */
export const S = 52, M = 10;
const W = Math.sqrt(3) * S;
export const HEXES = [3, 4, 3, 4, 3].flatMap((n, lin) => Array.from({ length: n }, (_, col) => ({
  x: M + (n === 4 ? W / 2 : W) + col * W, y: M + S + lin * 1.5 * S,
})));
export const LARGURA = Math.ceil(4 * W + 2 * M), ALTURA = 8 * S + 2 * M;

export interface Ponto { x: number; y: number; hexes: number[]; vizinhos: number[]; arestas: number[] }
export const VERTICES: Ponto[] = [];
export const ARESTAS: { a: number; b: number }[] = [];
export const CANTOS: number[][] = HEXES.map((h, i) => Array.from({ length: 6 }, (_, k) => {
  const ang = (Math.PI / 180) * (60 * k - 90), x = h.x + S * Math.cos(ang), y = h.y + S * Math.sin(ang);
  let v = VERTICES.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 2);
  if (v < 0) v = VERTICES.push({ x, y, hexes: [], vizinhos: [], arestas: [] }) - 1;
  VERTICES[v].hexes.push(i);
  return v;
}));
for (const cantos of CANTOS) cantos.forEach((a, k) => {
  const b = cantos[(k + 1) % 6];
  if (VERTICES[a].vizinhos.includes(b)) return;
  const e = ARESTAS.push({ a, b }) - 1;
  VERTICES[a].vizinhos.push(b); VERTICES[b].vizinhos.push(a);
  VERTICES[a].arestas.push(e); VERTICES[b].arestas.push(e);
});
export const meio = (e: number) => ({ x: (VERTICES[ARESTAS[e].a].x + VERTICES[ARESTAS[e].b].x) / 2, y: (VERTICES[ARESTAS[e].a].y + VERTICES[ARESTAS[e].b].y) / 2 });

/** Quatro feiras nas pontas da costa (troca 3 por 1), espalhadas pelos quatro lados. */
export const FEIRAS = ([[0, 0], [1, 0], [0, 1], [1, 1]] as const).map(([dx, dy]) => {
  const alvo = { x: dx * LARGURA, y: ALTURA * (0.2 + 0.6 * dy) };
  const costa = VERTICES.map((v, i) => ({ v, i })).filter(({ v }) => v.hexes.length < 3);
  return costa.sort((a, b) => Math.hypot(a.v.x - alvo.x, a.v.y - alvo.y) - Math.hypot(b.v.x - alvo.x, b.v.y - alvo.y))[0].i;
});
