# Plano — Board Game online para amigos

## Visão
Site privado: lobby, salas por link, vários jogos com regras automáticas (estilo Board Game Arena), vídeo/voz/chat, sincronização instantânea.

## Pesquisa (resumo)
- **BGA**: aplica regras sozinho (aprende-se jogando). **Tabletopia / Tabletop Simulator**: sandbox, sem regras (flexível, mas o jogador cuida de tudo). → Escolha: **regras automáticas**, com opção de "modo livre" depois.
- **boardgame.io** (MIT): motor de turnos + sync servidor + lobby; base do FreeBoardGames.org (AGPL, bom para estudar). Atenção: confirmar manutenção antes de travar a escolha.
- **Vídeo**: PeerJS só serve 1-a-1; para grupo usar SFU → **LiveKit** (open source, self-host ou cloud free).
- OpenTabletop (Vue+WebRTC) existe mas incompleto.

## Stack proposta
React + Vite + TypeScript · boardgame.io (regras + sync, Node) · SQLite · LiveKit (câmera/voz/chat) · Framer Motion · SVG para arte · deploy em VPS/Fly.io com domínio simples.

## Agentes e modelos (`.claude/agents/`)
| Agente | Modelo | Função |
|---|---|---|
| arquiteto | opus | decisões caras, revisão crítica (raro) |
| regras | opus | manual → motor de regras testável (o ponto mais crítico) |
| pesquisador | sonnet | manuais oficiais, cartas/assets originais, ideias de jogos, repos/skills |
| arte | sonnet | cartas/tabuleiros SVG; recria se não houver original |
| animacao | sonnet | cartas, peças, dados, transições |
| conectividade | sonnet | salas, sync, reconexão, chat, LiveKit |
| backend | sonnet | servidor, SQLite, convites |
| frontend | sonnet | lobby, mesa, layout de câmeras |
| implementador | sonnet | código genérico bem especificado |
| inovacao | sonnet | skins, cartas novas, DLCs/variantes, ideias de modos (Fase 5, sob demanda) |
| qa | haiku | testes do motor vs. manual |
| buscador | haiku | localizar coisas no código |

## Fluxo por jogo (barato)
1. `pesquisador`: manual + arte original → `docs/manuais/`, `assets/originais/`, `docs/fontes.md`.
2. `regras`: motor + dúvidas em `docs/duvidas.md`.
3. `qa`: testes citando o manual.
4. `arte` → `animacao` → `frontend` (mesa do jogo).
5. `/clear` entre jogos.

## Fases
0. **Esqueleto**: repo, Vite, boardgame.io, 1 jogo trivial (velha) ponta a ponta + sala por link.
1. **Conectividade**: LiveKit (câmera/voz), chat, reconexão.
2. **Jogo 1 real** (fluxo acima) e ajuste do processo.
3. **Jogos 2..N** em série.
4. **Polimento**: animações, som, modo livre (sandbox), histórico de partidas.

## Status dos jogos
- Coup, Xadrez, Dama: prontos. Coup tem extras opcionais (promos Bufão/Burocrata/Burguês/Benfeitor, Inquisidor, Reforma, Inquisição, Desordem Ineficaz) com explicação animada: ver `docs/expansoes-coup.md`. Opção de sala `setup2p` (setup oficial de 2 jogadores: 3 conjuntos de 5, etapa `escolhaInicial`). Inquisidor x Taxar com vários alegantes: vale quem tem menos moedas, empate o Duque escolhe (`escolherAlegante`). Dúvidas de Coup conferidas em `docs/duvidas.md`; transcrição da Reforma/Inquisição em `docs/manuais/coup.md`. Publicado: front na Vercel (board-game-amigos), servidor no Render.
- **Dixit** (3–6, ideal 4–5): pronto. Motor `games/dixit/game.ts` (fases pista→escolher→votar→resultado, 36 cartas em `assets/dixit/`, 6 na mão, fim após cada um narrar 2×, informação oculta via `playerView`), testes em `dixit.test.ts` (12), mesa `src/games/dixit/` com animações (motion). Manual em `docs/manuais/dixit.md`. Dúvidas em `docs/duvidas.md`. Som: feito (reusa `coup/som.ts`).
- **Ito** (2–10, ideal 3–6): pronto. Motor `games/ito/game.ts` (fases tema→ordem→revelar→fim, todos jogam ao mesmo tempo via `ActivePlayers.ALL`, números ocultos por `playerView`), 100 temas em português em `games/ito/temas.ts` (20 áreas × 5, do PDF), modo desafiador (cada vitória soma uma carta) e Modo Extremo (todos com 2 cartas: dono e dica ocultos na linha). Mesa `src/games/ito/`, arte original (verso/zero) em `assets/ito/`, regras em `docs/ito.md`.
- **Exploding Kittens** (2–10): pronto. Motor `games/exploding-kittens/` com 11 baralhos (Original, NSFW, Cat Burglar, Party Pack, Recipes, Good vs Evil, Zombie, 2-Player + expansões Imploding/Streaking/Barking), arte do explodi.ng (ícones ~91px), função das cartas em PT-BR, mesa, animação (`useEkFx`) e som. Regras e limites conferidos nos PDFs oficiais; só vale o que tem fonte (Zombie 4–5; expansões combinadas ≤5, Imploding sozinho 6). Fontes em `docs/manuais/exploding-kittens*.md`.
- **Vitrine** e **Vira-Vira** (2–5): prontos, sem teste em navegador. Motores `games/vitrine/`, `games/viravira/`, mesas em `src/games/`, visual comum `src/games/duasfaces/`; notas e pontos a conferir em `docs/vitrine-viravira.md`.
- "Como jogar" com cartões e demo animada em todos os jogos (Xadrez, Dama, Exploding Kittens e Unstable em `src/ExplicaClassicos.tsx`).
- Publicação: repositório `ArtDelph/board-game`, auto-deploy Vercel + Render (ver README).
- Fase 1 (LiveKit/voz, chat, reconexão) e histórico de partidas (`server/historico.ts`): já implementados. Conectividade: `/health`, aviso 'Acordando o servidor', reconexão e retry de sala. Salas ociosas são apagadas em 30 min; botão Pausar sala guarda até 3 h (`/partida/:id/pausa`). Modo livre (sandbox, `games/livre` + `src/games/livre/`): v1 pronta, sem teste em navegador (mesa com peças arrastáveis, baralho francês, mão privada, dados, fichas, pontos). Falta: jogo novo (definir qual).

## Em aberto (preciso de você)
- Quais jogos primeiro? (define o pesquisador)
- Hospedagem: PC seu/VPS/cloud?
- Skills/plugins de terceiros: só instalar após fixar a stack e revisar o código deles (risco de segurança; custo de tokens).

## Requisitos fixos (decididos)
- **Jogadores por jogo**: cada jogo declara `minPlayers`/`maxPlayers` (e recomendado) em `games/<jogo>/meta.ts`. O lobby só deixa iniciar dentro do intervalo, e o motor de regras rejeita fora dele. Coup: 2–6 (ideal 3–6).
- **Arquitetura pronta para skins/DLC (implementar só depois, Fase 5)**: arte e dados de cartas ficam separados da lógica. Cada jogo tem `content/` (definição de cartas/personagens por id) e `themes/` (arte + nomes). O motor referencia cartas só por id. Assim, skins, cartas novas e expansões entram como pacotes sem mexer nas regras.

## Fase 5 (futuro, NÃO agora)
Skins e temas por jogo, cartas customizadas, DLCs/expansões como pacotes de conteúdo, seletor de tema na sala.


