# Blackjack (21)

1 a 6 jogadores contra a banca automática. Fichas virtuais, 6 baralhos (312 cartas), rodadas sucessivas.

- Sala (`setupData`): `fichas` (100..100000, padrão 1000), `minAposta` (1..1000, padrão 10), `rodadas` (0..100, padrão 0 = sem limite).
- Aposta antes da mão (todos ao mesmo tempo). 2 cartas para cada um; banca: 1 aberta, 1 fechada.
- Ás 1/11, figuras 10. Ações: pedir, parar, dobrar (só com 2 cartas, recebe 1 carta), dividir (par de mesmo valor, 1 divisão; Ás dividido recebe 1 carta cada; 21 após dividir não é blackjack).
- Banca compra até 17 e para em qualquer 17 (inclusive 17 mole).
- Pagamentos: vitória 1:1; blackjack 3:2 (arredonda para baixo); empate devolve; estouro perde.
- Banca com blackjack é revelada na hora (sem seguro): quem não tem blackjack perde, quem tem empata.
- Seguro, render (surrender) e nova divisão: omitidos.
- Sapato novo embaralhado quando restam menos de 104 cartas. Sem fichas para o mínimo = fora.
- Fim: limite de rodadas, todos sem fichas, ou botão Encerrar. Vence quem tiver mais fichas.
