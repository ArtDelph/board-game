import type { Ajuda } from '../ajuda';

export const ajudaBlackjack: Ajuda = {
  objetivo: 'Chegar mais perto de 21 do que a banca, sem passar. Cada jogador joga contra a banca (que joga sozinha) com fichas virtuais.',
  passos: [
    'Todos começam com as fichas da sala (padrão 1000). Antes de cada mão, cada um faz sua aposta (mínimo da sala, padrão 10).',
    'Cada jogador recebe 2 cartas abertas; a banca recebe 1 aberta e 1 fechada. Ás vale 1 ou 11, figuras valem 10, as demais o número.',
    'Na sua vez: Pedir (mais uma carta), Parar, Dobrar (só com 2 cartas: dobra a aposta e recebe exatamente 1 carta) ou Dividir (2 cartas de mesmo valor viram 2 mãos, com outra aposta igual; só 1 divisão; Ás dividido recebe só 1 carta cada).',
    'Passou de 21, estourou e perde a aposta. A banca revela a carta fechada e compra até ter 17 ou mais (para em qualquer 17).',
    'Vencer a banca paga 1 para 1. Blackjack (Ás + figura/10 nas 2 primeiras cartas, sem dividir) paga 3 para 2. Empate devolve a aposta. Seguro não existe nesta versão.',
    'Se a banca tiver blackjack, ela é revelada logo e quem não tem blackjack perde. Depois, clique em Próxima rodada. Quem ficar sem fichas para o mínimo fica de fora.',
  ],
  dicas: ['Com 11 ou menos, pedir nunca estoura.', 'Dobrar com 10 ou 11 contra carta fraca da banca costuma valer a pena.', 'Dividir Ases e 8s é quase sempre bom; nunca divida 10s.'],
};
