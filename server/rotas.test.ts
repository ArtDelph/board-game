import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { rotasPausa } from './pausa';
import { AUSENTE, rotasGrupos } from './grupos';
import { rotasErros, type ErroTela } from './erros';

const req = createRequire(import.meta.url);
const Koa = req('koa'), Router = req('@koa/router');
const md: any = { players: { 0: { credentials: 'abc' } } };
const erros: ErroTela[] = [];
const fins: Record<string, unknown> = {};
let srv: Server, url = '';

beforeAll(async () => {
  const app = new Koa(), r = new (Router.default ?? Router)();
  app.silent = true;
  rotasPausa(r, { metadata: (id) => (id === 'm' ? md : undefined), pausar: (_, sim) => (md.pausadaEm = sim ? 1000 : undefined) ?? null, max: 50 });
  rotasErros(r, async (e) => { erros.push(e); throw new Error('sem tabela'); });
  rotasGrupos(r, (m) => fins[m], undefined, (id) => (id === 'm' ? md : undefined));
  app.use(r.routes());
  srv = createServer(app.callback()).listen(0);
  await new Promise((ok) => srv.once('listening', ok));
  url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
});
afterAll(() => { srv.close(); });
const post = (c: string, b: unknown) => fetch(url + c, { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof b === 'string' ? b : JSON.stringify(b) });

it('jogador da sala pausa e retoma', async () => {
  expect(await (await post('/partida/m/pausa', { playerID: '0', credentials: 'abc', pausar: true })).json()).toEqual({ pausadaEm: 1000, expiraEm: 1050, max: 50 });
  expect((await (await fetch(`${url}/partida/m/pausa`)).json()).expiraEm).toBe(1050);
  expect((await (await post('/partida/m/pausa', { playerID: '0', credentials: 'abc', pausar: false })).json()).pausadaEm).toBeNull();
});
it('recusa credencial errada, sala inexistente e corpo inválido', async () => {
  expect((await post('/partida/m/pausa', { playerID: '0', credentials: 'x', pausar: true })).status).toBe(403);
  expect((await post('/partida/z/pausa', {})).status).toBe(404);
  expect((await post('/partida/m/pausa', '{')).status).toBe(400);
});
it('registra erro de tela mesmo sem a tabela, e limita a enxurrada', async () => {
  expect((await post('/erro', { msg: 'quebrou', jogo: 'coup', nome: 'Fulano' })).status).toBe(200);
  expect(erros[0]).toMatchObject({ msg: 'quebrou', jogo: 'coup' });
  expect(erros[0]).not.toHaveProperty('nome');
  const r = await Promise.all(Array.from({ length: 40 }, () => post('/erro', { msg: 'x' })));
  expect(r.some((x) => x.status === 429)).toBe(true);
});
it('placar da noite: soma vitória individual e de dupla uma vez só, mesmo ao trocar de jogo direto', async () => {
  const g = (c: string, q: Record<string, string> = {}, method = 'POST') => fetch(`${url}${c}?${new URLSearchParams(q)}`, { method }).then((r) => r.json());
  const lider = await g('/grupo/criar', { nome: 'Ana' });
  for (const nome of ['Bia', 'Caio', 'Davi']) await g(`/grupo/${lider.id}/entrar`, { nome });
  const ver = async () => { const x = await g(`/grupo/${lider.id}`, {}, 'GET'); return [x.partidas, x.membros.map((m: any) => m.vitorias)]; };
  await g(`/grupo/${lider.id}/jogo`, { token: lider.token, game: 'sueca', match: 'a' });
  expect(await ver()).toEqual([0, [0, 0, 0, 0]]);
  fins.a = { winner: '1', vencedores: ['1', '3'] };
  await ver();
  expect(await ver()).toEqual([1, [0, 1, 0, 1]]);
  await g(`/grupo/${lider.id}/jogo`, { token: lider.token, game: 'maumau', match: 'b' });
  fins.b = { winner: '0' };
  await g(`/grupo/${lider.id}/jogo`, { token: lider.token, game: 'maumau', match: 'c' });
  expect(await ver()).toEqual([2, [1, 1, 0, 1]]);
  await g(`/grupo/${lider.id}/limpar`, { token: lider.token });
  expect(await ver()).toEqual([2, [1, 1, 0, 1]]);
});
const chamaGrupo = async (c: string, q: Record<string, string> = {}, method = 'POST') => {
  const r = await fetch(`${url}${c}?${new URLSearchParams(q)}`, { method });
  return r.ok ? r.json() : r.status;
};
it('grupo: líder ausente passa a vez, e quem está fora não ocupa cadeira', async () => {
  const ana = await chamaGrupo('/grupo/criar', { nome: 'Ana' });
  const bia = await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Bia' });
  const caio = await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Caio' });
  const agora = Date.now();
  const relogio = vi.spyOn(Date, 'now').mockReturnValue(agora + AUSENTE + 1);
  try {
    const x = await chamaGrupo(`/grupo/${ana.id}`, { token: bia.token }, 'GET');
    expect(x.lider).toBe(bia.pid);
    expect(x.membros.map((m: any) => m.aqui)).toEqual([false, true, false]);
    expect(await chamaGrupo(`/grupo/${ana.id}/jogo`, { token: ana.token, game: 'coup', match: 'z' })).toBe(403);
    const y = await chamaGrupo(`/grupo/${ana.id}/jogo`, { token: bia.token, game: 'coup', match: 'z', pids: `${bia.pid},${caio.pid}` });
    expect(y.jogo).toMatchObject({ n: 2, pids: [bia.pid, caio.pid] });
    expect(await chamaGrupo(`/grupo/${ana.id}/jogo`, { token: bia.token, game: 'coup', match: 'z', pids: '99' })).toBe(400);
  } finally { relogio.mockRestore(); }
});
it('grupo: só o líder tira os outros da próxima partida', async () => {
  const ana = await chamaGrupo('/grupo/criar', { nome: 'Ana' });
  const bia = await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Bia' });
  expect(await chamaGrupo(`/grupo/${ana.id}/olhar`, { token: bia.token, pid: String(ana.pid), sim: '1' })).toBe(403);
  expect((await chamaGrupo(`/grupo/${ana.id}/olhar`, { token: bia.token, sim: '1' })).membros[1].olha).toBe(true);
  expect((await chamaGrupo(`/grupo/${ana.id}/olhar`, { token: ana.token, pid: String(bia.pid), sim: '0' })).membros[1].olha).toBe(false);
});
it('sala avulsa vira um grupo só, e só para quem estava nela', async () => {
  const a = await chamaGrupo('/sala/m/grupo', { playerID: '0', credentials: 'abc' });
  expect(a.id).toBeTruthy();
  expect(await chamaGrupo('/sala/m/grupo', { playerID: '0', credentials: 'errada' })).toBe(403);
  expect(await chamaGrupo('/sala/nada/grupo', { playerID: '0', credentials: 'abc' })).toBe(403);
  expect((await chamaGrupo('/sala/m/grupo', {}, 'GET')).id).toBe(a.id);
});
