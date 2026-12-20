# Ito (Mitsuru Nakamura, Arclight/MeepleBR)

Cooperativo, 2–14 jogadores no original (aqui 2–10). Fonte: PDF do manual em português (`assets/originais/ito/raw/`, imagens extraídas uma vez).

## Regras
1. Cada jogador recebe em segredo uma carta de número (1–100). Vira-se a carta do topo da pilha: seu número indica a área da folha de temas (5 em 5), e o grupo escolhe 1 dos 5 temas. Cada tema tem escala 1 = ... e 100 = ...
2. Cada um dá uma dica pelo tema para o seu número (nada de números, valores ou quantidades) e coloca a carta na linha, da menor para a maior, partindo da carta "zero".
3. Todos confirmam; as cartas são viradas uma a uma. Todas em ordem crescente = vitória; uma menor que a anterior = derrota.
4. **Desafiador**: cada vitória seguida soma uma carta em jogo (um jogador por vez recebe 2). Derrota zera a sequência.
5. **Extremo**: quando todos têm 2 cartas, entra uma carta nova por vitória e as cartas na linha não mostram dono nem dica (as cartas coloridas dos jogadores não são usadas). Início exato no manual é ambíguo: aqui começa quando todos têm 2.

## Implementação
- `games/ito/game.ts`: moves `escolherTema`, `dica`, `colocar`, `tirar`, `pronto`, `voltar`, `revelar` e `novaRodada` (os dois últimos `client: false`, usam os números reais). `playerView` esconde `n` (e `dono`/`dica` no Extremo).
- Ids das cartas são embaralhados para não revelar o dono.
- Modo solo/voz: dicas são faladas (Voz) ou escritas no campo de dica.
