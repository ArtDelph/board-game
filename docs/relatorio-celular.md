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

## Jogos novos: meio e fim de partida (01/01/2027)

Root, Flamecraft Duals, Flamecraft, Bomb Busters, Bang!, Catan, Wingspan, Bang! The Duel, 5-Minute Dungeon, 6 nimmt!, Azul Duelo, e também Duelo e Monumentos. A 360x640, 375x812 e 812x375, em Chrome sem janela, sem prints e sem aparelho de verdade.

Como: os robôs dos testes geram um estado de meio e um de fim de partida (e um de "fora da vez", quando existe), que o `conferir.mjs` carrega no mestre local. A 360x640 e 812x375 ele toca pelo DOM nas explicações de cartas e nos botões da mesa.

```
SAIDA=<pasta> npx vitest run -c tools/celular/estados.config.ts <arquivo>   # ver estados.setup.ts
ESTADOS=<pasta> node tools/celular/conferir.mjs <jogo ...>                   # pode rodar em paralelo
```

### Corrigido
- Flamecraft Duals: cada carta da mesa ganhava a altura da área toda (612px a 360x640) e vazava por cima das ações.
- Monumentos a 360 e 375px: as etapas do monumento caíam numa coluna de 28px e vazavam (regressão da carta clicável).
- Flamecraft, "Como jogar": o dragão do resumo invadia os cartões vizinhos.
- Bang!: histórico saía do cartão deitado; cartão de fim de jogo entrava sob o aviso de revanche.
- Wingspan: a tabela do placar final saía da mesa para o lado (agora rola dentro do próprio espaço).
- Cripta: no fim, o aviso de revanche cobria as cartas da mão.
- Duelo: a janela das Descobertas ficava dentro de um `<p>` (HTML inválido, erro no console).

### Cartas clicáveis e listas
- Toques nos três tamanhos: nenhuma explicação mudou a partida e as janelas couberam na tela.
- Duelo: nenhuma carta virada abriu janela ao toque. O nome dela não chega ao navegador (filtro do servidor, coberto por teste).
- "Todas as cartas e o que fazem" aberta, com os grupos, nos 30 jogos que têm lista (`AJUDA=1`).
- Unstable Solo, Cripta, Quintal e Quitutes (mesas alteradas pela mesma mudança) também conferidos; Unstable Solo só no início da partida.

### Fica como está (jogam com um toque: decidir se querem confirmação)
- 6 nimmt!, Cripta, 5-Minute Dungeon (tempo real), Unstable Solo (virar carta) e Wingspan (carta que responde a uma pergunta).
- Botões de ação explícitos: Encerrar turno/vez, Pegar ficha, Habilidade, escolha de maravilha no Duelo, Tentar de novo.

### Não coberto
- "Fora da vez" onde o robô não gerou esse estado (Root, Bang!, Bang! The Duel, Catan, Wingspan, 6 nimmt!, Dungeon).
- 5-Minute Dungeon: o "fim" é o do primeiro chefe. Opções e expansões: só o padrão.
- Os toques são uma amostra (até 40 explicações e 10 botões por tela), não todas as jogadas.
- Texto ou desenho sobreposto que não é botão só é pego em parte (quando vaza da própria caixa).
- Aparelho de verdade.
