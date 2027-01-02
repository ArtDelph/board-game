# Melhorias inspiradas em outros sites

## Rodada de 02/01/2027

Só propostas. Código lido na árvore de trabalho atual (há mudanças sem commit); nada foi executado.

**Marcas das fontes:** [lida] página aberta; [busca] só o resumo do resultado de busca; [dedução] conclusão minha, do código ou da fonte.

**Itens de `melhorias.md`:** `passagem-noite-2026-12-26.md` (linha 60) registra 1-18 e 20 como feitos e o 19 como dependente do dono. Vi sinais no código de 1-5, 7, 8, 10-15 e 17; 6, 9, 16, 18 e 20 não conferi a fundo. Nada abaixo repete esses itens.

Ordem: valor dividido por esforço.

**Feitos em 02/01:** itens 2, 3 e 4 (`server/cadeira.ts`, `src/CadeiraCaida.tsx`, `src/Sala.tsx`). O texto abaixo descreve como era antes.

| # | Proposta | Esforço |
|---|---|---|
| 1 | Desfazer não pode servir para espiar | P |
| 2 | "Assistir" quando a sala está lotada | P |
| 3 | Conta recupera a cadeira em outro aparelho | M |
| 4 | Passar a cadeira de quem caiu | M |
| 5 | "Ver última vaza" nos jogos de vaza | P |
| 6 | Símbolos além da cor (só se alguém precisar) | M |

