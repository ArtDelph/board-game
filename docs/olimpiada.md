# Olimpíada Maluca (`olimpiada`, 2-6 jogadores)

Baseado em **Magical Athlete** (CMYK, 2025; Takashi Ishida e Richard Garfield) e **Magical Athlete: Second Wind**.
Nomes, textos e arte são próprios. O nome original de cada corredor está em `games/olimpiada/dados.ts`.

## Fontes
- Manual oficial da caixa 1 (texto completo): https://johnnlds.github.io/Magical-Athlete-Racers/officialrules.pdf
- Second Wind (transcrição): https://www.rulespal.com/magical-athlete-second-wind/rulebook
- Pistas (simulador de fã): https://github.com/pschonev/magsim (`engine/board.py`)

## Regras (resumo)
- Draft de 4 corredores (2 serpentinas, 2× jogadores abertos). 2 jogadores: 8 corredores cada, 2 por corrida.
- 4 corridas; cada corredor corre uma vez. Escolha simultânea e secreta.
- Vez: rola 1 dado e anda (movimento principal). A corrida acaba quando o 2º cruza a chegada, ou quando sobra um.
- Ordem de efeitos: casa da pista, jogador da vez, demais em sentido horário.
- Tropeço: perde o próximo movimento principal. Teleporte não conta como andar.
- Laço infinito: completa uma vez e para.
- Caixas misturadas: Volta Mansa, Mato Bravo, Rodopio, Redemoinho. Uma caixa só: alterna as 2 pistas dela.

## Suposto por nós (conferir com o jogo físico)
- Chip das corridas 2-4: 4/2, 5/2, 6/3 (o manual só dá 3/1 na 1ª).
- Volta Mansa sem casas especiais: **conferido** na foto oficial do tabuleiro inteiro (cmyk.games, `MA_29069_wide.jpg`). magicalathlete.org está errado nisso.
- Casas do Mato Bravo e redemoinhos do Redemoinho vêm do simulador `magsim`.
- Casas dos redemoinhos do Rodopio (5-9, 18-21, 25-27) são inventadas: não há fonte.
- Chegada na casa 30 e curvas nas casas 12 e 15: **conferidas** na mesma foto para a Volta Mansa; nas outras pistas é suposição.
- Variante de 3 jogadores com corredor duplo não foi feita.
