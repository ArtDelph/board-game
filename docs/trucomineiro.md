# Truco Mineiro (`trucomineiro`)

- 2 ou 4 jogadores (4 = duplas 0&2 x 1&3; 3 cai em modo individual sem suporte oficial). Baralho de 40 (sem 8, 9, 10), 3 cartas cada. Vence quem chegar a 12 pontos.
- Manilhas FIXAS (ordem): Zap (4 paus), 7 copas, Espadilha (A espadas), 7 ouros; depois 3, 2, A, K, J, Q, 7, 6, 5, 4 (restantes). Mesma força = empate (cangou).
- Mão vale 2. Escala: truco 4, seis 6, dez 10, doze 12. Quem aceita passa a ser o dono do próximo aumento. Correr dá ao pedinte o valor anterior da mão.
- Melhor de 3 rodadas. Cangou: 1ª empata -> vale a 2ª; 2ª empata -> vale a 1ª; 3ª empata -> vale a 1ª, e se tudo empata vence o time de quem abriu a mão. Cartas cobertas na 2ª e 3ª rodada (perdem de qualquer aberta).
- Mão de dez (opção de sala `dez`, padrão ligada, só duplas/2 jogadores): o time com 10 vê as cartas do parceiro (playerView) e decide jogar (vale 4, sem truco) ou correr (2 pontos ao rival). Ambos com 10 = mão de ferro: vale 2, sem truco, sem ver cartas.
- Escolhas: vencer a mão com a tabela acima não limita a 12 (o jogo acaba com >= 12). Quem abre a mão roda a cada mão.
- Sinais (só em duplas, `sinais.ts`, comum ao Paulista e ao Mineiro): zap, copas, espadas, ouros, um 3, fraco; até 4 por mão, podem ser mentira. O servidor só envia à própria dupla.