### 1. Desfazer não pode servir para espiar (P)
- **Problema [dedução do código]:** o botão aparece em toda sala (`src/Sala.tsx`) e não pede o aval de ninguém; só sai um aviso no chat depois. `desfazer` em `server/storage.ts` recusa apenas fim de jogo, relógio correndo e jogos com `reguas` (além da mordaça do Bang!). Na Cacheta (`games/cacheta/game.ts`), `comprarMonte` não passa a vez: dá para comprar, ver a carta, desfazer e pegar o descarte. O mesmo vale para outras jogadas que revelam algo e mantêm a vez.
- **Quem faz:** no Lichess, voltar a jogada depende de o adversário aceitar ([fórum](https://lichess.org/forum/general-chess-discussion/how-to-request-move-take-back), [busca]); no OkBridge, os outros precisam conceder ([ajuda](https://www.okbridge.com/webhelp/GamePlay/Undo_a_card_played.htm), [busca]).
- **Alcance [código]:** o desfazer é uma rota própria (`server/desfazer.ts` + `server/storage.ts`) e não consulta o `disableUndo: true` que muitos jogos declaram. Ou seja, o problema vale também para eles.
- **Aviso de recusa [código]:** a rota responde 200 com `{ erro }` e `src/Sala.tsx` só olha `r.ok`, então a recusa não aparece para quem clicou.
- **Fazer:** recusar quando a jogada comprou, sorteou ou revelou carta (ou pedir o aceite de outro jogador), decidir se `disableUndo` deve bloquear a rota e mostrar o motivo da recusa. Já há precedente: a recusa do Fio a Fio.
- **Arquivos:** `server/storage.ts`, `server/desfazer.ts`, `src/Sala.tsx`.
- **Nota:** `docs/flamecraftduals.md` (linha 59) registra que quem desfaz já viu o que saiu. Confirmar com o dono se é aceito de propósito nos outros jogos.

### 2. "Assistir" quando a sala está lotada (P)
- **Problema [código]:** quem abre o link de uma sala cheia lê "Sala lotada. Peça um novo link" (`src/Sala.tsx`). Assistir já funciona, mas só pelo botão "Usar como TV", que não sugere isso.
- **Quem faz:** o Board Game Arena mostra um botão de assistir em partida iniciada, sem as mãos de ninguém ([fórum](https://forum.boardgamearena.com/viewtopic.php?p=78225), [busca]).
- **Fazer:** com a sala cheia, botão principal "Assistir". Conferir no celular a tela de TV, feita para telas grandes [dedução].
- **Arquivos:** `src/Sala.tsx`, talvez `src/Tv.tsx`.

### 3. Conta recupera a cadeira em outro aparelho (M)
- **Problema [código]:** a credencial fica só no `localStorage` (`src/assento.ts`). O servidor grava conta e assento (`POST /conta/assento`), mas não há rota que devolva a credencial. Quem troca de celular, abre o link no navegador de dentro do mensageiro ou limpa os dados fica de fora. Se ainda houver cadeira livre, quem está logado senta sozinho numa segunda (`src/Sala.tsx`, entrada automática) [dedução]. No grupo já existe algo parecido (`/grupo/:id/cadeira`), preso à identidade guardada no aparelho.
- **Quem faz / reclamações:** jogadores relatam perder o lugar ao fechar a página no [Board Game Arena](https://ro.boardgamearena.com/bug?id=60811) e no [Chess.com](https://www.chess.com/forum/view/help-support/return-to-game-after-accidentally-closing-browser-window) [busca]. Não achei site cuja documentação confirme a retomada por conta.
- **Fazer:** rota que, com o token da conta, devolve a credencial do assento já vinculado; `Sala` consulta antes de sentar.
- **Arquivos:** `server/historico.ts`, `src/Sala.tsx`, `src/assento.ts`.

### 4. Passar a cadeira de quem caiu (M)
- **Problema [código]:** há o selo "Caiu" (`QuemCaiu`, `src/games/mesa.tsx`), mas a partida trava. Não há `leaveMatch` no front nem substituto, e excluir alguém do grupo (`server/grupos.ts`) não libera o assento da partida.
- **Quem faz:** num site de mahjong, depois de cerca de um minuto o líder da mesa põe um robô ou espera ([ajuda](https://ilovemahj.com/kb/67000193436), [lida]). O Board Game Arena deixa pular a vez de quem estourou o tempo (anúncio de 2015, [lida](https://en.boardgamearena.com/news?id=222)). No Colonist, jogadores pedem que uma pessoa possa assumir o lugar do robô ([sugestão](https://colonist.featureupvote.com/suggestions/72749/if-a-player-leaves-allow-a-human-to-replace-their-bot-after-3-rounds), [busca]).
- **Fazer:** sem robôs. Depois de alguns minutos caído, o líder (ou todos os presentes) gera um "link desta cadeira": nova credencial, a antiga deixa de valer. Serve também ao convidado sem conta do item 3. A mão passa a quem assumir, por isso o aval.
- **Arquivos:** rota nova em `server/`, `src/games/mesa.tsx`, `src/Sala.tsx`.

### 5. "Ver última vaza" (P)
- **Problema [código]:** em Copas, Sueca e Fodinha as cartas são recolhidas (`useRecolheVaza`) e a vaza fechada só fica no estado até o vencedor jogar. Quem olhou para o lado perde a informação. Não achei botão para rever.
- **Quem faz:** o Bridge Base tem a revisão da última vaza ([ajuda](https://help.bridgebase.com/hc/en-us/articles/1500007904482-How-do-I-review-tricks-won-and-last-trick-played), [busca]); jogadores pedem o mesmo no [Board Game Arena](https://it.boardgamearena.com/bug?id=68875) [busca].
- **Fazer:** guardar a última vaza no estado e mostrar num botão com espaço próprio. Conferir se a mesa de vocês permite rever (regra da casa). Igarapé e Truco: conferir antes, não avaliei.
- **Arquivos:** `games/{copas,sueca,fodinha}/game.ts`, `src/games/baralho/Mesa.tsx` e os `Board.tsx`.

### 6. Símbolos além da cor (M)
- **Problema [dedução]:** só vi a preocupação registrada em `src/games/harmonies/Pecas.tsx` ("um símbolo por cor"). Não revisei os demais jogos.
- **Quem pede:** a fonte mostra jogadores pedindo o recurso no [Board Game Arena](https://boardgamearena.com/bug?id=19976) [busca], não um site que o ofereça.
- **Fazer:** perguntar à turma antes. Se houver alguém, revisar os jogos em que só a cor distingue peça ou jogador.
- **Arquivos:** peças e CSS em `src/games/<jogo>/`; quais jogos ainda falta levantar.

### Considerado e deixado de fora
- **Cronômetro de vez:** existe em outros sites ([World of Card Games](https://worldofcardgames.com/blog/2022/04/play-cards-with-friends-at-private), [lida]), mas entre amigos "Anda logo!" e a voz bastam [dedução].
- **Robôs para preencher lugar:** o [Trickster](https://www.trickstercards.com/help/play-practice-join) joga pelo convidado que ainda não chegou [lida]; aqui exigiria uma IA por jogo (G).
- **Confirmar jogada contra toque errado:** opção comum no xadrez ([Chess.com](https://support.chess.com/en/articles/8609803-how-do-i-turn-on-confirm-move-mobile), [busca]); o Desfazer cobre boa parte.
- **Destaque do último lance:** já há em Xadrez, Dama, Quatro em Linha e outros.

### Lacunas desta rodada
- Nada específico encontrado sobre richup.io, netgames.io, codenames.game ou Tabletopia; Jackbox, Gartic Phone e skribbl renderam pouco.
- [playingcards.io/docs](https://playingcards.io/docs) só lista tópicos; o fórum do Lichess e o artigo do Canasta Junction recusaram a leitura (403).
- Muitas fontes são relatos antigos de usuários lidos só pelo resumo de busca.
- Nenhum site foi usado de verdade, e o layout no celular não foi comparado.
- Não levantei quais jogos ficam sem histórico de ações (a busca por texto dá falsos positivos).
