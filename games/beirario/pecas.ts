/** Lados: 0 norte, 1 leste, 2 sul, 3 oeste. Lado fora de todo trecho é mata. */
export type Tipo = 'r' | 'e' | 'v';
export interface Trecho { t: Tipo; lados: number[]; bonus: boolean }
export interface Peca { cod: string; qtd: number; trechos: Trecho[] }

// Código: tipo + lados de cada trecho; '*' = cardume (rio) ou coreto (vila).
const LISTA: [string, number][] = [
  // O rio é o eixo do mapa: nascentes, curvas, encontro de águas e margens com vila ou estrada.
  ['r0', 4], ['r02', 5], ['r02*', 2], ['r01', 4], ['r01*', 2], ['r012', 2], ['r02 e13', 3], ['r02 v1', 3], ['r02 v1 v3', 1], ['r0 v2', 3], ['r01 v2', 2], ['r01 e23', 2], ['r13 v0 e2', 1],
  ['e02', 3], ['e01', 4], ['e0 e1 e2', 2], ['e0 e1 e2 e3', 1], ['e0', 3],
  ['v0', 4], ['v01', 2], ['v13', 1], ['v13*', 2], ['v012', 1], ['v0123*', 1], ['v0 v2', 1],
  ['v0 e2', 3], ['v01 e23', 2], ['v0 e13', 1], ['v012 e3', 1],
];

export const PECAS: Peca[] = LISTA.map(([cod, qtd]) => ({
  cod, qtd,
  trechos: cod.split(' ').map((s) => ({ t: s[0] as Tipo, lados: [...s.slice(1).replace('*', '')].map(Number), bonus: s.endsWith('*') })),
}));

export const idx = (cod: string) => PECAS.findIndex((p) => p.cod === cod);
export const INICIAL = idx('r02 v1');

/** Trechos da peça girada `r` quartos de volta no sentido horário. */
export const girados = (t: number, r: number): Trecho[] => PECAS[t].trechos.map((s) => ({ ...s, lados: s.lados.map((l) => (l + r) % 4) }));
export const borda = (t: number, r: number, lado: number): Tipo | 'm' => girados(t, r).find((s) => s.lados.includes(lado))?.t ?? 'm';
