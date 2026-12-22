import { Server, Origins, SocketIO } from 'boardgame.io/server';
import { games } from '../games/index';
import { rotasGrupos } from './grupos';
import { rotasVoz } from './voz';
import { rotasContas } from './contas';
import { PgStorage, PAUSA_MAX } from './storage';
import { iniciarDb } from './db';
import { rotasHistorico } from './historico';
import { rotasAmigos } from './amigos';
import { rotasSocial } from './social';

const storage = new PgStorage();
try {
  await iniciarDb();
  await storage.carregar();
  const limpa = () => { const n = storage.limpar(); if (n) console.log(`[limpeza] ${n} sala(s) abandonada(s) removida(s)`); };
  limpa();
  setInterval(limpa, 5 * 60_000).unref();
} catch (e) {
  console.error('\n[ERRO AO INICIAR]', e instanceof Error ? e.message : e);
  setTimeout(() => process.exit(1), 100); // sai depois de imprimir (evita o assert do libuv no Windows)
  await new Promise(() => {});
}

const origins = [Origins.LOCALHOST, ...(process.env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean)];

const server = Server({
  games: games.map((g) => g.game),
  origins,
  db: storage,
  // Proxy do Render: ping frequente mantem o websocket vivo; timeout folgado tolera aba em segundo plano/rede ruim.
  transport: new SocketIO({ socketOpts: { pingInterval: 20000, pingTimeout: 40000, cors: { origin: origins, credentials: true }, transports: ['websocket', 'polling'] } as any }),
});

// Leve (sem banco): usado pelo healthCheck do Render, pelo front (acordar) e por ping externo.
server.router.get('/health', (ctx) => { ctx.set('Cache-Control', 'no-store'); ctx.body = { ok: true }; });

// O lobby valida min/max de jogadores via meta no cliente; aqui o servidor também rejeita.
server.router.use(async (ctx, next) => {
  if (ctx.method === 'POST' && /^\/games\/[^/]+\/create$/.test(ctx.path)) {
    const name = ctx.path.split('/')[2];
    const entry = games.find((g) => g.meta.id === name);
    const n = Number((ctx.request as any).body?.numPlayers);
    if (entry && (n < entry.meta.minPlayers || n > entry.meta.maxPlayers)) {
      ctx.throw(400, 'numPlayers fora do intervalo do jogo');
    }
  }
  await next();
});

// Pausa da sala: guarda a partida por ate 3 h sem jogadas (exige credenciais de um jogador da sala).
server.router.get('/partida/:id/pausa', (ctx) => {
  const md: any = (server.db as any).fetch(ctx.params.id, { metadata: true }).metadata;
  if (!md) ctx.throw(404, 'sala inexistente');
  ctx.set('Cache-Control', 'no-store');
  ctx.body = { pausadaEm: md.pausadaEm ?? null, expiraEm: md.pausadaEm ? md.pausadaEm + PAUSA_MAX : null, max: PAUSA_MAX };
});
server.router.post('/partida/:id/pausa', (ctx) => {
  const md: any = (server.db as any).fetch(ctx.params.id, { metadata: true }).metadata;
  if (!md) ctx.throw(404, 'sala inexistente');
  const b = (ctx.request as any).body ?? {};
  const p = md.players?.[String(b.playerID)];
  if (!p || !p.credentials || p.credentials !== b.credentials) ctx.throw(403, 'sem permissao');
  const em = storage.pausar(ctx.params.id, !!b.pausar);
  ctx.body = { pausadaEm: em, expiraEm: em ? em + PAUSA_MAX : null, max: PAUSA_MAX };
});

rotasGrupos(server.router);
rotasVoz(server.router);
rotasContas(server.router);
rotasAmigos(server.router);
rotasSocial(server.router);
rotasHistorico(server.router,(id) => (server.db as any).fetch(id, { metadata: true }).metadata);

server.run(Number(process.env.PORT) || 8000);
