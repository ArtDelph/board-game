import { Server, Origins, SocketIO } from 'boardgame.io/server';
import { jogosServidor } from './jogos';
import { reporGrupos, rotasGrupos } from './grupos';
import { rotasVoz } from './voz';
import { rotasContas, usuarioDe } from './contas';
import { Entrega } from './entrega';
import { gruposSalvos, guardarGrupo, PgStorage, PAUSA_MAX } from './storage';
import { iniciarDb, ok, sb } from './db';
import { rotasPausa } from './pausa';
import { rotasErros } from './erros';
import { rotasHistorico } from './historico';
import { amizadesDe, convitesDe, rotasAmigos } from './amigos';
import { rotasChat } from './chat';
import { mensagensServidor } from './mensagens';
import { rotasSocial } from './social';
import { ligarDicionario } from '../games/pavio/dicionario';

// Pavio Curto: o dicionário fica só aqui no servidor.
ligarDicionario();
const storage = new PgStorage();
try {
  await iniciarDb();
  await storage.carregar();
  reporGrupos(await gruposSalvos());
  const limpa = () => { const n = storage.limpar(); if (n) console.log(`[limpeza] ${n} sala(s) abandonada(s) removida(s)`); };
  // SEM_LIMPEZA=1 no servidor local: ele divide o banco com o site no ar e apagaria salas de quem esta jogando.
  if (process.env.SEM_LIMPEZA !== '1') { limpa(); setInterval(limpa, 5 * 60_000).unref(); }
} catch (e) {
  console.error('\n[ERRO AO INICIAR]', e instanceof Error ? e.message : e);
  setTimeout(() => process.exit(1), 100); // sai depois de imprimir (evita o assert do libuv no Windows)
  await new Promise(() => {});
}

// Pavio Curto: o "tique" recusado (pavio ainda aceso) não muda o estado; sem isto cada um gravaria no banco.
{
  const setState = storage.setState.bind(storage), setMetadata = storage.setMetadata.bind(storage);
  let parada = '';
  storage.setState = (id, state, log) => {
    const r = storage.fetch(id, { state: true, metadata: true });
    parada = r.metadata?.gameName === 'pavio' && r.state?._stateID === state._stateID ? id : '';
    if (!parada) setState(id, state, log);
  };
  storage.setMetadata = (id, md) => { if (parada === id) parada = ''; else setMetadata(id, md); };
}

const origins = [Origins.LOCALHOST, ...(process.env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean)];

const server = Server({
  games: jogosServidor,
  origins,
  db: storage,
  // Proxy do Render: ping frequente mantem o websocket vivo; timeout folgado tolera aba em segundo plano/rede ruim.
  transport: new SocketIO({ pubSub: new Entrega() as any, socketOpts: { pingInterval: 20000, pingTimeout: 40000, cors: { origin: origins, credentials: true }, transports: ['websocket', 'polling'] } as any }),
});

// Leve (sem banco): usado pelo healthCheck do Render, pelo front (acordar) e por ping externo.
server.router.get('/health', (ctx) => { ctx.set('Cache-Control', 'no-store'); ctx.body = { ok: true }; });

rotasPausa(server.router, {
  metadata: (id) => (server.db as any).fetch(id, { metadata: true }).metadata,
  pausar: (id, sim) => storage.pausar(id, sim),
  max: PAUSA_MAX,
});
rotasErros(server.router, (e) => ok(sb.from('erro_tela').insert(e)));
rotasGrupos(server.router, (id) => (server.db as any).fetch(id, { state: true }).state?.ctx.gameover, guardarGrupo,
  (id) => (server.db as any).fetch(id, { metadata: true }).metadata,
  (id, md) => (server.db as any).setMetadata(id, md));
rotasVoz(server.router);
rotasContas(server.router);
rotasAmigos(server.router);
rotasSocial(server.router);
rotasChat(server.router, { usuario: usuarioDe, amizades: amizadesDe, convites: convitesDe, mensagens: mensagensServidor() });
rotasHistorico(server.router,(id) => (server.db as any).fetch(id, { metadata: true }).metadata);

server.run(Number(process.env.PORT) || 8000);
