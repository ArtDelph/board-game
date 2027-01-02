# Board Game

## Economia de token
- Modelo padrao Sonnet; Opus so sob pedido ou arquitetura/revisao dificil.
- Sessao curta: /clear ao concluir e a cada ~25 turnos ou ~80k tokens; tarefa longa -> resumo/handoff em chat novo.
- Read sempre com offset/limit (<=150 linhas); nunca ler PDF/imagem inteiro; usar Grep/Glob.

Site privado de jogos de tabuleiro online (Coup com extras/variantes, Xadrez, Dama, Dixit, Skull, Saboteur, Unstable Unicorns (+ solo) e Exploding Kittens, Ito, 6 nimmt! (2-10, docs/nimmt.md), Love Letter Premium (2-8, docs/loveletter.md), Vitrine e Vira-Vira (2-5, docs/vitrine-viravira.md), Imobiliária Brasil (2-6, docs/imobiliaria.md), Olimpíada Maluca (2-6, corrida com poderes, duas caixas, docs/olimpiada.md tem supostos), Monumentos (2-7, cartas passadas em três eras, jogo próprio, docs/monumentos.md), Mochilão (2-6, compra e aluguel com lugares do Brasil, docs/mochilao.md), Detetive (3-6, docs/detetive.md) e os de festa Impostor (3-12), Stop (2-10), Elo (4-12, palavras em equipe) e Rabisco (3-12, desenhar e adivinhar) (docs/<id>.md, base comum em `games/festa.ts` + `src/games/festa/`) e The Resistance (5-10, opções Avalon e Trama, docs/resistance.md) prontos; regras das extras em docs/expansoes-coup.md). React+Vite+TS, boardgame.io (servidor Koa), motion. Plano em PLANO.md.
- Jogos de 26/12 (nomes e arte próprios, em `games/<id>`, telas e testes): dizai, balaio, quatro, duvido, quintal, ultima, grampo, quemsera, tierup (docs/tierup.md), namedida (Na Medida, comparar tamanhos; equipe ou duelo), pavio (dicionário só no servidor), fileira, passo, cruzamento, ziquizira, meio, ladrilheiro, novecaudas, duelo (docs/duelo.md), dracula (docs/dracula.md), jaipur (docs/jaipur.md), azulduelo (Azul Duelo, 2, docs/azulduelo.md), flip7 (3-12, docs/flip7.md), skyteam (cooperativo 2, docs/skyteam.md tem itens a conferir), harmonies (1-4, cartas e arte próprias, docs/harmonies.md), letreiro (2-4, palavras cruzadas próprio, docs/letreiro.md), wildventure (2, docs/wildventure.md). Fila de ideias: docs/proximos-jogos.md e docs/melhorias.md. Jogos de 31/12: root, flamecraftduals, flamecraft, bombbusters, bang, catan, wingspan (docs/<id>.md; depois: masmorra = 5-Minute Dungeon, 2-5, cooperativo em tempo real, docs/masmorra.md; resumo e pendências em docs/resumo-orquestracao.md).
- Comandos: `npm run dev` (front), `npm run server` (porta 8000), `npm test` (vitest), `npm run build`. `npm run verificar` roda só os testes de regras e barra o deploy do servidor (Render); a Vercel só faz o build. **Após mudar código, rodar sempre `npm test` (todos, inclusive tela e estresse) aqui, sem precisar de pedido.**
- Estrutura: `games/<jogo>/` (regras, meta, content, themes), `src/` (Lobby, Sala, `games/coup/` UI), `assets/coup/` (arte), `docs/` (manuais, dúvidas). Front usa `games/metas.ts` (leve; jogo carrega sob demanda em `src/games/clientes.ts`); início em `src/inicio/`; avisos/espera/revanche em `src/games/mesa.tsx`; cartas em `src/games/baralho/Mesa.tsx`.
- Design: estilo papelaria (creme #f7f0df, azul #1b2250, vermelho #d8432a, ouro #f2b632; Fraunces + DM Sans). Fonte: `src/home.css`; mesa em `src/games/coup/coup.css`.
- Sala por link: `?game=&match=&tema=` (tema funbox|classico). `&tv=1` = modo festa (`src/Tv.tsx`): TV sem assento, QR até lotar, depois a mesa como espectadora (Board novo tem de esconder segredos de `playerID` null). Sala ainda vazia: `?grupo=ID&tv=1` (TV fora do grupo; 1º a escanear é líder e escolhe o jogo). TV é Chrome 78: sem `clamp/min/max` (fallback `@supports not` no fim de `src/index.css`).
- Jogo novo: seguir a skill `novo-jogo` (`.claude/skills/novo-jogo/SKILL.md`).
- Deploy: push na `main` publica sozinho (Vercel + Render, repo `ArtDelph/board-game`); ver README.
- Salas: ociosas apagadas em 30 min; Pausar sala guarda até 3 h. Servidor no Render (`/health`), dados no Supabase.
- Baralho francês (arte `assets/baralho/`, LGPL; componente `src/games/baralho/Carta.tsx`): Truco, Buraco, Sueca, Cacheta, Pôquer, Copas, Mau-Mau, Blackjack, Escopa (2 ou 4 jogadores), Fodinha, Pife, Truco Mineiro prontos (regras em docs/<jogo>.md; opções de sala em `OPC_BARALHO` no Lobby). Testes de partida em `games/<jogo>/partida.test.ts` (apoio `games/_teste/`); regras em aberto em docs/relatorio-2026-12-24.md.
- Personalização: `src/prefs.ts` (favoritos, cor, noturno, pano, verso); cor nos assentos via `data-assento` (jogo novo precisa marcar); ranking/fotos em `server/social.ts`, conquistas em `server/conquistas.ts`; perfil em `src/perfil/`; online e chat entre amigos em `server/chat.ts` + `src/presenca.ts` (tabela: `server/migracao-chat.sql`).
- Modo livre (sandbox, `games/livre`) pronto, sem teste em navegador. Próximo: jogo novo. Dúvidas de Coup conferidas (docs/duvidas.md); Coup tem opção `setup2p`.
- Unstable oficial (`games/unstable-oficial`, dúvidas em docs/duvidas.md): sala com `edicao` (2ª padrão | 1ª; variantes de texto da 2ª via `ed2`/`~2`, 1ª = texto antigo) e pacotes base, dragons, adventures, legends, xmas, rainbow, apocalypse, chaos, control prontos (Ultimate = `ultimate`). Faltam chaos-control, nsfw (padrão ligado) e extras; Trapped Chest fora. Textos das cartas traduzidos p/ PT em `catalogo/pt.json` (chave = texto em inglês; mostrado na ampliação/bloco; nomes e JPGs ficam em inglês). Quantidades = inventário oficial 2ª ed. Reiniciar `npm run server` antes de jogar.

## Regras de economia (obrigatórias)
- **Nome de jogo: sempre usar o nome original** (ex.: "Azul Duelo"), mesmo com arte própria.
- Respostas curtas. Sem resumo do que acabou de ser feito além de 1-2 linhas.
- Modelo padrão Sonnet; Opus só para arquitetura/revisão difícil (agente `arquiteto`) ou pedido explícito.
- Grep/Glob e leitura por trecho; `Read` sempre com `offset`/`limit` (<=150 linhas); nunca abrir arquivo grande inteiro, PDF/imagem inteiro nem node_modules/dist.
- Sem screenshot, dev server ou testes sem pedido. Build/lint 1x no fim, só se mudou código.
- Delegar por custo: busca -> `buscador` (haiku); código -> `implementador` (sonnet); arquitetura/revisão difícil -> `arquiteto` (opus). Só usar agente se o trabalho for grande; tarefa pequena faz direto.
- Sessão curta: `/clear` ao concluir (lembrar o usuário: "use /clear antes da próxima") e no meio se passar de ~25 turnos ou ~80k tokens; tarefa longa -> resumir em arquivo/chat novo (skill `handoff`).
- Não habilitar MCP/skills sem uso; conferir com `/context` e `/mcp`; carregar skill só quando a tarefa pedir.
- **UI: nunca sobrepor itens.** Todo elemento novo (botão, barra, câmera, chat, aviso) precisa ter espaço próprio; conferir por código (posições fixed/absolute, z-index) que não cobre outro. Vale para qualquer tela e tamanho.
- Manter este arquivo < 40 linhas; atualizar quando stack/comandos mudarem.
- Agentes animacao/arte/frontend: modelo opus. Se a cota do Claude acabar, rodar via Antigravity: `agy --model <opus 5.6> -p "<tarefa>"` (manual, sem troca automática).

## Base de layout de mesa (modelo: Coup, `src/games/coup/Board.tsx` + `coup.css`)
- Para todo jogo novo: topo (status centralizado, sem sobrepor botões fixos do canto) > área (adversários em fileira no topo, centro/pilhas logo abaixo, nunca posição absoluta por %) > eu embaixo > base (histórico + ações) + Chat/Voz fixos nos cantos.
- Zoom por `--z` via media queries (altura/largura); itens de centro usam o mesmo cartão (papel, borda azul, sombra).
- Ações: botão com ícone + descrição ao passar o mouse/tocar; opções de sala validadas no Lobby e no `setup`.
- **"Como jogar" de todo jogo no estilo do Coup** (`src/ComoJogar.tsx`, texto em `games/ajuda.ts`): objetivo > cartões visuais de resumo (turno + peças/cartas, imagem em `assets/<jogo>/resumo-*.jpg` ou SVG) > demo animada (como `PromosAnimados`/`SkullAnimado`) > passos numerados curtos > dicas > "Entendi". Modal creme/azul, largura 720 se tiver imagens. Jogo novo ou existente sem isso fica pendente.
- Efeitos (`useFx`) só leem o log/estado; nunca mudam regras.
