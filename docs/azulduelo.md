# Azul Duelo (2 jogadores)

Regras conferidas no manual oficial em inglês (Next Move, 2025): https://cdn.svc.asmodee.net/production-nextmove/uploads/sites/4/2025/02/EN_AzulDuel_Rulebook_compressed2.pdf
Desenhos e textos próprios.

## Supostos (o manual não informa; constantes em `games/azulduelo/game.ts`)
- Cores das 18 placas e divisão 9 especiais / 9 coringa (`PLACAS`).
- Cores das 20 fichas: cada par de cores duas vezes (`FICHAS`).
- Pontos do medalhão por fileira: 1 a 6 (`VALOR_FILEIRA`; o manual só mostra fileira 2 = 2).
- Com 0 ponto não dá para comprar placa virada.

## Simplificações
- Objetivos finais: só os do primeiro jogo (fileira +3, coluna +7, diagonal +10). Os outros tabletes ficaram de fora.
- Domo resolvido um jogador por vez (no original é simultâneo).
- Placas devolvidas vão para o fundo na ordem em que foram compradas.
- Vaga única numa linha completa é preenchida sozinha.
