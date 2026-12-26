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

// Mapa 24x24 no arranjo clássico: nove cômodos retangulares em volta da escada. Cada cômodo é uma lista de retângulos [x, y, largura, altura]; o primeiro é o principal (nome e peões).
// Lugar = número: casa do corredor (y*LADO+x) ou SALA + índice do cômodo.
export const LADO = 24;
export const SALA = 1000;
export const casa = (x: number, y: number) => y * LADO + x;
export const salaDe = (lugar: number): number | null => (lugar >= SALA ? lugar - SALA : null);
export type Ret = [x: number, y: number, w: number, h: number];
export const PLANTA: Ret[][] = [
  [[0, 0, 6, 6]],
  [[8, 0, 8, 6]],
  [[18, 0, 6, 5]],
  [[0, 9, 7, 7]],
  [[17, 13, 7, 5]],
  [[17, 7, 7, 5]],
  [[0, 18, 6, 6]],
  [[9, 17, 6, 7]],
  [[18, 19, 6, 5]],
];
/** Área central (escada e envelope): ninguém passa. */
export const CENTRO: Ret[] = [[9, 9, 6, 6]];
const dentroDe = (rets: Ret[], x: number, y: number) => rets.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
/** Cômodo que cobre a casa (x, y), ou -1. */
export const salaEm = (x: number, y: number) => PLANTA.findIndex((s) => dentroDe(s, x, y));
export const ehCorredor = (c: number) => Number.isInteger(c) && c >= 0 && c < LADO * LADO && salaEm(c % LADO, Math.floor(c / LADO)) < 0 && !dentroDe(CENTRO, c % LADO, Math.floor(c / LADO));

/** Portas: casa do corredor em frente (fora) e casa do cômodo do outro lado do vão (dentro). */
export const VAOS: { sala: number; fora: [number, number]; dentro: [number, number] }[] = (
  [
    [0, 3, 6, 3, 5],
    [1, 7, 3, 8, 3], [1, 16, 3, 15, 3], [1, 10, 6, 10, 5], [1, 13, 6, 13, 5],
    [2, 17, 3, 18, 3],
    [3, 7, 11, 6, 11], [3, 3, 16, 3, 15],
    [4, 16, 15, 17, 15], [4, 20, 12, 20, 13],
    [5, 16, 9, 17, 9], [5, 21, 12, 21, 11],
    [6, 4, 17, 4, 18],
    [7, 11, 16, 11, 17], [7, 12, 16, 12, 17], [7, 8, 20, 9, 20],
    [8, 19, 18, 19, 19],
  ] as const
).map(([sala, a, b, c, d]) => ({ sala, fora: [a, b], dentro: [c, d] }));
/** Casas do corredor em frente às portas de cada cômodo. */
export const PORTAS: number[][] = PLANTA.map((_, i) => VAOS.filter((v) => v.sala === i).map((v) => casa(...v.fora)));
/** Passagens secretas entre cantos em diagonal (Cozinha-Escritório, Jardim-Estar). */
export const PASSAGEM: Record<number, number> = { 0: 8, 8: 0, 2: 6, 6: 2 };
/** Casa inicial de cada suspeito, nas bordas. */
export const INICIO = [casa(7, 0), casa(16, 0), casa(23, 6), casa(16, 23), casa(7, 23), casa(0, 16)];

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
