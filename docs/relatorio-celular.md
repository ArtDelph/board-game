# Celular: revisão na tela (26/12/2026, madrugada)

Conferido no Chrome sem janela, com toque simulado e servidor em memória, a 375x812 e 360x640: início, ficha do jogo, entrar na conta, grupo, sala lotada e uma cena inicial e uma no meio de cada jogo que existia à meia-noite. A 812x375: uma cena da maioria dos jogos. Não foi testado em aparelho de verdade.

## Corrigido
- Coup: adversários empilhados numa coluna só, por cima das ações e do histórico. Agora três por linha.
- Saboteur, Unstable e Unstable oficial: a faixa de adversários encolhia e o centro passava por cima. O ajuste anterior (`min-height:max-content`) não resolvia; agora as linhas da mesa usam `max-content`.
- Mochilão: até 4 viajantes numa linha, 5 ou 6 em três colunas; patrimônio inteiro à vista. A página abriu no topo com 4 e com 6 jogadores. Deitado, o tabuleiro cabe inteiro à esquerda.
- Detetive: 4 ou 5 adversários numa linha só; nomes do palpite não quebram mais no meio da palavra.
- Impostor: na votação, a dica de cada um aparece dentro do botão de voto.
- Imobiliária: as miniaturas aparecem a 375 px, era só demora para carregar. Deitado, "3 lugares" não é mais cortado.
- Deitado: Unstable, Unstable oficial e Exploding Kittens sem o vão entre o status e os adversários; Monumentos com vizinhos em faixa.
- Caça ao Unicórnio: rótulos "Câmara" e "Em jogo" não se encostam.
- Início: a página andava para o lado por causa da fileira de tipos.
- Grupo: "Entrar na voz" cobria o link e os membros; a página agora rola entre os botões fixos.
- "Como jogar" abria no fim do texto; abre no começo.
- Chat aberto não bloqueia mais o botão de voz.
- Botões fixos do canto, chat, reações, chips e lupas com pelo menos 40 px.

## Fica como está
- Menores que 40 px: casas da Imobiliária (27 a 29 px de largura em pé), do Mochilão (33 a 35 px) e do Detetive (20 px), limitadas pela largura da tela; colunas do bloco do Detetive; miniaturas do Love Letter; créditos das fotos.
- A 360x640, ainda é preciso rolar para chegar a parte dos controles: ações do Coup com 6 jogadores, dado e ações do Detetive ao andar, parte dos votos do Impostor, monte do Mau-Mau com 6.
- Unstable (os dois) só foi visto na escolha do filhote, não com estábulos cheios.

## Falta conferir
- Jogos criados nesta madrugada por outros agentes (Balaio, Diz Aí, Grampo, Passo, Quintal, Ziquizira e outros).
- Telas de fim de jogo, sala de espera com lugar vago, perfil com conta aberta.
- `src/telas.test.tsx` falha em "Como jogar" (786 testes passam): o teste espera que o texto não apareça para quem já viu as regras.

## Roteiro automático (26/12)
`node tools/celular/conferir.mjs [jogo ...]`, só quando pedido. Abre cada jogo com partida local (sem servidor nem banco), a 360x640, 375x812 e 812x375, com 4 e com o máximo de jogadores, e acusa pelo DOM: fixo que cruza fixo, ação coberta por fixo ou fora da tela, página andando para o lado. Sem prints.

Rodada completa: só as cartas em leque de Buraco, Copas e Sueca em pé (uma carta da mão sob a vizinha, esperado em leque). Nenhum outro achado, inclusive Mochilão, Detetive, Impostor e os jogos da madrugada. Exploding Kittens e Saboteur vão até 5 e 10 (máximo das opções padrão).

Não cobre: meio e fim de partida, janela de espera, botão de voz (depende do servidor), grupo, texto ou desenho coberto que não seja botão e aparelho de verdade.
