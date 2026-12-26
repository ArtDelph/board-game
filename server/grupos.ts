import { randomBytes } from 'node:crypto';
import type Router from '@koa/router';
import { vencedoresDe } from './vencedores';

// Grupos (party) em memoria, com copia no banco para sobreviver a reinicio: um lider escolhe o jogo e todos vao juntos para a sala.
// Parametros via query string (POST sem corpo) para nao depender do body parser.
interface Membro {
  pid: number; nome: string; token: string;
  /** Ultima consulta desta pessoa (ms): quem fechou a aba nao ocupa cadeira. */
  visto: number;
  /** Escolheu ficar de fora das proximas partidas. */
  olha?: boolean;
}
export interface Grupo {
  id: string;
  lider: number;
  membros: Membro[];
  jogo: { game: string; match: string; tema: string; n: number; pids: number[] } | null;
  prox: number;
  v: number;
  /** Placar da noite: vitorias por pid e quantas partidas ja terminaram. */
  vitorias: Record<number, number>;
  partidas: number;
  /** Quem ocupou cada assento da partida atual (null = ja contada). */
  lugares: number[] | null;
  /** Jogos que cada pid quer jogar em seguida (ate 3). */
  votos: Record<number, string[]>;
  /** Partida avulsa que virou este grupo. */
  de?: string;
}
export const MAX_GRUPO = 12;
/** Sem dar sinal por este tempo a pessoa conta como ausente (abas escondidas consultam ate 1x por minuto). */
export const AUSENTE = 75_000;
/** Grupo sem ninguem por este tempo e apagado. */
const VALE = 6 * 3600_000;
const grupos = new Map<string, Grupo>();
const nomeLimpo = (s: unknown) => String(s ?? '').trim().slice(0, 20) || 'Jogador';
const aqui = (m: Membro) => Date.now() - m.visto < AUSENTE;
const publico = (g: Grupo) => ({ id: g.id, lider: g.lider, jogo: g.jogo, v: g.v, partidas: g.partidas, membros: g.membros.map((m) => ({ pid: m.pid, nome: m.nome, aqui: aqui(m), olha: !!m.olha, vitorias: g.vitorias[m.pid] ?? 0, votos: g.votos[m.pid] ?? [] })) });

export const grupoExiste = (id: string) => grupos.has(id);

/** Onde os grupos ficam guardados (null = apagar). */
type Guardar = (id: string, g: Grupo | null) => void;
/** Repoe os grupos salvos antes de o servidor abrir. */
export function reporGrupos(l: Grupo[]) {
  for (const g of l) if (g?.id && Array.isArray(g.membros) && g.membros.length) grupos.set(g.id, g);
}

