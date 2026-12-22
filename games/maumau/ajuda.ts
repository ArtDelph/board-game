import type { Ajuda } from '../ajuda';

export const ajudaMauMau: Ajuda = {
  objetivo: 'Ser o primeiro a ficar sem cartas na mão, combinando naipe ou valor com a carta de cima da pilha.',
  passos: [
    'Baralho de 52 cartas. Cada jogador recebe 5; uma carta comum abre a pilha de descarte.',
    'Na sua vez, jogue uma carta do mesmo naipe ou do mesmo valor da carta de cima. Sem carta jogável, compre 1: se servir, pode jogá-la; senão, passe.',
    '7: o próximo compra 2 cartas. Quem tiver um 7 pode somar outro 7 e passar a conta (+4, +6...). Quem não tiver compra tudo.',
    'Ás: o próximo jogador perde a vez. Dama: inverte o sentido (com 2 jogadores, você joga de novo).',
    'Valete: vale em qualquer carta e você escolhe o naipe seguinte (não vale sobre um 7 pendente).',
    'Mau-Mau: ao jogar a penúltima carta (ficando com 1), ative o botão "Mau-Mau!" antes de jogar. Se esquecer (opção ligada), compra 2 cartas.',
    'Vence quem esvaziar a mão primeiro.',
  ],
  dicas: ['Guarde o Valete para escapar de um naipe sem cartas.', 'Use Ás e Dama quando o próximo jogador está com poucas cartas.', 'Não esqueça do Mau-Mau na penúltima jogada.'],
};
