# Pesquisa extras (2026-12-19)

Nada instalado. Licencas marcadas (V) = vistas nas fontes da busca; (?) = do conhecimento previo, conferir no repo antes de usar.
Tokens: custo de contexto ao usar com Claude Code.

## Top 8

| # | Nome | Area | Licenca | O que traz | Esforco | Risco |
|---|------|------|---------|------------|---------|-------|
| 1 | Motion (ex Framer Motion) https://github.com/motiondivision/motion | b, f | MIT (V) | Layout/shared-layout animations (carta indo da mao a mesa), gestos, AnimatePresence, variants por personagem | Baixo | Manutencao baixa (muito ativo). Tokens baixos. Motion+ e pago, nao necessario |
| 2 | LiveKit components-react https://github.com/livekit/components-js ; docs https://docs.livekit.io/reference/components/react/component/gridlayout | c | Apache-2.0 (?) - so confirmado em components-core antigo (V); conferir LICENSE | `GridLayout`, `useGridLayout`, `VideoTrack`, `useTracks`: montar tiles proprios e posicionar em roda via CSS/SVG (transform polar) em vez de `VideoConference` | Medio | Seguranca: token de sala so no servidor; custo de banda/servidor LiveKit Cloud. Layout em roda e custom, nao pronto |
| 3 | Kenney assets (CC0) https://kenney.nl/assets/playing-cards-pack , https://kenney.nl/assets/boardgame-pack ; licenca https://kenney.nl/support | a, d | CC0 (V) | Cartas, fichas, pecas, UI, tambem audio (pacotes de impacto/interface) | Baixo | Estilo generico/pixel no pack de cartas; Coup precisa de arte propria (recriar). Sem risco legal |
| 4 | OpenGameArt "54 casino sound effects" https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips | d | CC0 (V) | 23 sons de carta, 19 de ficha, 12 de dado (OGG): embaralhar, virar, moedas de Coup | Baixo | Verificar licenca por item em OGA antes de usar outros; muitos sao CC-BY |
| 5 | Howler.js https://github.com/goldfire/howler.js | d | MIT (?) | Audio sprites, pool, volume/mute, fallback WebAudio | Baixo | Baixo; lib madura, pouco update. Alternativa: HTMLAudio nativo |
| 6 | game-icons.net https://game-icons.net/about.html (SVG em https://github.com/game-icons/icons) | a | CC BY 3.0 (V) | 4000+ icones SVG (adaga, coroa, mascara) para insignias de personagem/acoes | Baixo | Exige atribuicao (tela de creditos). Usar via Iconify opcional |
| 7 | boardgame.io (oficial) https://github.com/boardgameio/boardgame.io ; ref. Coup: https://github.com/jeffuntalan/online-coup | e | MIT (?) boardgame.io; online-coup sem licenca vista (V) -> so ler, nao copiar | Lobby (`LobbyClient`/Lobby React), `MCTSBot`/`RandomBot` p/ preencher vagas, `playerView` p/ esconder cartas, `activePlayers` p/ janelas de desafio/bloqueio | Medio | Bots MCTS com informacao oculta (blefe) sao fracos: usar RandomBot ou heuristica propria. Lobby embutido e basico, sem auth forte (usar credentials) |
| 8 | Skills Claude Code: frontend-design (oficial) https://claude.com/marketplace/plugins/frontend-design ; animation-principles https://claudemarketplaces.com/skills/dylantarre/animation-principles/game-designer ; GSAP/Lottie skills (via https://vibehackers.io/claude-code/category/frontend-design) | a, b, f | variavel (conferir cada) | Guia visual distinto (evita UI generica), principios de animacao p/ game feel | Baixo (instalar sob demanda) | Seguranca: skills de terceiros sao instrucoes que o agente segue; ler SKILL.md antes. Tokens: cada skill carrega contexto; so a oficial vale. Rankings dos diretorios sao de terceiros |

## Descartado (resumo)
- GSAP, canvas-confetti, Lottie: uteis (efeitos/confete) mas Motion cobre; GSAP tem licenca propria (nao verificada).
- Forks do boardgame.io, repos Coup sem boardgame.io (8tp/Coup, Cooped-Up, treason): so referencia de regras/UX.
- Three.js/R3F, skills 2d/3d-games: excesso para SVG 2D.
- Freesound: licencas por arquivo, trabalhoso; usar Kenney/OGA CC0 primeiro.

## Lacunas
- Arte original de Coup (cartas Duke/Assassin/Captain/Ambassador/Contessa): nao buscada, e propriedade da editora (Indie Boards & Cards); recriar com arte propria -> agente arte.
- Licencas (?) acima nao confirmadas; Howler/boardgame.io/LiveKit conferir LICENSE.
- Nao validado: exemplo de lobby+bots com card game no boardgame.io; layout em roda com LiveKit e implementacao propria.
