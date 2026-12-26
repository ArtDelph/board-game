export type Tipo = 'moeda' | 'nota' | 'vaia' | 'acao';
export interface CartaBarracao {
  chave: string;
  nome: string;
  tipo: Tipo;
  custo: number;
  texto: string;
  moeda?: number;
  notas?: number;
  /** Ganhos fixos da ação; o resto está em `especial` (game.ts). */
  cartas?: number;
  acoes?: number;
  compras?: number;
  dinheiro?: number;
}

const c = (chave: string, nome: string, tipo: Tipo, custo: number, texto: string, extra: Partial<CartaBarracao> = {}): CartaBarracao => ({ chave, nome, tipo, custo, texto, ...extra });

/** O índice na lista é o id da carta. */
export const CARTAS: CartaBarracao[] = [
  c('vaquinha', 'Vaquinha', 'moeda', 0, 'Vale 1 de dinheiro.', { moeda: 1 }),
  c('rifa', 'Rifa', 'moeda', 3, 'Vale 2 de dinheiro.', { moeda: 2 }),
  c('patrocinio', 'Patrocínio', 'moeda', 7, 'Vale 3 de dinheiro.', { moeda: 3 }),
  c('ala', 'Ala', 'nota', 2, 'Vale 1 nota no fim do jogo.', { notas: 1 }),
  c('carro', 'Carro', 'nota', 4, 'Vale 2 notas no fim do jogo.', { notas: 2 }),
  c('abrealas', 'Abre-alas', 'nota', 9, 'Vale 7 notas. Se esta pilha acabar, o jogo termina.', { notas: 7 }),
  c('vaia', 'Vaia', 'vaia', 0, 'Vale -1 nota e não faz nada.', { notas: -1 }),
  c('mutirao', 'Mutirão', 'acao', 2, 'Destrua até 2 cartas da mão. Se destruir alguma, +1 de dinheiro.'),
  c('passista', 'Passista', 'acao', 2, '+1 carta, +1 ação. Com outra Passista já na avenida, +1 de dinheiro.', { cartas: 1, acoes: 1 }),
  c('costureira', 'Costureira', 'acao', 3, '+1 ação, +1 de dinheiro. Descarte até 3 cartas e compre a mesma quantidade.', { acoes: 1, dinheiro: 1 }),
  c('ambulante', 'Ambulante', 'acao', 3, '+1 compra. +1 de dinheiro por carta diferente na avenida (até 4).', { compras: 1 }),
  c('concentracao', 'Concentração', 'acao', 3, '+1 ação, +2 cartas. Depois descarte 1 carta.', { acoes: 1, cartas: 2 }),
  c('brecho', 'Brechó', 'acao', 4, 'Destrua até 1 carta da mão: ganhe o custo dela em dinheiro, mais 1.'),
  c('puxador', 'Puxador', 'acao', 4, '+1 compra, +2 de dinheiro. Se for a primeira ação da vez, +1 ação.', { compras: 1, dinheiro: 2 }),
  c('mestresala', 'Mestre-Sala', 'acao', 4, '+2 cartas. Com Porta-Bandeira na avenida, +2 ações.', { cartas: 2 }),
  c('portabandeira', 'Porta-Bandeira', 'acao', 4, '+1 ação, +1 compra, +1 de dinheiro. Com Mestre-Sala na avenida, +2 cartas.', { acoes: 1, compras: 1, dinheiro: 1 }),
  c('carnavalesco', 'Carnavalesco', 'acao', 5, '+1 ação. Pegue da banca, direto para a mão, uma carta que custe até 4.', { acoes: 1 }),
  c('bateria', 'Bateria', 'acao', 5, '+1 ação. Compre cartas até ficar com 6 na mão.', { acoes: 1 }),
  c('fofoca', 'Fofoca', 'acao', 5, '+2 de dinheiro. Cada rival recebe uma Vaia no descarte.', { dinheiro: 2 }),
  c('fiscal', 'Fiscal', 'acao', 4, '+2 de dinheiro. Cada rival com 5 ou mais cartas descarta 1 sorteada.', { dinheiro: 2 }),
  c('rainha', 'Rainha', 'acao', 6, '+3 cartas, +1 ação, +1 compra.', { cartas: 3, acoes: 1, compras: 1 }),
];

export const ID = Object.fromEntries(CARTAS.map((x, i) => [x.chave, i])) as Record<string, number>;
