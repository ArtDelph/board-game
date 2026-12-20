# Board Game

Site privado de jogos de tabuleiro online para um grupo de amigos.

**Jogos:** Coup (com personagens extras e variantes: Inquisidor, Bufão, Benfeitor, Burocrata, Burguês, A Reforma, A Inquisição, Desordem Ineficaz), Xadrez, Dama e Dixit. Regras das extras em `docs/expansoes-coup.md`.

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
2. **Servidor (Render)**: novo Blueprint a partir do repositório (usa `render.yaml`); preencha as variáveis (veja `.env.example`). `ALLOWED_ORIGINS` e `APP_URL` = URL do front.
3. **Front (Vercel)**: importe o repositório; variável `VITE_API_URL` = URL do servidor Render.
5. **Auto-deploy**: o repositório é `ArtDelph/board-game` (público). A Vercel está conectada a ele (`vercel git connect`, app da Vercel instalado na conta `ArtDelph`) e o Render aponta para ele (branch `main`, auto-deploy ligado). Todo push na `main` publica nos dois. Se o auto-deploy do Render falhar, dispare à mão: `render deploys create <srv-id> --clear-cache` (CLI: github.com/render-oss/cli; `render login` e `render workspace set`).
   - A Vercel recusa deploy de commit cujo autor não tenha acesso ao time (conectar o GitHub do autor à conta resolve).
4. Voz (opcional): LiveKit Cloud → `LIVEKIT_URL` (wss://), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` no servidor.
