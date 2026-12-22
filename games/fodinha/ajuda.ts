import type { Ajuda } from '../ajuda';

export const ajudaFodinha: Ajuda = {
  objetivo: 'Apostar quantas vazas você fará em cada rodada e acertar. Errar custa vidas; quem zera é eliminado e o último vivo vence.',
  passos: [
    'Baralho de 40 cartas (sem 8, 9 e 10). Todos começam com o mesmo número de vidas (padrão 5).',
    'A rodada começa com 1 carta por jogador, sobe de 1 em 1 até o máximo que o baralho permite (no máximo 10) e depois desce até 1, repetindo o ciclo.',
    'Uma carta é virada: a manilha é a carta seguinte a ela. Ordem fraca para forte: 4, 5, 6, 7, Dama, Valete, Rei, Ás, 2, 3. As manilhas vencem tudo; entre elas: ouros, espadas, copas, paus (paus é a maior).',
    'Na rodada de 1 carta ninguém vê a própria carta, só as dos outros. Jogue-a às cegas.',
    'Em ordem, cada um aposta quantas vazas fará. O último a apostar (o distribuidor) não pode fechar a soma igual ao número de cartas da rodada.',
    'Joga-se uma carta por vez, sem obrigação de naipe. Vence a carta mais forte; cartas iguais se anulam e vale a maior seguinte. Quem ganha abre a próxima vaza.',
    'Ao fim da rodada, cada um perde tantas vidas quanto a diferença entre o que apostou e o que fez. Zerou, está fora.',
  ],
  dicas: ['Cartas fortes valem mais cedo; manilhas quase sempre fazem vaza.', 'Aposte zero quando tiver só cartas fracas e muitas iguais aos outros.', 'Veja as apostas dos outros antes da sua: a soma diz quantas vazas sobram.'],
};