export function rotasGrupos(router: Router<any, any>, fimDe: (match: string) => unknown = () => undefined, guardar: Guardar = () => {},
  salaDe: (match: string) => { players: Record<string, { name?: string; credentials?: string }> } | undefined = () => undefined) {
  const mudou = (g: Grupo) => { g.v++; guardar(g.id, g); };
  /** Lider ausente: passa para quem esta aqui ha mais tempo, para o grupo nao travar. */
  const cuidarLider = (g: Grupo) => {
    const l = g.membros.find((m) => m.pid === g.lider);
    if (l && aqui(l)) return;
    const novo = g.membros.find(aqui);
    if (novo) { g.lider = novo.pid; mudou(g); }
  };
  const limpar = () => { for (const g of [...grupos.values()]) if (g.membros.every((m) => Date.now() - m.visto > VALE)) { grupos.delete(g.id); guardar(g.id, null); } };
  setInterval(limpar, 10 * 60_000).unref();
  /** Soma a partida atual ao placar assim que ela termina (uma vez so). */
  const contar = (g: Grupo) => {
    if (!g.jogo || !g.lugares) return;
    const go = fimDe(g.jogo.match);
    if (go === undefined) return;
    for (const a of vencedoresDe(go)) { const pid = g.lugares[Number(a)]; if (pid !== undefined) g.vitorias[pid] = (g.vitorias[pid] ?? 0) + 1; }
    g.partidas++; g.lugares = null; mudou(g);
  };
  const q = (ctx: any, k: string) => String(ctx.query[k] ?? '');
  const achar = (ctx: any) => {
    const g = grupos.get(ctx.params.id);
    if (!g) ctx.throw(404, 'Grupo nao encontrado');
    return g!;
  };
  const eu = (ctx: any, g: Grupo) => {
    const m = g.membros.find((x) => x.token === q(ctx, 'token'));
    if (!m) ctx.throw(403, 'Voce nao esta neste grupo');
    m!.visto = Date.now();
    return m!;
  };
  const souLider = (ctx: any, g: Grupo) => {
    const m = eu(ctx, g);
    if (m.pid !== g.lider) ctx.throw(403, 'Apenas o lider pode fazer isso');
    return m;
  };
  const entrar = (g: Grupo, nome: string) => {
    const m: Membro = { pid: g.prox++, nome, token: randomBytes(12).toString('hex'), visto: Date.now() };
    g.membros.push(m);
    mudou(g);
    return { pid: m.pid, token: m.token };
  };

  const novoGrupo = () => {
    const g: Grupo = { id: randomBytes(4).toString('hex'), lider: 0, membros: [], jogo: null, prox: 0, v: 0, vitorias: {}, partidas: 0, lugares: null, votos: {} };
    grupos.set(g.id, g);
    return g;
  };
  router.post('/grupo/criar', (ctx) => {
    const g = novoGrupo();
    ctx.body = { id: g.id, ...entrar(g, nomeLimpo(ctx.query.nome)) };
  });
  router.get('/grupo/:id', (ctx) => { const g = achar(ctx);
    const m = g.membros.find((x) => x.token === q(ctx, 'token'));
    if (m) m.visto = Date.now();
    cuidarLider(g);
    contar(g);
    ctx.body = publico(g);
  });
  // Partida avulsa que quer trocar de jogo: vira grupo com quem estava na mesa. So entra quem tem lugar nela.
  const grupoDaSala = (match: string) => [...grupos.values()].find((g) => g.de === match);
  router.get('/sala/:match/grupo', (ctx) => {
    const g = grupoDaSala(ctx.params.match);
    ctx.body = g ? { id: g.id, nomes: g.membros.map((m) => m.nome) } : { id: null, nomes: [] };
  });
  router.post('/sala/:match/grupo', (ctx) => {
    const p = salaDe(ctx.params.match)?.players[q(ctx, 'playerID')];
    if (!p?.credentials || p.credentials !== q(ctx, 'credentials')) return ctx.throw(403, 'Voce nao esta nesta sala');
    let g = grupoDaSala(ctx.params.match);
    if (!g) { g = novoGrupo(); g.de = ctx.params.match; }
    if (g.membros.length >= MAX_GRUPO) ctx.throw(400, 'Grupo cheio');
    ctx.body = { id: g.id, ...entrar(g, nomeLimpo(p.name)) };
  });
  router.post('/grupo/:id/entrar', (ctx) => {
    const g = achar(ctx);
    if (g.membros.length >= MAX_GRUPO) ctx.throw(400, 'Grupo cheio');
    ctx.body = entrar(g, nomeLimpo(ctx.query.nome));
  });
  router.post('/grupo/:id/lider', (ctx) => {
    const g = achar(ctx);
    souLider(ctx, g);
    const novo = Number(q(ctx, 'novo'));
    if (!g.membros.some((m) => m.pid === novo)) ctx.throw(400, 'Membro invalido');
    g.lider = novo;
    mudou(g);
    ctx.body = publico(g);
  });
  router.post('/grupo/:id/jogo', (ctx) => {
    const g = achar(ctx);
    souLider(ctx, g);
    contar(g);
    // Quem joga, na ordem das cadeiras (sem `pids` = todo mundo).
    const todos = g.membros.map((m) => m.pid);
    const pids = q(ctx, 'pids') ? [...new Set(q(ctx, 'pids').split(',').map(Number))] : todos;
    if (pids.some((p) => !todos.includes(p))) ctx.throw(400, 'Alguem saiu do grupo. Tente de novo.');
    g.lugares = pids;
    g.jogo = { game: q(ctx, 'game'), match: q(ctx, 'match'), tema: q(ctx, 'tema') || 'funbox', n: pids.length, pids };
    g.votos = {};
    mudou(g);
    ctx.body = publico(g);
  });
  // Troca o voto inteiro da pessoa: ?jogos=sueca,coup (vazio = retira). A votacao zera quando o jogo comeca.
  router.post('/grupo/:id/votar', (ctx) => {
    const g = achar(ctx);
    const m = eu(ctx, g);
    const jogos = [...new Set(q(ctx, 'jogos').split(',').filter(Boolean))];
    if (jogos.length > 3 || jogos.some((j) => !/^[a-z0-9-]{1,30}$/.test(j))) ctx.throw(400, 'Voto invalido');
    g.votos[m.pid] = jogos;
    mudou(g);
    ctx.body = publico(g);
  });
  // Ficar de fora ou voltar a jogar: cada um por si, ou o lider por qualquer pessoa.
  router.post('/grupo/:id/olhar', (ctx) => {
    const g = achar(ctx);
    const m = eu(ctx, g);
    const alvo = g.membros.find((x) => x.pid === Number(q(ctx, 'pid') || m.pid));
    if (!alvo) return ctx.throw(400, 'Membro invalido');
    if (alvo !== m) souLider(ctx, g);
    alvo.olha = q(ctx, 'sim') === '1';
    mudou(g);
    ctx.body = publico(g);
  });
  router.post('/grupo/:id/limpar', (ctx) => {
    const g = achar(ctx);
    souLider(ctx, g);
    contar(g);
    g.jogo = null; g.lugares = null;
    mudou(g);
    ctx.body = publico(g);
  });
  router.post('/grupo/:id/sair', (ctx) => {
    const g = achar(ctx);
    const m = eu(ctx, g);
    g.membros = g.membros.filter((x) => x.pid !== m.pid);
    delete g.votos[m.pid];
    if (g.lider === m.pid && g.membros.length) g.lider = (g.membros.find(aqui) ?? g.membros[0]).pid;
    if (g.membros.length) mudou(g); else { grupos.delete(g.id); guardar(g.id, null); }
    ctx.body = { ok: true };
  });
}
