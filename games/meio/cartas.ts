// Meio a Meio: hortas divididas entre vizinhos. Mudas (número e cor) e pedidos (objetivos do canteiro).

export const CORES = [
  { nome: 'tomate', plural: 'tomates', simbolo: '●' },
  { nome: 'cenoura', plural: 'cenouras', simbolo: '▲' },
  { nome: 'couve', plural: 'couves', simbolo: '■' },
  { nome: 'berinjela', plural: 'berinjelas', simbolo: '◆' },
] as const;
export const MUDAS_NA_MAO = 9, PEDIDOS_NA_MAO = 4;
export const NA_MAO = MUDAS_NA_MAO + PEDIDOS_NA_MAO;

export interface Muda { v: number; c: number }
export interface Pedido {
  nome: string;
  texto: string;
  pontos: 1 | 2 | 3 | 4;
  /** Cópias no baralho. */
  copias: number;
  /** `i` = canteiro do pedido; `todos` = mudas de cada canteiro. */
  vale: (i: number, todos: Muda[][]) => boolean;
}

const soma = (z: Muda[]) => z.reduce((s, m) => s + m.v, 0);
const quantos = (z: Muda[], f: (m: Muda) => boolean) => z.filter(f).length;
const porCor = (z: Muda[]) => CORES.map((_, c) => quantos(z, (m) => m.c === c));
const porValor = (z: Muda[]) => Array.from({ length: 9 }, (_, i) => quantos(z, (m) => m.v === i + 1));
/** Estritamente mais que todos os outros canteiros: empate não vale. */
const lider = (i: number, todos: Muda[][], f: (z: Muda[]) => number) => todos.every((z, k) => k === i || f(todos[i]) > f(z));

const so = (f: (z: Muda[]) => boolean) => (i: number, todos: Muda[][]) => f(todos[i]);
const p = (nome: string, pontos: Pedido['pontos'], copias: number, texto: string, vale: Pedido['vale']): Pedido => ({ nome, pontos, copias, texto, vale });
const maisDaCor = (c: number): Pedido =>
  p(`Festa da ${CORES[c].nome}`, 3, 1, `Mais ${CORES[c].plural} que qualquer outro canteiro.`, (i, t) => lider(i, t, (z) => porCor(z)[c]));

export const PEDIDOS: Record<string, Pedido> = {
  farta: p('Horta farta', 2, 2, 'A soma das mudas é 46 ou mais.', so((z) => soma(z) >= 46)),
  leve: p('Horta leve', 2, 2, 'A soma das mudas é 36 ou menos.', so((z) => soma(z) <= 36)),
  arco: p('Salada completa', 1, 2, 'Pelo menos uma muda de cada uma das 4 cores.', so((z) => porCor(z).every((n) => n > 0))),
  touceira: p('Touceira', 2, 2, '4 ou mais mudas da mesma cor.', so((z) => porCor(z).some((n) => n >= 4))),
  trinca: p('Três iguais', 2, 2, '3 ou mais mudas com o mesmo número.', so((z) => porValor(z).some((n) => n >= 3))),
  escada: p('Escadinha', 2, 2, '5 números seguidos, como 3-4-5-6-7.', so((z) => /11111/.test(porValor(z).map((n) => (n ? 1 : 0)).join('')))),
  semNove: p('Sem exagero', 2, 1, 'Nenhuma muda de número 9 (com ao menos 1 muda).', so((z) => z.length > 0 && z.every((m) => m.v !== 9))),
  falta: p('Cor de folga', 3, 1, 'Falta uma cor inteira (com ao menos 5 mudas).', so((z) => z.length >= 5 && porCor(z).some((n) => n === 0))),
  cheia: p('Canteiro cheio', 1, 1, '10 mudas ou mais.', so((z) => z.length >= 10)),
  respiro: p('Espaço pra crescer', 2, 1, 'De 1 a 7 mudas.', so((z) => z.length >= 1 && z.length <= 7)),
  pares: p('De dois em dois', 1, 1, 'Mais números pares que ímpares.', so((z) => quantos(z, (m) => m.v % 2 === 0) * 2 > z.length)),
  grandes: p('Gigantes', 2, 1, '3 ou mais mudas de número 8 ou 9.', so((z) => quantos(z, (m) => m.v >= 8) >= 3)),
  brotos: p('Berçário', 2, 1, '3 ou mais mudas de número 1 ou 2.', so((z) => quantos(z, (m) => m.v <= 2) >= 3)),
  redonda: p('Conta redonda', 4, 2, 'A soma termina em 0 ou 5 (com ao menos 1 muda).', so((z) => z.length > 0 && soma(z) % 5 === 0)),
  variada: p('Vitrine de números', 4, 2, '7 ou mais números diferentes.', so((z) => porValor(z).filter((n) => n > 0).length >= 7)),
  campea: p('Melhor colheita', 3, 2, 'Soma maior que a de qualquer outro canteiro.', (i, t) => lider(i, t, soma)),
  miuda: p('A mais modesta', 3, 1, 'Soma menor que a de qualquer outro canteiro.', (i, t) => lider(i, t, (z) => -soma(z))),
  lotada: p('Mutirão', 2, 2, 'Mais mudas que qualquer outro canteiro.', (i, t) => lider(i, t, (z) => z.length)),
  tomate: maisDaCor(0),
  cenoura: maisDaCor(1),
  couve: maisDaCor(2),
  berinjela: maisDaCor(3),
};

// Ids: muda "m<cor>-<valor>-<cópia>", pedido "p-<tipo>-<cópia>".
export const BARALHO_MUDAS = CORES.flatMap((_, c) => Array.from({ length: 9 }, (_, v) => [`m${c}-${v + 1}-a`, `m${c}-${v + 1}-b`]).flat());
export const BARALHO_PEDIDOS = Object.entries(PEDIDOS).flatMap(([k, d]) => Array.from({ length: d.copias }, (_, i) => `p-${k}-${i}`));

export const ehPedido = (id: string) => id.startsWith('p-');
export const muda = (id: string): Muda => ({ c: Number(id[1]), v: Number(id.split('-')[1]) });
export const pedido = (id: string) => PEDIDOS[id.split('-')[1]];
