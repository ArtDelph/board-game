import type { Ajuda } from '../ajuda';

export const ajudaTrucoMineiro: Ajuda = {
  objetivo: 'Ser o primeiro jogador (ou dupla) a chegar a 12 pontos, vencendo mãos de até 3 rodadas.',
  passos: [
    'Baralho de 40 cartas (sem 8, 9 e 10), 3 cartas para cada um. Em 4 jogadores, jogam duplas (0 e 2 contra 1 e 3).',
    'Manilhas fixas, da mais forte: Zap (4 de paus), 7 de copas, Espadilha (A de espadas) e 7 de ouros. Depois: 3, 2, A, K, J, Q, 7, 6, 5, 4.',
    'Cada rodada vence a carta mais forte; quem ganha 2 rodadas leva a mão. A mão vale 2 pontos.',
    'Na sua vez, peça Truco (4). Quem responde aceita, corre (o pedinte leva o valor anterior) ou aumenta: Seis (6), Dez (10), Doze (12).',
    'Empate (cangou): se a 1ª empata, vale a 2ª; se a 2ª empata, vale a 1ª; se todas empatam, vence a dupla de quem começou a mão.',
    'Na 2ª e na 3ª rodada você pode jogar a carta coberta: ela perde de qualquer carta aberta.',
    'Mão de dez: o time com 10 pontos olha as cartas do parceiro e decide jogar (vale 4, sem truco) ou correr (2 pontos ao adversário). Se os dois têm 10, mão de ferro: vale 2, sem truco.',
    'Em duplas, o botão Sinal faz uma careta que só o seu parceiro vê: zap, copas, espadas, ouros, um 3 ou fraco. São até 4 por mão, e dá para mentir.',
  ],
  dicas: ['Guarde a manilha para a rodada decisiva.', 'Na mão de dez, conte com as cartas do parceiro antes de decidir.'],
};
