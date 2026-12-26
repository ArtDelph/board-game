# Harmonies

Regras seguidas: manual da Libellud (resumidas com palavras próprias em `games/harmonies/ajuda.ts`). 1 a 4 jogadores, terreno A ou B, solo incluído.

## O que é nosso, não o oficial
- As 32 cartas de animal (fauna do Brasil, desenhos de habitat e pontos).
- Os 10 espíritos (folclore brasileiro, padrões e pontuação); opção de sala, desligada por padrão.
- Toda a arte (`assets/harmonies/`, gerada no Codex).

## Escolhas de implementação
- "Desfazer" vale só para as ações do turno atual, antes de encerrar.
- Solo: sem a escala de sóis do manual; mostra só a pontuação.

## Falta
- Teste de partida (`games/harmonies/partida.test.ts`) e teste em navegador.
- Equilíbrio dos pontos das cartas, a ajustar jogando.
- Animação própria das peças.
