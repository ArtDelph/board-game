import { Server, Origins, SocketIO } from 'boardgame.io/server';
import { jogosServidor } from './jogos';
import { membroDoGrupo, reporGrupos, rotasGrupos } from './grupos';
import { rotasVoz } from './voz';
import { rotasMusica } from './musica';
import { rotasContas, usuarioDe } from './contas';
import { Entrega } from './entrega';
import { gruposSalvos, guardarGrupo, PgStorage, PAUSA_MAX } from './storage';
import { iniciarDb, lista, ok, sb } from './db';
import { rotasPausa } from './pausa';
import { rotasDesfazer } from './desfazer';
import { rotasCadeira } from './cadeira';
import { rotasErros } from './erros';
import { rotasHistorico } from './historico';
import { amizadesDe, convitesDe, rotasAmigos } from './amigos';
import { rotasChat } from './chat';
import { mensagensServidor } from './mensagens';
import { rotasSocial } from './social';
import { carregarDicionario } from '../games/pavio/dicionario';
import { definirDicionario as dicionarioPavio } from '../games/pavio/game';
import { definirDicionario as dicionarioLetreiro } from '../games/letreiro/game';

// Bomb Party e Letreiro: o dicionário (um só) fica aqui no servidor.
const dicionario = carregarDicionario();
dicionarioPavio(dicionario);
dicionarioLetreiro(dicionario.existe);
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

// Pavio Curto: o "tique" recusado (pavio ainda aceso) não muda o estado nem os assentos; sem isto cada tique gravaria no banco.
{
  const setState = storage.setState.bind(storage), setMetadata = storage.setMetadata.bind(storage);
  const semMudanca = new Set<string>();
  storage.setState = (id, state, log) => {
    const r = storage.fetch(id, { state: true, metadata: true });
    if (r.metadata?.gameName === 'pavio' && r.state?._stateID === state._stateID) semMudanca.add(id);
    else { semMudanca.delete(id); setState(id, state, log); }
  };
  storage.setMetadata = (id, md) => {
    if (semMudanca.delete(id)) {
      const ant = storage.fetch(id, { metadata: true }).metadata;
      if (ant && JSON.stringify({ ...ant, updatedAt: 0 }) === JSON.stringify({ ...md, updatedAt: 0 })) return;
    }
    setMetadata(id, md);
  };
}

const permitidas = (process.env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
const origins = permitidas.length && process.env.NODE_ENV === 'production' ? permitidas : [Origins.LOCALHOST, ...permitidas];

const entrega = new Entrega();
const server = Server({
  games: jogosServidor,
  origins,
  db: storage,
  // Proxy do Render: ping frequente mantem o websocket vivo; timeout folgado tolera aba em segundo plano/rede ruim.
  transport: new SocketIO({ pubSub: entrega as any, socketOpts: { pingInterval: 20000, pingTimeout: 40000, cors: { origin: origins, credentials: true }, transports: ['websocket', 'polling'] } as any }),
});

// Leve (sem banco): usado pelo healthCheck do Render, pelo front (acordar) e por ping externo.
server.router.get('/health', (ctx) => { ctx.set('Cache-Control', 'no-store'); ctx.body = { ok: true }; });

rotasPausa(server.router, {
  metadata: (id) => (server.db as any).fetch(id, { metadata: true }).metadata,
  pausar: (id, sim) => storage.pausar(id, sim),
  max: PAUSA_MAX,
});
rotasDesfazer(server.router, {
  metadata: (id) => (server.db as any).fetch(id, { metadata: true }).metadata,
  desfazer: (id, p) => storage.desfazer(id, p),
  publicar: (id, type, dado) => entrega.publish(`MATCH-${id}`, { type, args: [id, dado] }),
});
rotasErros(server.router, (e) => ok(sb.from('erro_tela').insert(e)));
const esquecerNoGrupo = rotasGrupos(server.router, (id) => (server.db as any).fetch(id, { state: true }).state?.ctx.gameover, guardarGrupo,
  (id) => (server.db as any).fetch(id, { metadata: true }).metadata,
  (id, md) => (server.db as any).setMetadata(id, md));
rotasCadeira(server.router, {
  metadata: (id) => (server.db as any).fetch(id, { metadata: true }).metadata,
  gravar: (id, md) => (server.db as any).setMetadata(id, md),
  acabou: (id) => (server.db as any).fetch(id, { state: true }).state?.ctx.gameover !== undefined,
  caiuEm: (id, assento) => storage.caiuEm(id, assento),
  usuario: usuarioDe,
  assentosDe: async (id, usuario) => (await lista(sb.from('assento_usuario').select('assento').eq('match_id', id).eq('usuario_id', usuario))).map((l: any) => Number(l.assento)),
  soltar: async (id, assento) => { await ok(sb.from('assento_usuario').delete().eq('match_id', id).eq('assento', assento)); },
  publicar: (id, type, dado) => entrega.publish(`MATCH-${id}`, { type, args: [id, dado] }),
  trocada: (id, assento) => { storage.esquecerDesfazer(id); esquecerNoGrupo(id, assento); },
});
/** Quem esta na sala (assento da partida ou membro do grupo): vale para voz e musica. */
const naSala = (game: string, match: string, playerID: string, cred: string) => {
  if (game === 'grupo') return membroDoGrupo(match, playerID, cred);
  const p = (server.db as any).fetch(match, { metadata: true }).metadata?.players?.[playerID];
  return !!p?.credentials && p.credentials === cred;
};
rotasVoz(server.router, naSala);
rotasMusica(server.router, naSala);
rotasContas(server.router);
rotasAmigos(server.router);
rotasSocial(server.router);
rotasChat(server.router, { usuario: usuarioDe, amizades: amizadesDe, convites: convitesDe, mensagens: mensagensServidor() });
rotasHistorico(server.router, (id) => (server.db as any).fetch(id, { metadata: true }).metadata);

const handle = await server.run(Number(process.env.PORT) || 8000);
for (const sig of ['SIGTERM', 'SIGINT'] as const) {
  process.once(sig, () => {
    storage.flush().finally(() => { server.kill(handle); process.exit(0); });
  });
}
