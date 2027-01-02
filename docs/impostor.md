# Impostor (`games/impostor`)

3 a 12 jogadores. Regra tradicional de festa; textos e palavras da casa (`games/palavras.ts`).

- Modos (`modo`): `dica` (o impostor sabe que é ele e vê a categoria) e `palavra` (recebe a outra palavra de um par de `pares.ts`; ninguém sabe quem é, nem ele, até ser acusado ou sair o resultado).
- Modo `pergunta` (`perguntas.ts`): todos respondem ao mesmo tempo (60 s); o impostor recebe a outra pergunta do par. Depois aparecem respostas e a pergunta da mesa, com debate e voto (150 s). Sem chute.
- Modo `desenho` (inspirado em *Drawing Impostor*, 29/12/2026): todos desenham ao mesmo tempo (90 s, ou até todos marcarem Pronto) com a folha do Rabisco; o impostor recebe as 2 primeiras letras (1 se a palavra tiver até 3) e vê os desenhos dos outros ao vivo (pedido do usuário); voto nos desenhos (150 s) e chute como nos outros modos. Tema `todos` usa lista própria, mais variada (`games/impostor/desenhos.ts`).
- Modo `extremo` (01/01/2027, criado a pedido): o desenho com cena sorteada (`QUEM` + `FAZ` em `desenhos.ts`); o impostor recebe uma metade; no chute basta a última palavra da metade escondida. Ignora o tema.
- Modo `traco` (01/01/2027, criado a pedido): folha única, um traço por vez (30 s, `voltas` por pessoa), cor por assento (10º em diante mais grosso); impostor só vê a categoria; timeout passa a vez.
- Tema (`assunto`, `temas.ts`): `todos` (padrão), geral, video games, filmes, séries, desenhos, música, futebol, internet. Vale para os modos com palavra (menos o extremo).
- Opções: `rodadas` (1–20), `voltas` de dicas (1–3), `impostores` (1–3, limitado a menos da metade da mesa).
- Tempos: dica 45 s, voto 60 s, chute 40 s, resultado 30 s. Sem dica a tempo, a vez passa em branco.
- O servidor aceita dica com a palavra secreta: recusar avisaria o impostor. A tela só avisa quem sabe a palavra.
- O chute aceita uma letra errada.
- Tempo: cada etapa tem `fim` (hora do servidor); qualquer navegador chama `tempo` e o servidor confere. Apoio em `games/festa.ts` e `src/games/festa/`.
