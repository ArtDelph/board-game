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

// Mapa 16x16: 9 cômodos de 4x4 separados por corredores de 2 casas.
// Lugar = número: casa do corredor (y*16+x) ou SALA + índice do cômodo.
export const LADO = 16;
export const SALA = 1000;
export const casa = (x: number, y: number) => y * LADO + x;
export const salaDe = (lugar: number): number | null => (lugar >= SALA ? lugar - SALA : null);
/** Canto superior esquerdo do cômodo. */
export const canto = (sala: number) => ({ x: (sala % 3) * 6, y: Math.floor(sala / 3) * 6 });
const faixaSala = (n: number) => n % 6 < 4;
export const ehCorredor = (c: number) => Number.isInteger(c) && c >= 0 && c < LADO * LADO && !(faixaSala(c % LADO) && faixaSala(Math.floor(c / LADO)));

/** Casa do corredor em frente a cada porta. */
export const PORTAS: number[][] = [
  [casa(4, 3)],
  [casa(5, 1), casa(8, 4)],
  [casa(13, 4)],
  [casa(4, 7), casa(1, 10)],
  [casa(7, 5), casa(8, 10)],
  [casa(11, 8), casa(14, 5)],
  [casa(2, 11)],
  [casa(7, 11), casa(10, 14)],
  [casa(11, 12)],
];
/** Passagens secretas entre cantos opostos. */
export const PASSAGEM: Record<number, number> = { 0: 8, 8: 0, 2: 6, 6: 2 };
/** Casa inicial de cada suspeito. */
export const INICIO = [casa(4, 0), casa(15, 4), casa(14, 11), casa(11, 15), casa(0, 11), casa(1, 4)];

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
