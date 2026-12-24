# Truco Paulista (`truco`)

- 2 a 4 jogadores; 4 = duplas 0&2 x 1&3; 2 = 1x1; 3 = cada um por si. Baralho de 40 cartas (sem 8, 9, 10). Jogo até 12 pontos.
- Ordem (fraca a forte): 4 5 6 7 Q J K A 2 3. Manilhas sempre acima; entre manilhas: paus > copas > espadas > ouros.
- Opção `manilha`: `virada` (padrão; vira a carta e a manilha é a seguinte na ordem) ou `fixa` (4 paus, 7 copas, A espadas, 7 ouros).
- Opção `onze` (padrão ligada): mão de onze simples (time com 11 joga valendo 3 sem truco ou corre dando 1 ponto). Ambos com 11 = mão de ferro: vale 1, sem truco.
- Mão: 3 cartas cada, até 3 rodadas, melhor de 3. Empates: 1ª empata -> vale a 2ª; 2ª empata -> vale a 1ª; 3 empates -> time de quem começou a mão.
- Cartas encobertas só na 2ª/3ª rodada; valem menos que qualquer carta aberta.
- Truco 3, Seis 6, Nove 9, Doze 12: pedido só na própria vez; o adversário aceita, corre (quem pediu ganha o valor anterior) ou aumenta. Quem aceitou tem o direito do próximo aumento.
- Simplificações: sem ver a mão do parceiro no onze; em 3 jogadores qualquer adversário responde pelo pedido.
- Sinais (só em duplas, `sinais.ts`, comum ao Paulista e ao Mineiro): zap, copas, espadas, ouros, um 3, fraco; até 4 por mão, podem ser mentira. O servidor só envia à própria dupla.
