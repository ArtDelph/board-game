import { randomBytes } from 'node:crypto';
import type Router from '@koa/router';

// Grupos (party) em memoria: um lider escolhe o jogo e todos vao juntos para a sala.
// Parametros via query string (POST sem corpo) para nao depender do body parser.
interface Membro { pid: number; nome: string; token: string }
interface Grupo {
  id: string;
  lider: number;
  membros: Membro[];
  jogo: { game: string; match: string; tema: string; n: number } | null;
  prox: number;
  v: number;
}
const grupos = new Map<string, Grupo>();
const nomeLimpo = (s: unknown) => String(s ?? '').trim().slice(0, 20) || 'Jogador';
const publico = (g: Grupo) => ({ id: g.id, lider: g.lider, jogo: g.jogo, v: g.v, membros: g.membros.map(({ pid, nome }) => ({ pid, nome })) });

export const grupoExiste = (id: string) => grupos.has(id);

export function rotasGrupos(router: Router<any, any>) {
  const q = (ctx: any, k: string) => String(ctx.query[k] ?? '');
  const achar = (ctx: any) => {
    const g = grupos.get(ctx.params.id);
    if (!g) ctx.throw(404, 'Grupo nao encontrado');
    return g!;
  };
  const eu = (ctx: any, g: Grupo) => {
    const m = g.membros.find((x) => x.token === q(ctx, 'token'));
    if (!m) ctx.throw(403, 'Voce nao esta neste grupo');
    return m!;
  };
  const souLider = (ctx: any, g: Grupo) => {
    const m = eu(ctx, g);
    if (m.pid !== g.lider) ctx.throw(403, 'Apenas o lider pode fazer isso');
    return m;
  };
  const entrar = (g: Grupo, nome: string) => {
    const m: Membro = { pid: g.prox++, nome, token: randomBytes(12).toString('hex') };
    g.membros.push(m);
    g.v++;
    return { pid: m.pid, token: m.token };
  };

  router.post('/grupo/criar', (ctx) => {
    const g: Grupo = { id: randomBytes(4).toString('hex'), lider: 0, membros: [], jogo: null, prox: 0, v: 0 };
    grupos.set(g.id, g);
    ctx.body = { id: g.id, ...entrar(g, nomeLimpo(ctx.query.nome)) };
  });
  router.get('/grupo/:id', (ctx) => { ctx.body = publico(achar(ctx)); });
  router.post('/grupo/:id/entrar', (ctx) => {
    const g = achar(ctx);
    if (g.membros.length >= 8) ctx.throw(400, 'Grupo cheio');
    ctx.body = entrar(g, nomeLimpo(ctx.query.nome));
  });
  router.post('/grupo/:id/lider', (ctx) => {
    const g = achar(ctx);
    souLider(ctx, g);
    const novo = Number(q(ctx, 'novo'));
    if (!g.membros.some((m) => m.pid === novo)) ctx.throw(400, 'Membro invalido');
    g.lider = novo;
    g.v++;
    ctx.body = publico(g);
  });
  router.post('/grupo/:id/jogo', (ctx) => {
    const g = achar(ctx);
    souLider(ctx, g);
    g.jogo = { game: q(ctx, 'game'), match: q(ctx, 'match'), tema: q(ctx, 'tema') || 'funbox', n: g.membros.length };
    g.v++;
    ctx.body = publico(g);
  });
  router.post('/grupo/:id/limpar', (ctx) => {
    const g = achar(ctx);
    souLider(ctx, g);
    g.jogo = null;
    g.v++;
    ctx.body = publico(g);
  });
  router.post('/grupo/:id/sair', (ctx) => {
    const g = achar(ctx);
    const m = eu(ctx, g);
    g.membros = g.membros.filter((x) => x.pid !== m.pid);
    if (!g.membros.length) grupos.delete(g.id);
    else if (g.lider === m.pid) g.lider = g.membros[0].pid;
    g.v++;
    ctx.body = { ok: true };
  });
}
