# Board Game

Site privado de jogos de tabuleiro online para um grupo de amigos.

**Jogos:** Coup (com personagens extras e variantes; `docs/expansoes-coup.md`), Xadrez, Dama, Dixit, Skull, Saboteur (+ expansão 2), Ito, Unstable Unicorns (base com expansões, oficial e solo) e Exploding Kittens (11 baralhos: Original, NSFW, Cat Burglar, Party Pack, Recipes for Disaster, Good vs Evil, Zombie, 2-Player, Imploding, Streaking, Barking; `docs/manuais/exploding-kittens.md`). Texto das cartas em PT-BR; nomes e arte originais.

## Stack
React + Vite + TypeScript, boardgame.io (servidor Koa), motion, Supabase (`supabase-js`; contas, histórico e salas).

## Como rodar
```bash
npm install
npm run server   # servidor na porta 8000
npm run dev      # front (Vite)
npm test         # vitest
npm run build
```

## Estrutura
- `games/<jogo>/`: regras, meta, conteúdo e temas.
- `src/`: Lobby, Sala e UI de cada jogo (`src/games/<jogo>/`).
- `server/`: servidor (grupos, voz, contas, histórico, storage Supabase).
- `assets/`: arte. `docs/`: manuais e propostas (ex.: `docs/perfis.md`).

## Salas
Link direto: `?game=<jogo>&match=<id>&tema=<funbox|classico>`.
- Sala sem atividade é apagada em **30 min** (vazia, parada ou encerrada). O botão **Pausar sala** (quem tem assento) guarda a sala por até **3 h**; qualquer jogada retoma. API: `GET/POST /partida/:id/pausa`.
- A Sala tem telas próprias para carregando, erro, não encontrada, lotada e encerrada; link de convite com Copiar/Compartilhar; "Continuar partida" no Lobby.

## Contas e histórico
Login opcional (nome + senha). Convidado joga, mas sem histórico.
Dados no Supabase (`SUPABASE_URL` e `SUPABASE_SECRET_KEY`, veja `.env.example`; rode `server/schema.sql` uma vez no SQL Editor). Detalhes em `docs/perfis.md`.

Plano geral em `PLANO.md`.

## Conectividade
- `GET /health` (leve, sem banco): healthCheck do Render e wake-up pelo front (aviso "Acordando o servidor..." com retry/backoff).
- Cliente socket.io reconecta sozinho e ressincroniza o estado (salvo no Supabase); credenciais ficam em `localStorage` (`bg:<jogo>:<match>`).
- Evitar o sono do Render free (opcional): crie um monitor HTTP gratuito no UptimeRobot (ou cron-job.org) em `https://<servidor>.onrender.com/health` a cada 5 min. Gasta horas do plano free (~750h/mês cobrem 1 serviço 24h).
- "Game not found" ao criar sala = servidor desatualizado (deploy ainda não terminou).

## Publicar
1. **Supabase**: rode `server/schema.sql` no SQL Editor.
2. **Servidor (Render)**: Blueprint a partir do repositório (usa `render.yaml`); preencha as variáveis (veja `.env.example`). `ALLOWED_ORIGINS` e `APP_URL` = URL do front.
3. **Front (Vercel)**: importe o repositório; variável `VITE_API_URL` = URL do servidor Render.
4. **Auto-deploy**: o repositório é `ArtDelph/board-game`. Vercel e Render apontam para ele (branch `main`); todo push na `main` publica nos dois. Se o do Render falhar, dispare à mão: `render deploys create <srv-id> --clear-cache` (CLI: github.com/render-oss/cli).
   - A Vercel recusa deploy de commit cujo autor não tenha acesso ao time (conectar o GitHub do autor à conta resolve).
5. Voz (opcional): LiveKit Cloud → `LIVEKIT_URL` (wss://), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` no servidor.
