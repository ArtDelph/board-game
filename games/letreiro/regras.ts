// Letreiro: tabuleiro, peças e pontuação (puro; usado pelo servidor e pela prévia na tela).
// Layout de bônus, quantidades e valores são próprios deste jogo (docs/letreiro.md).
export const LADO = 15, CENTRO = 112, NA_MAO = 7, BONUS_TODAS = 50, MAX_SECAS = 6;
export const CORINGA = '?';

/** [peça, quantidade, pontos] */
const PECAS: [string, number, number][] = [
  ['a', 13, 1], ['e', 11, 1], ['i', 9, 1], ['o', 10, 1], ['s', 7, 1], ['u', 6, 1], ['m', 5, 1], ['r', 6, 1], ['t', 5, 1],
  ['d', 5, 2], ['l', 4, 2], ['c', 4, 2], ['p', 4, 2], ['n', 4, 2], ['b', 3, 3],
  ['f', 2, 4], ['g', 2, 4], ['h', 2, 4], ['v', 2, 4], ['j', 2, 5], ['q', 1, 6], ['x', 1, 8], ['z', 1, 8], [CORINGA, 3, 0],
];
export const VALOR: Record<string, number> = Object.fromEntries(PECAS.map(([l, , v]) => [l, v]));
export const sacoCheio = () => PECAS.flatMap(([l, n]) => Array<string>(n).fill(l));

export type Bonus = 'P3' | 'P2' | 'L3' | 'L2';
/** Um oitavo do tabuleiro; o resto sai por espelhamento. */
const BASE: Record<Bonus, [number, number][]> = {
  P3: [[0, 3]], P2: [[2, 2], [3, 7], [7, 7]], L3: [[1, 5], [5, 5]], L2: [[0, 0], [2, 6], [4, 4], [6, 6]],
};
export const BONUS: Record<number, Bonus> = {};
for (const [tipo, casas] of Object.entries(BASE) as [Bonus, [number, number][]][])
  for (const [a, b] of casas)
    for (const [l, c] of [[a, b], [b, a]]) for (const y of [l, 14 - l]) for (const x of [c, 14 - c]) BONUS[y * LADO + x] = tipo;

export interface Peca { l: string; coringa: boolean }
export type Tabuleiro = (Peca | null)[];
export interface Nova extends Peca { casa: number }
export interface Palavra { w: string; pts: number; casas: number[] }
export type Analise = { erro: string } | { palavras: Palavra[]; total: number };

/** Confere o formato da jogada e soma os pontos. Não olha o dicionário. */
export function analisar(tab: Tabuleiro, novas: Nova[]): Analise {
  if (!novas.length) return { erro: 'Coloque ao menos uma peça.' };
  const nova = new Map(novas.map((n) => [n.casa, n]));
  if (nova.size !== novas.length || novas.some((n) => !(n.casa >= 0 && n.casa < LADO * LADO) || tab[n.casa])) return { erro: 'Casa ocupada.' };
  const peca = (casa: number): Peca | null => nova.get(casa) ?? tab[casa];

  const linhas = new Set(novas.map((n) => Math.floor(n.casa / LADO))), colunas = new Set(novas.map((n) => n.casa % LADO));
  if (linhas.size > 1 && colunas.size > 1) return { erro: 'As peças precisam ficar na mesma linha ou coluna.' };
  const ordem = novas.map((n) => n.casa).sort((a, b) => a - b);
  const salto = linhas.size === 1 ? 1 : LADO;
  for (let c = ordem[0]; c <= ordem[ordem.length - 1]; c += salto) if (!peca(c)) return { erro: 'Não pode deixar espaço no meio da palavra.' };

  const primeira = tab.every((p) => !p);
  if (primeira && !nova.has(CENTRO)) return { erro: 'A primeira palavra passa pelo centro.' };

  /** Palavra que passa por `casa` andando de `d` em `d` (1 = deitada, 15 = em pé). */
  const trecho = (casa: number, d: number) => {
    const mesma = (a: number, b: number) => b >= 0 && b < LADO * LADO && (d === LADO || Math.floor(a / LADO) === Math.floor(b / LADO));
    let i = casa;
    while (mesma(i, i - d) && peca(i - d)) i -= d;
    const casas = [i];
    while (mesma(i, i + d) && peca(i + d)) casas.push((i += d));
    return casas;
  };
  const vistas = new Map<string, number[]>();
  for (const n of novas) for (const d of [1, LADO]) {
    const casas = trecho(n.casa, d);
    if (casas.length > 1) vistas.set(`${d}:${casas[0]}`, casas);
  }
  if (!vistas.size) return { erro: primeira ? 'A palavra precisa ter 2 letras ou mais.' : 'A jogada precisa formar uma palavra.' };
  const lista = [...vistas.values()];
  if (!primeira && !lista.some((casas) => casas.some((c) => !nova.has(c)))) return { erro: 'A jogada precisa encostar no que já está na mesa.' };

  const palavras = lista.map((casas) => {
    let soma = 0, vezes = 1;
    for (const c of casas) {
      const p = peca(c)!, b = nova.has(c) ? BONUS[c] : undefined;
      soma += (p.coringa ? 0 : VALOR[p.l]) * (b === 'L2' ? 2 : b === 'L3' ? 3 : 1);
      vezes *= b === 'P2' ? 2 : b === 'P3' ? 3 : 1;
    }
    return { w: casas.map((c) => peca(c)!.l).join(''), pts: soma * vezes, casas };
  }).sort((a, b) => b.casas.length - a.casas.length);
  const total = palavras.reduce((s, p) => s + p.pts, 0) + (novas.length === NA_MAO ? BONUS_TODAS : 0);
  return { palavras, total };
}
