# Fodinha

- 2 a 8 jogadores, 40 cartas (sem 8, 9, 10). Vidas iniciais: opção `vidas` (padrão 5, 1 a 20).
- Força (fraca para forte): 4, 5, 6, 7, Dama, Valete, Rei, Ás, 2, 3. Vira = carta virada após a distribuição; manilha = valor seguinte (3 -> 4). Manilhas vencem tudo; entre elas ouros < espadas < copas < paus.
- Rodadas: 1 carta, 2, ... até o máximo (`min(10, floor(39 / vivos))`), depois desce até 1 e repete o ciclo. Só os vivos recebem cartas.
- Apostas públicas e em sequência a partir do jogador depois do distribuidor; o distribuidor (último) não pode fazer a soma igual ao número de cartas.
- Na rodada de 1 carta cada um vê só as cartas dos outros (a própria vai às cegas).
- Vazas: sem obrigação de naipe. Cartas de mesmo valor (não manilha) se anulam; vence a mais forte restante. Se todas se anulam, a vaza não é de ninguém e o mesmo jogador abre de novo.
- Fim da rodada: perde-se |apostado − feito| vidas; zerou, é eliminado. Vence o último vivo (todos zerados na mesma rodada = empate).
