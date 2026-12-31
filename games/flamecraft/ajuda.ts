import { HIDRAS, NOME_BEM, PODER, type Bem } from './dados';

export const ajudaFlamecraft = {
  objetivo: 'Cuide dos dragõezinhos artesãos da vila: visite lojas, junte bens, lance encantamentos e termine com a maior fama.',
  passos: [
    'No seu turno, vá a uma loja diferente da anterior. Para entrar onde há outros, dê a cada um 1 bem ou moeda.',
    'Colher: ganhe o bem da loja e 1 por dragão e por encantamento; coloque 1 dragão (ganhando o prêmio do espaço), acenda 1 dragão e use a loja, nessa ordem.',
    'Encantar: pague um encantamento do mesmo ícone da loja, ganhe o prêmio e acenda quantos dragões dali quiser (até 3 encantamentos por loja).',
    'Toque num dragão (na mão, na loja ou no parque) para ver o que ele faz antes de jogar. Acender um dragão usa o poder dele:',
    ...(Object.keys(PODER) as Bem[]).map((b) => `Dragão de ${NOME_BEM[b]}: ${PODER[b]}`),
    ...Object.values(HIDRAS).map((h) => `${h.nome} (híbrido de ${h.tipos.map((t) => NOME_BEM[t]).join(' e ')}): ${h.poder}`),
    'Encher o último espaço de uma loja traz uma loja nova, que abre no fim do turno.',
    'Visitantes de sol pontuam durante a partida; os de lua, só no fim.',
    'No fim do turno, fique com no máximo 6 dragões e 7 de cada bem. O parque e os encantamentos voltam a 5.',
    'Quando o baralho de dragões ou o de encantamentos acaba, cada um joga mais um turno. Moeda guardada vale ♥1.',
    'Solo: depois do seu turno, um dragão chega à vila, chama o guardião da cor dele e pode trazer um encantamento.',
    'Conquistas do solo: com 75 de fama (90 com módulos) escolha 1 conquista cumprida; com 90 (110), até 2. Elas mudam os baralhos das próximas partidas e ficam salvas neste navegador.',
  ],
  dicas: ['Moedas pagam qualquer bem, menos onde o encantamento proíbe.', 'Encantar rende mais quando a loja está cheia de dragões.'],
};
