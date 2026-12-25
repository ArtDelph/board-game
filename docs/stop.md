# Stop (`games/stop`)

2 a 10 jogadores. Brincadeira tradicional (Adedonha).

- Opções: `categorias` (2 a 12 temas marcados ou criados na ficha, em `src/inicio/TemasStop.tsx`; lista em `games/stop/categorias.ts`; os criados ficam no aparelho), `rodadas` (1–15), `segundos` (30–300).
- Ficam fora as letras H, K, Q, U, W, X, Y e Z.
- STOP! exige tudo preenchido com a letra certa; os outros têm 5 s.
- 15 = só você; 10 = única; 5 = repetida; 0 = vazia, letra errada ou recusada por mais da metade dos outros.
- Conferência: 30 s por categoria, ou até todos marcarem "Conferi".
- Tempo: cada etapa tem `fim` (hora do servidor); qualquer navegador chama `tempo` e o servidor confere. Apoio em `games/festa.ts` e `src/games/festa/`.
