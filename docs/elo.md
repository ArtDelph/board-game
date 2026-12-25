# Elo (`games/elo`)

4 a 12 jogadores em duas equipes. Mecânica de dica única para várias palavras; nome, tema (Sol, Lua e Eclipse), grade de 24 cartas, palavras e arte são próprios.

- Opção: `segundos` por vez (0 = sem limite, padrão 120). Acabou o tempo, a vez passa.
- 8 Sol (começa), 7 Lua, 8 neutras, 1 Eclipse. Palpites: número da dica + 1.
- Dica: uma palavra só; não pode conter (nem estar contida em) palavra fechada da mesa.
- Para abrir, a pessoa precisa antes apontar a carta (dois toques).
- As cores são sorteadas em `comecar`, porque o estado inicial vai inteiro para o navegador.
- Tempo: cada etapa tem `fim` (hora do servidor); qualquer navegador chama `tempo` e o servidor confere. Apoio em `games/festa.ts` e `src/games/festa/`.
