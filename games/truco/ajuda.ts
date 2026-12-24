import type { Ajuda } from '../ajuda';

export const ajuda: Ajuda = {
  objetivo: 'Ser a primeira dupla (ou jogador) a chegar a 12 pontos, vencendo mãos de 3 rodadas.',
  passos: [
    'Baralho de 40 cartas (sem 8, 9 e 10). Cada um recebe 3 cartas. Em 4 jogadores, jogam duplas (0 e 2 contra 1 e 3).',
    'Cada mão tem até 3 rodadas: cada jogador joga uma carta e a mais forte vence a rodada. Quem vence 2 rodadas leva a mão (vale 1 ponto).',
    'Ordem das cartas (da mais fraca à mais forte): 4, 5, 6, 7, Q, J, K, A, 2, 3. As manilhas vencem todas.',
    'Manilha virada: vira-se uma carta e a manilha é a seguinte na ordem (paus > copas > espadas > ouros). Manilha fixa: 4 de paus, 7 de copas, A de espadas e 7 de ouros.',
    'Na sua vez, você pode pedir Truco (vale 3). O adversário aceita, corre (você ganha os pontos atuais) ou aumenta: Seis, Nove e Doze.',
    'Empate de rodada: se a 1ª empata, quem vence a 2ª leva a mão; se a 2ª empata, vale a 1ª; se tudo empata, vence quem começou a mão.',
    'Na 2ª e na 3ª rodada você pode jogar a carta coberta: ela perde de qualquer carta aberta.',
    'Mão de onze (opcional): com 11 pontos, o time decide jogar a mão valendo 3 (sem truco) ou correr e dar 1 ponto ao adversário.',
    'Em duplas, o botão Sinal faz uma careta que só o seu parceiro vê: zap, copas, espadas, ouros, um 3 ou fraco. São até 4 por mão, e dá para mentir.',
  ],
  dicas: ['Guarde a manilha para a rodada decisiva.', 'Blefe com o truco: o adversário nunca sabe se você tem carta.'],
};
