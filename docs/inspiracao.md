# Inspiração: a experiência em volta da partida

Pesquisa de 24/12/2026. Ideias com palavras próprias; nada de texto ou arte copiados.

**Marcas de confiança** (na coluna "Vem de"):
- **[F]** página aberta e conferida. **[T]** só o trecho devolvido pela busca (não abri a página). **[G]** conhecimento geral, sem fonte.

**Já existe no site (não repetir):** reações com balão no assento, chat e voz, "Reconectando", Continuar partida, pausa de sala, copiar/compartilhar link, favoritos e filtro por nº de jogadores, grupo com líder e "Continuar em grupo", sons, "Como jogar".

**Esforço:** P = até 1 dia; M = alguns dias; G = semana ou mais (estimativa minha). **Impacto:** alto, médio, baixo (juízo meu).
**Servidor:** *não* = só front; *já existe* = usa chat, estado ou rota que já temos; *novo* = precisa de rota ou tabela.

## Ideias, ordenadas por impacto dividido por esforço

| # | Ideia | Vem de | Problema da turma | Como ficaria aqui | Imp. / Esf. | Servidor |
|---|---|---|---|---|---|---|
| 1 | Aviso de "sua vez" | BGA suavizou o som de vez [F](https://en.boardgamearena.com/news?id=399) e sinaliza a vez na aba [T](https://fr.boardgamearena.com/bug?id=182878) | Ninguém percebe que é a vez, ainda mais em outra aba; pelo que achei no código, só o Coup toca som de vez | Um único ponto (`games/chat.tsx`, que envolve os 27): título da aba e favicon mudam, som curto, vibração no Android. Sem elemento novo na tela | alto / P | não |
| 2 | Revanche em um toque | Colonist mantém as opções na revanche [T](https://colonist.featureupvote.com/suggestions/150519/bot-freezes-in-earth-and-uk-after-rematch-fixed) | Fora de grupo, o fim só leva ao lobby e exige link novo | "Jogar de novo" num bloco de fim, no fluxo abaixo da mesa; `playAgain` [F](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/api/Lobby.md) devolve a sala nova com as mesmas opções; os outros recebem o convite | alto / P | já existe |
| 3 | Grupo mostra só o que cabe | [G] comum em party games | No grupo aparecem os 27 jogos como botões e o erro só vem depois de escolher | Primeiro os jogos que aceitam N pessoas, com capa; o resto recolhido em "não cabem" | alto / P | não |
| 4 | Levantar antes de jogar | Cartas de Balatro sobem ao selecionar [F](https://blakecrosley.com/guides/design/balatro) (análise de terceiro) | Em Copas e Sueca um toque já joga a carta: erro fácil no celular | 1º toque levanta (`selecionada` já existe em `Carta`), 2º confirma; desligável em preferências. Conferir os outros jogos de baralho | alto / P | não |
| 5 | Espera dentro da mesa | Jackbox junta todos por código na tela [F](https://www.jackboxgames.com/how-to-play) | Quem entra cai na mesa sem saber quem falta | Faixa no fluxo, acima da mesa: "Faltam 2 para completar" + copiar link; some quando lota, com um som a cada chegada | alto / P | já existe |
| 6 | Sorteio "escolhe pra gente" | [G] roleta de party games | Turma indecisa | Botão dentro do cartão de escolha: sorteia entre os que cabem (favoritos pesam mais), com giro curto; o líder confirma ou sorteia de novo | médio / P | não |
| 7 | Tela não apaga na partida | Screen Wake Lock [F](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API) | Celular bloqueia enquanto se espera os outros | Pedir o bloqueio ao entrar na mesa e de novo ao voltar à aba (ele se solta quando a aba some; pode ser negado por economia de bateria) | médio / P | não |
| 8 | Cutucar quem está demorando | [G] cutucão de apps de mensagem | "Anda logo" passa despercebido por quem está em outra aba | A reação "Anda logo!" passa a tocar som, vibrar e marcar o título só no aparelho de quem tem a vez; no máximo 1 a cada 20 s | médio / P | já existe |
| 9 | Quem caiu aparece no assento | [G]; o boardgame.io informa conexão por jogador | Não se sabe se a pessoa pensa ou caiu | Assento esmaecido com "desconectado" dentro do próprio cartão do assento, sem selo flutuante | médio / P | já existe |
| 10 | Frases por jogo e silenciar | Truco Brasil tem frases prontas [T](https://apps.apple.com/app/id1123052458); Hearthstone deixa silenciar [F](https://hearthstone.wiki.gg/wiki/emote) | Mesmas reações em todos os jogos; algumas cansam | No truco: "Ladrão!", "Cai dentro!"; no menu de reações, um item "silenciar" (salvo no aparelho) | médio / P | já existe |
| 11 | Mais peso nas cartas | Balatro: inclinação, elevação e sombra [F](https://blakecrosley.com/guides/design/balatro) | Cartas parecem imagens paradas | Em `Carta.tsx`: afunda no toque, inclina no mouse, pousa com leve quique; respeitar "reduzir movimento" | médio / P | não |
| 12 | Regras na primeira vez | BGA tem tutorial na página do jogo [T](https://boardgamearena.com/tutorial?game=kado) | Novato começa sem ler e trava a mesa | Na primeira partida de cada jogo, o "Como jogar" existente abre sozinho uma vez | médio / P | não |
| 13 | Placar da noite | [G] comum em party games | Cada partida some; falta rivalidade | Cartão na sala do grupo (seção própria): vitórias de cada um desde que o grupo abriu, com coroa no líder da noite | alto / M | novo |
| 14 | Votação do próximo jogo | [G] | Líder decide sozinho ou a discussão não acaba | Cada um marca até 3 jogos na sala do grupo; o líder vê a contagem; empate vai para o sorteio (#6) | médio / M | novo |
| 15 | "O que posso fazer agora" | BGA aplica as regras e guia a jogada [G] | Jogo novo trava quem não conhece | Linha no status do topo ("Compre ou descarte") e jogadas válidas destacadas; jogo a jogo, começando pelos mais jogados | alto / M | não |
| 16 | Contagem de pontos no fim | Balatro soma em etapas com som [F](https://blakecrosley.com/guides/design/balatro) | Buraco, Cacheta e outros despejam o placar de uma vez | Linhas entram uma a uma, total sobe contando, vencedor por último; toque pula | médio / M | não |
| 17 | Assistir quando a sala lota | Jackbox tem plateia [T](https://www.jackboxgames.com/the-jackbox-audience-kit-twitch-extension-is-now-available/) | Quem chega tarde só vê "Sala lotada" | "Assistir" entra sem assento. Antes, revisar o filtro de informação oculta de cada jogo para não vazar mãos | médio / M | já existe |
| 18 | Retomar em outro aparelho | [G] contas em jogos online | Acabou a bateria e o assento ficou preso no celular | Quem está logado vê "voltar ao meu lugar" na sala e recebe a credencial do próprio assento | médio / M | novo |
| 19 | Melhores momentos | Gartic Phone revê os álbuns no fim [T](https://medium.com/gartic/the-ultimate-gartic-phone-guide-all-modes-explained-805404f94948) | A graça da jogada se perde | No bloco de fim, 3 destaques tirados do registro (blefe pego, maior canastra), passando um a um | médio / G | não, se o registro da mesa bastar |
| 20 | Notificação com o site fechado | Web push no iOS só para app na tela inicial [T](https://webkit.org/?p=13878) | Quem saiu do navegador não volta | Manifesto, service worker e "avise-me" ativado por toque. Pouco ganho em partida ao vivo | baixo / G | novo |

## Limites técnicos que mudam o desenho
- **Vibração** não funciona no Safari do iPhone [T](https://w3c.github.io/vibration/reports/implementation.html) e exige que a pessoa já tenha tocado na página [T](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate). No iPhone, contar com som e título.
- **Som** criado antes de um toque começa suspenso no Chrome; é preciso retomar num clique [T](https://developer.chrome.com/blog/web-audio-autoplay). Entrar na mesa já dá o toque; recarregar a página, não.
- **Aba escondida** tem temporizadores reduzidos (1 por segundo, até 1 por minuto em certos casos) [F](https://developer.chrome.com/blog/timer-throttling-in-chrome-88). Então mudar o título quando o estado chega, sem piscar por temporizador.
- **Revanche** só vale enquanto a sala antiga existe (30 min parada). Vínculo do assento com a conta precisa ser refeito na sala nova [G, pela leitura do código]. Não testei `playAgain` neste servidor.

## Pesquisado sem confirmação
- Codenames online: a FAQ deu 404; nada sobre sala ou revanche foi confirmado.
- Marvel Snap, Among Us, PlayingCards.io (só a mão privada e o código de sala [F](https://playingcards.io/docs/overview), que já cobrimos), Tabletopia, Tabletop Simulator e apps de buraco: nada específico que virasse ideia própria.
- Voto para expulsar no skribbl.io [T](https://www.crazygames.com/game/skribblio): deixei de fora, a turma é de amigos.

## As 8 melhores (nesta ordem)
1. **Aviso de "sua vez"** (#1): um ponto no código, vale para os 27 jogos.
2. **Revanche em um toque** (#2): o motor já oferece a rota.
3. **Grupo mostra só o que cabe** (#3).
4. **Levantar antes de jogar** (#4): evita a jogada errada no celular.
5. **Espera dentro da mesa** (#5).
6. **Sorteio do jogo** (#6).
7. **Tela não apaga** (#7).
8. **Cutucar quem demora** (#8), junto com o #1.

Depois dessas, o maior salto é o **placar da noite** (#13), que já pede trabalho no servidor.
