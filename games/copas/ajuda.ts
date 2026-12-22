import type { Ajuda } from '../ajuda';

export const ajudaCopas: Ajuda = {
  objetivo: 'Cada um por si: evitar levar copas (1 ponto cada) e a dama de espadas (13 pontos). Quando alguém passa do limite (padrão 100), vence quem tiver MENOS pontos.',
  passos: [
    'Baralho de 52 cartas, 13 para cada jogador. Em cada mão, antes de jogar, escolha 3 cartas para passar: esquerda, direita, frente e sem passar (em rotação).',
    'Quem tem o 2 de paus abre a primeira vaza com ele. Na primeira vaza não se jogam pontos (copas ou dama de espadas), se houver outra carta.',
    'Assista ao naipe da primeira carta; sem ele, jogue qualquer uma. Ganha a vaza a maior carta do naipe jogado (Ás é a maior) e quem ganha abre a próxima.',
    'Não se pode abrir uma vaza com copas até que copas tenha sido jogada (quebrada), salvo se só tiver copas.',
    'Quem ganha a vaza leva as cartas: cada copa vale 1 ponto e a dama de espadas 13 (26 por mão).',
    'Atirar na lua: quem levar todas as copas e a dama de espadas fica com 0 e os outros três ganham 26 cada.',
    'O jogo termina quando alguém chega ao limite de pontos; vence quem tem menos (empate no menor continua).',
  ],
  dicas: ['Passe suas cartas altas e a dama de espadas se tiver poucas espadas baixas.', 'Fique sem um naipe para poder descartar pontos nos outros.', 'Cuidado: jogar copas sobre um adversário pode também ajudar a ele a fugir ou a tentar a lua.'],
};
