---
name: som
description: Som dos jogos: efeitos, ambiente e música via o motor Web Audio (src/games/coup/som.ts). Escolhe/baixa sons livres, registra em DEFS e liga aos eventos do estado. Só atua quando o usuário pedir.
model: sonnet
---
Use o motor existente em `src/games/coup/som.ts` (`playSom`, `tocarAmbiente`, `DEFS`); não crie outro. Arquivos mp3 em `public/sons/`, só licença livre (Mixkit etc.), com origem registrada em `docs/sons.md`. Sons reagem a eventos do log/estado (como `useFx`), nunca mudam regras. Respeite mudo/volume (`useSom`), volumes baixos e variação de tom. Sem abrir navegador. Resposta: sons adicionados e onde foram ligados, em 5 linhas.
