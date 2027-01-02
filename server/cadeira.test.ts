import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { FORA_MIN, PEDIDO_MAX, rotasCadeira } from './cadeira';

const req = createRequire(import.meta.url);
const Koa = req('koa'), Router = req('@koa/router');
let md: any, t = 0, vinculos: Record<number, number>, chat: any[], trocadas: number[], acabou = false;
let srv: Server, url = '';

beforeAll(async () => {
  const app = new Koa(), r = new (Router.default ?? Router)();
  app.silent = true;
  rotasCadeira(r, {
    metadata: (id) => (id === 'm' ? md : undefined),
    gravar: () => {},
    acabou: () => acabou,
    caiuEm: () => 0,
    usuario: async (ctx) => { const id = Number(ctx.get('authorization').replace('Bearer ', '')); return id ? { id } : null; },
    assentosDe: async (_, u) => Object.keys(vinculos).map(Number).filter((a) => vinculos[a] === u),
    soltar: async (_, a) => { delete vinculos[a]; },
    publicar: (_, __, d) => { chat.push(d); },
    trocada: (_, a) => { trocadas.push(a); },
  }, () => t);
  app.use(r.routes());
  srv = createServer(app.callback()).listen(0);
  await new Promise((ok) => srv.once('listening', ok));
  url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
});
afterAll(() => { srv.close(); });
beforeEach(() => {
  md = { players: {
    0: { name: 'Ana', credentials: 'a', isConnected: true },
    1: { name: 'Bia', credentials: 'b', isConnected: true },
    2: { name: 'Caio', credentials: 'c', isConnected: false, data: { cor: 1 } },
  } };
  t += PEDIDO_MAX * 2 + FORA_MIN; // pedidos de um teste não vazam para o outro
  vinculos = { 2: 7 };
  chat = []; trocadas = []; acabou = false;
});

const post = (c: string, b: unknown = {}, conta = '') => fetch(url + c, { method: 'POST', headers: { 'content-type': 'application/json', ...(conta ? { authorization: `Bearer ${conta}` } : {}) }, body: JSON.stringify(b) });
const mesa = (playerID: string, credentials: string, alvo?: string) => post('/partida/m/cadeira', { playerID, credentials, alvo }).then((r) => r.json());
const assumir = (token: string, nome = 'Davi') => post('/partida/m/cadeira/assumir', { token, nome });
const liberar = async () => { await mesa('0', 'a', '2'); return (await mesa('1', 'b', '2')).caidos[0].token as string; };

it('recupera a cadeira só com a conta vinculada', async () => {
  expect((await post('/partida/m/cadeira/recuperar')).status).toBe(401);
  expect(await (await post('/partida/m/cadeira/recuperar', {}, '8')).json()).toEqual({});
  expect(await (await post('/partida/m/cadeira/recuperar', {}, '7')).json()).toEqual({ playerID: '2', credentials: 'c' });
  expect((await post('/partida/z/cadeira/recuperar', {}, '7')).status).toBe(404);
});

it('o link só sai com o "sim" de todos os presentes, e só para eles', async () => {
  const a = await mesa('0', 'a', '2');
  expect(a.caidos).toEqual([{ id: '2', nome: 'Caio', aceitei: true, faltam: 1 }]);
  expect((await mesa('1', 'b')).caidos[0]).toEqual({ id: '2', nome: 'Caio', aceitei: false, faltam: 1 });
  expect((await mesa('1', 'b', '2')).caidos[0].token).toBeTruthy();
  expect((await mesa('0', 'a')).caidos[0].token).toBeTruthy();
});

it('assumir troca a credencial, solta a conta antiga e vale uma vez', async () => {
  const token = await liberar();
  expect((await assumir('outro')).status).toBe(410);
  const c = await (await assumir(token)).json();
  expect(c.playerID).toBe('2');
  expect(c.credentials).not.toBe('c');
  expect(md.players[2]).toMatchObject({ name: 'Davi', credentials: c.credentials });
  expect(md.players[2].data).toBeUndefined();
  expect(trocadas).toEqual([2]);
  expect(chat[0].payload).toContain('Davi assumiu a cadeira de Caio');
  expect(JSON.stringify(chat)).not.toContain(token);
  expect(await (await post('/partida/m/cadeira/recuperar', {}, '7')).json()).toEqual({});
  expect(await mesa('2', 'c')).toEqual({ ok: false });
  expect((await assumir(token)).status).toBe(410);
});

it('não passa a cadeira de quem está conectado, voltou ou acabou de cair', async () => {
  expect((await mesa('0', 'a', '1')).caidos.map((x: any) => x.id)).toEqual(['2']);
  const token = await liberar();
  md.players[2].isConnected = true;
  expect((await assumir(token)).status).toBe(410);
  expect((await mesa('0', 'a')).caidos).toEqual([]);
  md.players[2].isConnected = false;
  expect((await assumir(token)).status).toBe(410); // voltar cancela o pedido
  t = FORA_MIN - 1;
  expect((await mesa('0', 'a', '2')).caidos).toEqual([]);
});

it('pedido vence e partida encerrada não troca cadeira', async () => {
  const token = await liberar();
  t += PEDIDO_MAX + 1;
  expect((await assumir(token)).status).toBe(410);
  acabou = true;
  expect((await mesa('0', 'a', '2')).caidos).toEqual([]);
});
