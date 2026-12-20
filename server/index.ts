import { Server, Origins, SocketIO } from 'boardgame.io/server';
import { games } from '../games/index';
import { rotasGrupos } from './grupos';
import { rotasVoz } from './voz';
import { rotasContas } from './contas';
import { PgStorage } from './storage';
import { iniciarDb } from './db';
import { rotasHistorico } from './historico';
import { rotasAmigos } from './amigos';

const storage = new PgStorage();
try {
  await iniciarDb();
  await storage.carregar();
  const limpa = () => { const n = storage.limpar(); if (n) console.log(`[limpeza] ${n} sala(s) abandonada(s) removida(s)`); };
  limpa();
  setInterval(limpa, 3600_000).unref();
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

rotasGrupos(server.router);
rotasVoz(server.router);
rotasContas(server.router);
rotasAmigos(server.router);
rotasHistorico(server.router,(id) => (server.db as any).fetch(id, { metadata: true }).metadata);

server.run(Number(process.env.PORT) || 8000);
