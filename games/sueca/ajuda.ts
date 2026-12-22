import type { Ajuda } from '../ajuda';

export const ajudaSueca: Ajuda = {
  objetivo: 'Em duplas (você e quem está à sua frente), fazer mais pontos de cartas em cada mão e ser a primeira dupla a chegar ao número de vitórias combinado (padrão 4).',
  passos: [
    'Baralho de 40 cartas (sem 8, 9 e 10). Cada jogador recebe 10. A última carta do distribuidor fica à mostra: o naipe dela é o trunfo.',
    'Ordem das cartas: Ás, 7, Rei, Valete, Dama, 6, 5, 4, 3, 2. Valem: Ás 11, 7 10, Rei 4, Valete 3, Dama 2 (120 pontos no total).',
    'Cada vaza tem 4 cartas, uma de cada jogador. Você é obrigado a assistir ao naipe da primeira carta; sem ele, joga qualquer uma (inclusive trunfo).',
    'Ganha a vaza o maior trunfo; sem trunfo, a maior carta do naipe jogado. Quem ganha leva as cartas para a dupla e abre a próxima vaza.',
    'Após 10 vazas, a dupla com 61 a 90 pontos ganha 1 vitória; 91 a 119, 2; 120 (bandeira), 4. Empate 60 a 60 não pontua.',
    'Vence a partida a dupla que primeiro alcançar o número de vitórias da sala.',
  ],
  dicas: ['Guarde Ás e 7 do trunfo para o momento certo.', 'Cartas de pontos (Ás, 7) dadas ao parceiro que vai ganhar a vaza são pontos seus.', 'Contar os trunfos que já saíram ajuda a decidir.'],
};
