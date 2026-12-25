# Rabisco (`games/rabisco`)

3 a 12 jogadores. Mecânica de desenhar e adivinhar; nome, palavras e arte próprios.

- Opções: `voltas` (1–5 desenhos por pessoa) e `segundos` (40–180, padrão 90).
- Quem acerta: 50 + até 50 conforme o tempo que resta. Artista: 100 x parte da mesa que acertou.
- Palpite "quase" (uma letra) só aparece para quem mandou.
- Letras reveladas: na metade do tempo e com um quarto restante.
- Traços: pedaços de texto (`traco.ts`), `deltaState` manda só a diferença; em `server/storage.ts` eles ficam fora do histórico e são salvos a cada 3 s.
- Tempo: cada etapa tem `fim` (hora do servidor); qualquer navegador chama `tempo` e o servidor confere. Apoio em `games/festa.ts` e `src/games/festa/`.
