/** Disposição própria: cada carta (menos valetes) aparece uma vez em cima e uma embaixo, em serpentina por colunas. */
const VALORES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'queen', 'king'];

export const LADO = 10;
export const CANTOS = [0, 9, 90, 99];
export const CANTO = '*';

function metade(linha0: number, naipes: string[]): [number, string][] {
  const casas: number[] = [];
  for (let c = 0; c < LADO; c++) {
    for (let k = 0; k < 5; k++) {
      const i = (linha0 + (c % 2 ? 4 - k : k)) * LADO + c;
      if (!CANTOS.includes(i)) casas.push(i);
    }
  }
  const cartas = naipes.flatMap((n) => VALORES.map((v) => `${n}_${v}`));
  return casas.map((i, k) => [i, cartas[k]]);
}

export const TABULEIRO: string[] = (() => {
  const t: string[] = Array(LADO * LADO).fill(CANTO);
  for (const [i, c] of [...metade(0, ['spade', 'heart', 'club', 'diamond']), ...metade(5, ['club', 'diamond', 'spade', 'heart'])]) t[i] = c;
  return t;
})();
