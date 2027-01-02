import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { rotasPausa } from './pausa';
import { AUSENTE, CEDE_VAGA, MAX_GRUPO, membroDoGrupo, rotasGrupos } from './grupos';
import { rotasErros, type ErroTela } from './erros';
import { imagemValida } from './corpo';
import { rotasVoz } from './voz';

const req = createRequire(import.meta.url);
const Koa = req('koa'), Router = req('@koa/router');
const md: any = { players: { 0: { credentials: 'abc' } } };
const erros: ErroTela[] = [];
const salas: Record<string, any> = { m: md };
const fins: Record<string, unknown> = {};
let srv: Server, url = '';

beforeAll(async () => {
  const app = new Koa(), r = new (Router.default ?? Router)();
  app.silent = true;
  rotasPausa(r, { metadata: (id) => (id === 'm' ? md : undefined), pausar: (_, sim) => (md.pausadaEm = sim ? 1000 : undefined) ?? null, max: 50 });
  rotasErros(r, async (e) => { erros.push(e); throw new Error('sem tabela'); });
  rotasGrupos(r, (m) => fins[m], undefined, (id) => salas[id]);
  rotasVoz(r, (game, match, playerID, cred) => {
    if (game === 'grupo') return membroDoGrupo(match, playerID, cred);
    const p = salas[match]?.players?.[playerID];
    return !!p?.credentials && p.credentials === cred;
  });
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
it('grupo: só o líder exclui alguém do grupo', async () => {
  const ana = await chamaGrupo('/grupo/criar', { nome: 'Ana' });
  const bia = await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Bia' });
  expect(await chamaGrupo(`/grupo/${ana.id}/excluir`, { token: bia.token, pid: String(ana.pid) })).toBe(403);
  expect(await chamaGrupo(`/grupo/${ana.id}/excluir`, { token: ana.token, pid: String(ana.pid) })).toBe(400);
  const x = await chamaGrupo(`/grupo/${ana.id}/excluir`, { token: ana.token, pid: String(bia.pid) });
  expect(x.membros.map((m: any) => m.pid)).toEqual([ana.pid]);
  expect(x.expulsos).toEqual([bia.pid]);
  expect(await chamaGrupo(`/grupo/${ana.id}/votar`, { token: bia.token, jogos: 'coup' })).toBe(403);
});
it('sala avulsa vira um grupo só, e só para quem estava nela', async () => {
  const a = await chamaGrupo('/sala/m/grupo', { playerID: '0', credentials: 'abc' });
  expect(a.id).toBeTruthy();
  expect(await chamaGrupo('/sala/m/grupo', { playerID: '0', credentials: 'errada' })).toBe(403);
  expect(await chamaGrupo('/sala/nada/grupo', { playerID: '0', credentials: 'abc' })).toBe(403);
  // A consulta não entrega o id: só quem prova ter a cadeira entra, e o segundo clique cai no mesmo grupo.
  expect(await chamaGrupo('/sala/m/grupo', {}, 'GET')).toEqual({ nomes: ['Jogador'] });
  md.players[1] = { name: 'Bia', credentials: 'def' };
  const b = await chamaGrupo('/sala/m/grupo', { playerID: '1', credentials: 'def' });
  expect([b.id, b.pid === a.pid]).toEqual([a.id, false]);
  expect((await chamaGrupo('/sala/m/grupo', {}, 'GET')).nomes).toEqual(['Jogador', 'Bia']);
});
it('grupo: a cadeira fica guardada para o membro, e a credencial não vaza', async () => {
  salas.r = { players: { 0: { id: 0 }, 1: { id: 1 } } };
  const ana = await chamaGrupo('/grupo/criar', { nome: 'Ana' });
  const bia = await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Bia' });
  const g = await chamaGrupo(`/grupo/${ana.id}/jogo`, { token: ana.token, game: 'coup', match: 'r' });
  expect([salas.r.players[0].name, salas.r.players[1].name]).toEqual(['Ana', 'Bia']);
  const c = await chamaGrupo(`/grupo/${ana.id}/cadeira`, { token: bia.token, match: 'r' });
  expect(c).toEqual({ playerID: '1', credentials: salas.r.players[1].credentials });
  expect(JSON.stringify(g)).not.toContain(c.credentials);
  expect(await chamaGrupo(`/grupo/${ana.id}/cadeira`, { token: bia.token, match: 'outra' })).toBe(404);
});
it('grupo: entrada repetida não duplica, e partida já somada não conta de novo', async () => {
  const ana = await chamaGrupo('/grupo/criar', { nome: 'Ana' });
  const bia = await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Bia', chave: 'k1' });
  expect(await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Bia', chave: 'k1' })).toEqual(bia);
  const sala = await chamaGrupo('/sala/m/grupo', { playerID: '0', credentials: 'abc' });
  expect(await chamaGrupo('/sala/m/grupo', { playerID: '0', credentials: 'abc' })).toEqual(sala);
  fins.p = { winner: '0' };
  for (let i = 0; i < 2; i++) {
    await chamaGrupo(`/grupo/${ana.id}/jogo`, { token: ana.token, game: 'coup', match: 'p' });
    const x = await chamaGrupo(`/grupo/${ana.id}`, {}, 'GET');
    expect([x.partidas, x.membros[0].vitorias, x.jogo.acabou]).toEqual([1, 1, true]);
  }
});
it('grupo cheio: quem sumiu há tempo cede a vaga', async () => {
  const ana = await chamaGrupo('/grupo/criar', { nome: 'Ana' });
  for (let i = 1; i < MAX_GRUPO; i++) await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: `P${i}` });
  expect(await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Novo' })).toBe(400);
  const relogio = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + CEDE_VAGA + 1);
  try {
    expect((await chamaGrupo(`/grupo/${ana.id}/entrar`, { nome: 'Novo' })).token).toBeTruthy();
    expect((await chamaGrupo(`/grupo/${ana.id}`, {}, 'GET')).membros).toHaveLength(MAX_GRUPO);
  } finally { relogio.mockRestore(); }
});
it('grupo: chat só para membros e jogos da noite marcados', async () => {
  const ana = await chamaGrupo('/grupo/criar', { nome: 'Ana' });
  expect(await chamaGrupo(`/grupo/${ana.id}/falar`, { token: 'x', texto: 'oi' })).toBe(403);
  await chamaGrupo(`/grupo/${ana.id}/falar`, { token: ana.token, texto: 'oi' });
  expect(await chamaGrupo(`/grupo/${ana.id}/falar`, { token: ana.token, texto: 'de novo' })).toBe(429);
  expect((await chamaGrupo(`/grupo/${ana.id}`, { token: ana.token }, 'GET')).conversa).toMatchObject([{ nome: 'Ana', texto: 'oi' }]);
  expect(await chamaGrupo(`/grupo/${ana.id}`, {}, 'GET')).not.toHaveProperty('conversa');
  await chamaGrupo(`/grupo/${ana.id}/jogo`, { token: ana.token, game: 'sueca', match: 'j' });
  fins.j = { winner: '0' };
  expect((await chamaGrupo(`/grupo/${ana.id}`, {}, 'GET')).jogados).toEqual(['sueca']);
});
it('segurança: valida assinatura real de imagens e bloqueia token de voz sem credencial', async () => {
  const pngOk = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]).toString('base64')}`;
  const htmlFalso = `data:image/png;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}`;
  expect(imagemValida(pngOk)).toBe(true);
  expect(imagemValida(htmlFalso)).toBe(false);

  const prev = { u: process.env.LIVEKIT_URL, k: process.env.LIVEKIT_API_KEY, s: process.env.LIVEKIT_API_SECRET };
  process.env.LIVEKIT_URL = 'wss://exemplo.livekit.cloud';
  process.env.LIVEKIT_API_KEY = 'devkey';
  process.env.LIVEKIT_API_SECRET = 'secret-de-teste-com-pelo-menos-32-bytes';
  try {
    expect((await fetch(`${url}/voz/token?game=coup&match=m&playerID=0`)).status).toBe(403);
    expect((await fetch(`${url}/voz/token?game=&match=&playerID=`)).status).toBe(400);
    expect((await fetch(`${url}/voz/token?game=coup&match=m&playerID=0&cred=abc`)).status).toBe(200);
  } finally {
    if (prev.u === undefined) delete process.env.LIVEKIT_URL; else process.env.LIVEKIT_URL = prev.u;
    if (prev.k === undefined) delete process.env.LIVEKIT_API_KEY; else process.env.LIVEKIT_API_KEY = prev.k;
    if (prev.s === undefined) delete process.env.LIVEKIT_API_SECRET; else process.env.LIVEKIT_API_SECRET = prev.s;
  }
});
