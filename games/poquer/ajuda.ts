import type { Ajuda } from '../ajuda';

export const ajudaPoquer: Ajuda = {
  objetivo: 'Ganhar todas as fichas da mesa. Cada mão, forme a melhor combinação de 5 cartas usando suas 2 cartas e as 5 comunitárias, ou faça todos desistirem. Só fichas virtuais, sem dinheiro real.',
  passos: [
    'Todos começam com as mesmas fichas (padrão 1000). Cada mão você recebe 2 cartas fechadas. O botão (D) gira a cada mão; os dois jogadores seguintes pagam as apostas obrigatórias (blinds).',
    'Quatro rodadas de apostas: pré-flop (só suas 2 cartas), flop (3 comunitárias), turn (4ª) e river (5ª).',
    'Na sua vez: Desistir (perde o que já pôs), Passar (se ninguém apostou), Pagar (iguala a maior aposta), Apostar/Aumentar ou All-in (todas as fichas).',
    'A rodada acaba quando todos que continuam igualaram a maior aposta. Se só sobra um jogador, ele leva o pote sem mostrar as cartas.',
    'No showdown vence a melhor mão: straight flush, quadra, full house, flush, sequência, trinca, dois pares, par, carta alta. Empates dividem o pote.',
    'Quem vai all-in por menos só disputa a parte do pote que cobriu (side pot); o resto fica para os demais.',
    'As blinds dobram a cada 5 mãos (configurável). Quem zera as fichas é eliminado; vence o último com fichas.',
  ],
  dicas: ['Mãos fortes valem apostar; cartas ruins fora de posição, desista cedo.', 'Observe quem aposta alto só com certas rodadas: padrões aparecem.', 'Com poucas fichas diante das blinds, o all-in é mais forte que esperar.'],
};
