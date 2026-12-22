import type { Ajuda } from '../ajuda';

export const ajudaEscopa: Ajuda = {
  objetivo: 'Capturar cartas da mesa e fazer pontos a cada mão (escopas, mais cartas, mais ouros, 7 de ouros e primiera). Vence quem chegar primeiro ao alvo de pontos (padrão 11).',
  passos: [
    'Baralho de 40 cartas (sem 8, 9 e 10); Valete vale 8, Dama 9 e Rei 10. Cada jogador recebe 3 cartas e 4 ficam abertas na mesa. Com 4 jogadores, jogam duplas (0 e 2 contra 1 e 3).',
    'Na sua vez, jogue uma carta. Se houver na mesa carta do mesmo valor, você a captura (obrigatório; só uma). Sem igual, pode capturar cartas cuja soma seja o valor da sua. Sem captura possível, a carta fica na mesa.',
    'Escopa: se sua captura deixar a mesa vazia, é 1 ponto (não vale na última jogada da mão).',
    'Quando as mãos acabam, distribuem-se mais 3 cartas até o baralho acabar. As cartas que sobrarem na mesa vão para quem capturou por último.',
    'Pontos da mão: 1 por escopa; 1 para quem tem mais cartas; 1 para mais ouros; 1 pelo 7 de ouros; 1 pela primiera (melhor soma com uma carta de cada naipe: 7=21, 6=18, Ás=16, 5=15, 4=14, 3=13, 2=12, figuras=10). Empate não pontua.',
    'A partida termina quando um lado chega ao alvo e está na frente; senão, nova mão.',
  ],
  dicas: ['Capture o 7 de ouros e os 7 sempre que puder.', 'Evite deixar na mesa uma soma fácil de capturar para limpar a mesa.', 'Guarde cartas baixas para fazer somas depois.'],
};
