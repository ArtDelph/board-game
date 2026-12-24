import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { MAX_TXT, ONLINE_MS, mensagensMemoria, rotasChat } from './chat';
import { confronto, conquistasDe, type Feito } from './conquistas';

const req = createRequire(import.meta.url);
const Koa = req('koa'), Router = req('@koa/router');
let srv: Server, url = '', agora = 1_000_000;
const amizade: Record<number, number[]> = { 1: [2], 2: [1], 3: [] };

beforeAll(async () => {
  const app = new Koa(), r = new (Router.default ?? Router)();
  app.silent = true;
  rotasChat(r, {
    usuario: async (ctx) => { const id = Number(ctx.get('authorization')); return id ? { id } : null; },
    amizades: async (id) => ({ amigos: amizade[id], pedidos: id === 1 ? 1 : 0 }), convites: () => [], mensagens: mensagensMemoria(() => agora), agora: () => agora,
  });
  app.use(r.routes());
  srv = createServer(app.callback()).listen(0);
  await new Promise((ok) => srv.once('listening', ok));
  url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
});
afterAll(() => { srv.close(); });
const ir = (quem: number, c: string, corpo?: unknown) => fetch(url + c, { method: corpo === undefined ? 'GET' : 'POST', headers: { authorization: String(quem || '') }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
const presenca = async (quem: number, q = '') => (await ir(quem, `/presenca${q}`, {})).json();

it('presença: só amigos veem, com o jogo; some depois do tempo ou escondido', async () => {
  await presenca(2, '?jogo=truco');
  expect((await presenca(1)).online).toEqual({ 2: 'truco' });
  expect((await presenca(1)).pedidos).toBe(1);
  expect((await presenca(3)).online).toEqual({});
  agora += ONLINE_MS;
  expect((await presenca(1)).online).toEqual({});
  await presenca(2, '?jogo=%3Cb%3E');
  expect((await presenca(1)).online).toEqual({ 2: '' });
  await presenca(2, '?oculto=1');
  expect((await presenca(1)).online).toEqual({});
  expect((await ir(0, '/presenca', {})).status).toBe(401);
});

it('chat: entrega, conta não lidas, marca lidas e busca só as novas', async () => {
  const a = await (await ir(1, '/chat/2', { txt: '  bora?  ' })).json();
  expect(a).toMatchObject({ de: 1, txt: 'bora?' });
  expect((await presenca(2)).novas).toEqual({ 1: 1 });
  expect((await presenca(1)).novas).toEqual({});
  await ir(1, '/chat/2'); // quem mandou abrir a conversa nao marca como lida
  expect((await presenca(2)).novas).toEqual({ 1: 1 });
  expect(await (await ir(2, '/chat/1')).json()).toEqual([a]);
  expect((await presenca(2)).novas).toEqual({});
  const b = await (await ir(2, '/chat/1', { txt: 'bora!' })).json();
  expect(await (await ir(1, `/chat/2?desde=${a.id}`)).json()).toEqual([b]);
});

it('chat: recusa estranho, visitante, texto vazio ou longo e enxurrada', async () => {
  for (const [q, c, s] of [[3, '/chat/1', 403], [1, '/chat/3', 403], [1, '/chat/1', 403], [1, '/chat/x', 403], [0, '/chat/2', 401]] as const) {
    expect((await ir(q, c)).status, c).toBe(s);
    expect((await ir(q, c, { txt: 'oi' })).status, c).toBe(s);
  }
  for (const txt of ['', '   ', 5, null, 'x'.repeat(MAX_TXT + 1)]) expect((await ir(1, '/chat/2', { txt })).status).toBe(400);
  agora += 20_000;
  const r = [];
  for (let i = 0; i < 9; i++) r.push((await ir(1, '/chat/2', { txt: `m${i}` })).status);
  expect(r).toEqual([...Array(8).fill(200), 429]);
  amizade[2] = [];
  expect((await ir(2, '/chat/1')).status).toBe(403); // desfez a amizade: perde a conversa
  amizade[2] = [1];
});

it('conquistas: sequência, noite que vira o dia e madrugada de Brasília', () => {
  const t = Date.UTC(2026, 11, 20, 1); // 22 h de Brasilia
  const x = (i: number, resultado: string, jogo = 'truco'): Feito => ({ partida: i, jogo, fim: t + i * 3_600_000, resultado });
  const l = [x(0, 'vitoria'), x(1, 'vitoria'), x(2, 'vitoria', 'coup'), x(3, 'derrota'), x(4, 'vitoria')];
  const c = Object.fromEntries(conquistasDe(l, { blefes: 0, amigos: 3, rival: 0 }).map((q) => [q.id, q.tem]));
  expect(c).toMatchObject({ 'partidas-50': 5, 'vitorias-25': 4, 'sequencia-5': 3, 'jogos-5': 2, 'noitada-5': 5, 'coruja-20': 3, 'truco-10': 3, 'turma-3': 3 });
  expect(new Set(Object.keys(c)).size).toBe(conquistasDe([], { blefes: 0, amigos: 0, rival: 0 }).length);
  expect(confronto(l, [x(0, 'derrota'), x(1, 'vitoria'), x(3, 'vitoria'), x(9, 'vitoria')])).toEqual({ juntas: 3, eu: 1, ele: 1, dupla: 1 });
});
