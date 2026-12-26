// Dados e mapa do Detetive. Carta = número: 0-5 suspeitos, 6-11 objetos, 12-20 cômodos.
export const SUSPEITOS = ['Dona Carmim', 'Coronel Girassol', 'Chef Alecrim', 'Professor Anil', 'Madame Ametista', 'Doutora Neve'];
export const ARMAS = ['Castiçal', 'Corda', 'Veneno', 'Faca', 'Chave inglesa', 'Tesoura'];
export const COMODOS = ['Cozinha', 'Salão de Festas', 'Jardim de Inverno', 'Sala de Jantar', 'Biblioteca', 'Sala de Jogos', 'Sala de Estar', 'Hall', 'Escritório'];
export const CARTAS = [...SUSPEITOS, ...ARMAS, ...COMODOS];
export type Tipo = 'suspeito' | 'arma' | 'comodo';
export const tipoDe = (c: number): Tipo => (c < 6 ? 'suspeito' : c < 12 ? 'arma' : 'comodo');
/** Trio [suspeito, objeto, cômodo], sempre em números de carta. */
export type Trio = [number, number, number];
export const trioValido = (t: unknown): t is Trio =>
  Array.isArray(t) && t.length === 3 && t.every(Number.isInteger) && t[0] >= 0 && t[0] < 6 && t[1] >= 6 && t[1] < 12 && t[2] >= 12 && t[2] < 21;

const COM_ARMA = ['com o castiçal', 'com a corda', 'com o veneno', 'com a faca', 'com a chave inglesa', 'com a tesoura'];
const NO_COMODO = ['na Cozinha', 'no Salão de Festas', 'no Jardim de Inverno', 'na Sala de Jantar', 'na Biblioteca', 'na Sala de Jogos', 'na Sala de Estar', 'no Hall', 'no Escritório'];
export const noComodo = (sala: number) => NO_COMODO[sala];
/** "Dona Carmim, com a corda, na Cozinha". */
export const frase = ([s, a, c]: Trio) => `${CARTAS[s]}, ${COM_ARMA[a - 6]}, ${NO_COMODO[c - 12]}`;

// Mapa 24x24 de planta irregular. Cada cômodo é a união de retângulos [x, y, largura, altura]; o primeiro é o principal (nome e peões).
// Lugar = número: casa do corredor (y*LADO+x) ou SALA + índice do cômodo.
export const LADO = 24;
export const SALA = 1000;
export const casa = (x: number, y: number) => y * LADO + x;
export const salaDe = (lugar: number): number | null => (lugar >= SALA ? lugar - SALA : null);
export type Ret = [x: number, y: number, w: number, h: number];
export const PLANTA: Ret[][] = [
  [[18, 0, 6, 7], [17, 0, 1, 4]],
  [[17, 10, 7, 6], [19, 9, 5, 1], [18, 16, 6, 1]],
  [[0, 20, 6, 4], [0, 19, 4, 1]],
  [[8, 19, 8, 5], [10, 18, 5, 1]],
  [[0, 0, 7, 5], [0, 5, 5, 1]],
  [[0, 8, 6, 5]],
  [[18, 19, 6, 5], [20, 18, 4, 1]],
  [[9, 0, 6, 6]],
  [[0, 15, 5, 3], [5, 15, 1, 2]],
];
/** Área central (escada e envelope): ninguém passa. */
export const CENTRO: Ret[] = [[10, 9, 5, 7], [9, 10, 1, 5]];
const dentroDe = (rets: Ret[], x: number, y: number) => rets.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
/** Cômodo que cobre a casa (x, y), ou -1. */
export const salaEm = (x: number, y: number) => PLANTA.findIndex((s) => dentroDe(s, x, y));
export const ehCorredor = (c: number) => Number.isInteger(c) && c >= 0 && c < LADO * LADO && salaEm(c % LADO, Math.floor(c / LADO)) < 0 && !dentroDe(CENTRO, c % LADO, Math.floor(c / LADO));

/** Portas: casa do corredor em frente (fora) e casa do cômodo do outro lado do vão (dentro). */
export const VAOS: { sala: number; fora: [number, number]; dentro: [number, number] }[] = (
  [
    [0, 19, 7, 19, 6],
    [1, 20, 8, 20, 9], [1, 16, 12, 17, 12], [1, 20, 17, 20, 16],
    [2, 4, 19, 4, 20],
    [3, 7, 20, 8, 20], [3, 12, 17, 12, 18], [3, 16, 21, 15, 21],
    [4, 7, 2, 6, 2], [4, 3, 6, 3, 5],
    [5, 6, 9, 5, 9], [5, 2, 13, 2, 12],
    [6, 19, 18, 19, 19], [6, 17, 21, 18, 21],
    [7, 8, 4, 9, 4], [7, 11, 6, 11, 5], [7, 15, 3, 14, 3],
    [8, 6, 15, 5, 15],
  ] as const
).map(([sala, a, b, c, d]) => ({ sala, fora: [a, b], dentro: [c, d] }));
/** Casas do corredor em frente às portas de cada cômodo. */
export const PORTAS: number[][] = PLANTA.map((_, i) => VAOS.filter((v) => v.sala === i).map((v) => casa(...v.fora)));
/** Passagens secretas entre cantos opostos (Biblioteca-Estar, Cozinha-Jardim). */
export const PASSAGEM: Record<number, number> = { 4: 6, 6: 4, 0: 2, 2: 0 };
/** Casa inicial de cada suspeito, nas bordas. */
export const INICIO = [casa(7, 0), casa(16, 0), casa(23, 7), casa(16, 23), casa(7, 23), casa(0, 13)];

const portaPara = (c: number) => PORTAS.findIndex((p) => p.includes(c));
function vizinhas(c: number) {
  const x = c % LADO, y = Math.floor(c / LADO);
  return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < LADO && b < LADO).map(([a, b]) => casa(a, b)).filter(ehCorredor);
}

/** Lugares a que se chega com até `passos`. Peões bloqueiam o corredor; entrar num cômodo encerra o movimento e não vale voltar ao de saída. */
export function alcance(de: number, passos: number, ocupadas: number[]): number[] {
  const bloqueio = new Set(ocupadas.filter((c) => c < SALA && c !== de));
  const saida = salaDe(de);
  const dist = new Map<number, number>([[de, 0]]);
  const fila = [de];
  while (fila.length) {
    const c = fila.shift()!, d = dist.get(c)! + 1;
    if (d > passos) break;
    let prox: number[];
    if (c >= SALA) prox = c === de ? PORTAS[saida!] : [];
    else {
      const sala = portaPara(c);
      prox = sala >= 0 && sala !== saida ? [...vizinhas(c), SALA + sala] : vizinhas(c);
    }
    for (const n of prox) if (!dist.has(n) && !bloqueio.has(n)) { dist.set(n, d); fila.push(n); }
  }
  dist.delete(de);
  return [...dist.keys()];
}
