---
name: novo-jogo
description: Processo padrão para criar um jogo novo no Board Game (regras, arte, UI, animação, som, registro). Use quando o usuário pedir "faz o jogo X" ou "novo jogo".
---

# Criar jogo novo (modelo: Skull, Dixit, Coup)

1. **Pesquisa** (agente `pesquisador`/WebSearch): regras oficiais e imagens. Salvar em `docs/` e `assets/originais/<jogo>/`. Sem arte utilizável, desenhar em SVG (nunca baixar o que a busca/site bloqueia).
2. **Regras** (agente `regras`/`implementador`): `games/<id>/meta.ts` (`GameMeta`) e `game.ts` (boardgame.io, `playerView` escondendo info oculta, `endIf`). Moves só para quem pode; `INVALID_MOVE` nas validações. Se o jogador que age não for o `currentPlayer`, usar `events.endTurn({ next })`.
3. **Registro**: `games/index.ts` (lista), `src/games/clientes.ts`, `src/games/<id>/Cliente.tsx` (copiar do Dixit, com `comChat`), capa em `src/Lobby.tsx` (`CAPAS`) e texto em `games/ajuda.ts` (botão "?", sem botão de regras duplicado).
4. **Arte + UI** (agente `arte`, opus): `assets/<id>/` (SVG/tokens) e `src/games/<id>/Board.tsx` + css seguindo a base de layout do CLAUDE.md (topo > adversários > centro > eu > base; sem sobreposição; zoom por `--z`).
5. **Animação** (agente `animacao`) e **Som** (agente `som`): em paralelo, só lendo o estado; som em hook próprio `use<Jogo>Som.ts` com sons em `src/games/coup/som.ts` (DEFS).
5b. **Como jogar no estilo do Coup** (regra obrigatória): em `src/ComoJogar.tsx` + `games/ajuda.ts`: objetivo, cartões de resumo (turno e peças/cartas), demo animada, passos curtos, dicas. Ver CLAUDE.md.
6. **Fechamento**: `npx tsc --noEmit -p .` e `npm run build` uma vez; **reiniciar o servidor** (`npm run server`, matar o processo antigo na porta 8000) senão a sala nova dá "Game not found"; commit.

Ordem importa: regras → registro → arte/UI → (animação ∥ som). Agentes que editam o mesmo arquivo não rodam juntos sem donos de arquivo definidos.
