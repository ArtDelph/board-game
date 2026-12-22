import type { Ajuda } from '../ajuda';

export const ajudaPife: Ajuda = {
  objetivo: 'Formar 3 jogos de 3 cartas com as 9 da mão e bater primeiro. Em cada mão, quem não bate soma pontos das cartas que sobraram; a partida acaba quando alguém chega ao alvo, e vence quem tiver menos pontos.',
  passos: [
    'Cada jogador recebe 9 cartas. Uma carta vai para o descarte e o resto forma o monte.',
    'Na sua vez, compre a carta de cima do monte OU a de cima do descarte. Depois descarte uma (a 10ª carta).',
    'Jogo = trinca (3 cartas do mesmo valor, naipes diferentes) ou sequência (3 cartas seguidas do mesmo naipe; Ás vale baixo ou alto, sem dar a volta).',
    'Curinga (opção da sala): os coringas e, se escolhido, também os 2. Cada curinga substitui qualquer carta, no máximo 1 por jogo.',
    'Bata ao ter as 9 cartas restantes em 3 jogos, descartando a 10ª. A mão acaba e os outros somam pontos do que sobrou.',
    'Pontos das sobras: Ás, J, Q, K e 10 valem 10; as demais, o número; curinga 20. Quem bate faz 0.',
  ],
  dicas: ['Guarde cartas que combinem de mais de um jeito.', 'Observe o que os rivais pegam no descarte: mostra o que buscam.', 'Descartar cedo cartas de pontos altos reduz o prejuízo se o rival bater.'],
};
