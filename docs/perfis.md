# Perfis, histórico, foto e amigos (proposta)

## Stack
- Persistência: `node:sqlite` (embutido no Node 24, sem dependência) em `server/data/bg.db`.
- Servidor de partidas do boardgame.io hoje é em memória: reiniciar perde as salas. Trocar para storage próprio (SQLite) junto com esta fase.
- Contas simples (grupo privado): **nome + PIN/senha**, token de sessão em localStorage. Sem e-mail. Convite por código para criar conta.

## Tabelas
- `usuario(id, nome UNIQUE, senha_hash, avatar, criado_em)`
- `sessao(token, usuario_id, criado_em)`
- `amizade(a_id, b_id, status: pendente|aceita, criado_em)` — pedido por nome.
- `partida(id, jogo, match_id, inicio, fim, vencedor_id NULL)`
- `partida_jogador(partida_id, usuario_id, assento, resultado: venceu|perdeu|empate)`

## Foto de perfil
- Upload (png/jpg ≤ 1 MB) redimensionado no cliente (canvas 256×256) e salvo em `server/data/avatars/<id>.webp`; fallback: avatar gerado (inicial + cor).
- Servido por `GET /avatar/:id`.

## API (Koa, junto de `server/grupos.ts`)
- `POST /conta/criar|entrar`, `GET /conta/eu`, `POST /conta/avatar`
- `GET/POST /amigos` (listar, pedir, aceitar, remover)
- `GET /historico?usuario=` (últimas partidas + vitórias/derrotas por jogo)
- Gravação do resultado: hook `onEnd` de cada jogo no servidor (`games/index.ts` já centraliza).

## UI
- Lobby: avatar + nome no topo; página Perfil (estatísticas por jogo, histórico); lista de amigos com "convidar para o grupo".
- A Sala passa a usar o nome/avatar da conta em vez de digitar nome.

## Ordem sugerida
1. Storage SQLite + contas/sessão  2. Histórico (onEnd)  3. Avatar  4. Amigos + convite ao grupo.

## Decisões em aberto
- Login obrigatório ou convidado continua possível? (sugestão: convidado joga, mas sem histórico)
- Hospedagem (afeta onde ficam `data/` e backups).
