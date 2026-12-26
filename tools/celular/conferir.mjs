// Confere pelo DOM (sem prints) se algum elemento fixo cobre uma ação no celular.
// Rodar só quando pedido:  node tools/celular/conferir.mjs [jogo ...]
// Abre o front num Vite próprio, com partida local no navegador: não usa `npm run server` nem o banco.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('../..', import.meta.url));
const TELAS = [[360, 640], [375, 812], [812, 375]];
const chrome = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
if (!chrome) throw new Error('Chrome não encontrado: defina CHROME com o caminho.');

// Com as opções padrão da sala, estes não chegam ao máximo do catálogo.
const MAX_PADRAO = { 'exploding-kittens': 5, saboteur: 10 };

const jogos = readdirSync(join(raiz, 'games')).flatMap((id) => {
  const arq = join(raiz, 'games', id, 'meta.ts');
  if (!existsSync(arq)) return [];
  const s = readFileSync(arq, 'utf8');
  const min = Number(/minPlayers:\s*(\d+)/.exec(s)?.[1] ?? 2);
  const max = MAX_PADRAO[id] ?? Number(/maxPlayers:\s*(\d+)/.exec(s)?.[1] ?? min);
  // Pelo menos 4 quando o jogo aceita, e a mesa lotada.
  return [{ id, mesas: [...new Set([Math.min(max, Math.max(min, 4)), max])] }];
}).filter((j) => process.argv.length < 3 || process.argv.includes(j.id));

const vite = await createServer({
  configFile: false, root: raiz, logLevel: 'error', plugins: [react()],
  envDir: join(raiz, 'tools/celular'), // sem .env: o front não aponta para o site no ar
  resolve: { alias: [{ find: /^boardgame\.io\/multiplayer$/, replacement: join(raiz, 'tools/celular/local.js') }] },
  server: { port: 5199, host: '127.0.0.1' },
});
await vite.listen();
const base = vite.resolvedUrls.local[0];

const perfil = mkdtempSync(join(tmpdir(), 'celular-'));
const nav = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--mute-audio',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost', 'about:blank']);
const porta = await new Promise((ok, erro) => {
  let s = '';
  nav.stderr.on('data', (d) => { s += d; const m = /ws:\/\/127\.0\.0\.1:(\d+)\//.exec(s); if (m) ok(m[1]); });
  nav.on('exit', () => erro(new Error(s)));
});
const alvo = (await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((ok) => ws.addEventListener('open', ok, { once: true }));
let seq = 0;
const esperando = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); esperando.get(m.id)?.(m); esperando.delete(m.id); });
const cdp = (method, params = {}) => new Promise((ok, erro) => {
  const id = ++seq;
  esperando.set(id, (m) => (m.error ? erro(new Error(m.error.message)) : ok(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const avaliar = async (expression) => (await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Roda antes da página: credencial na sala, regras já vistas e a API de mentira. */
function preparar(jogo, n) {
  window.__n = n;
  localStorage.clear();
  localStorage.setItem(`bg:${jogo}:teste`, JSON.stringify({ playerID: '0', credentials: 'x', t: Date.now() }));
  const get = Storage.prototype.getItem;
  Storage.prototype.getItem = function (k) { return k === 'bg:regras' ? JSON.stringify([jogo]) : get.call(this, k); };
  const real = window.fetch.bind(window);
  window.fetch = (u, o) => {
    const url = new URL(u.url ?? u, location.href);
    if (url.origin === location.origin) return real(u, o);
    const sala = /\/games\/[^/]+\/teste$/.test(url.pathname);
    const corpo = sala ? { matchID: 'teste', players: Array.from({ length: n }, (_, id) => ({ id, name: `Jogador ${id + 1}` })) } : {};
    return Promise.resolve(new Response(JSON.stringify(corpo), { status: sala ? 200 : 404, headers: { 'content-type': 'application/json' } }));
  };
}

/** Roda na página: devolve a lista de problemas. */
function medir() {
  const nome = (e) => `${e.tagName.toLowerCase()}${e.classList.length ? `.${[...e.classList].join('.')}` : ''} "${(e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
  const visivel = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const todos = [...document.body.querySelectorAll('*')];
  const fixos = todos.filter((e) => { const s = getComputedStyle(e); return s.position === 'fixed' && s.pointerEvents !== 'none' && visivel(e); });
  const acoes = todos.filter((e) => e.matches('button,a[href],input,select,textarea,[role=button]') && visivel(e));
  const achados = new Set();
  for (const a of fixos) for (const b of fixos) {
    if (a === b || a.contains(b) || b.contains(a) || !(a.compareDocumentPosition(b) & 4)) continue;
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2) achados.add(`fixos se cruzam: ${nome(a)} x ${nome(b)}`);
  }
  // Rola cada ação para o meio: se ainda assim um fixo está por cima, não há como tocar.
  for (const a of acoes) {
    a.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = a.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) { achados.add(`fora da tela: ${nome(a)}`); continue; }
    const topo = document.elementFromPoint(x, y);
    const fixo = topo && !a.contains(topo) && fixos.find((f) => f.contains(topo) && !f.contains(a));
    if (fixo) achados.add(`coberto: ${nome(a)} por ${nome(fixo)}`);
    // Bloco do fluxo passando por cima (cartas em leque aparecem aqui: conferir antes de mexer).
    else if (topo && !a.contains(topo) && !topo.contains(a) && topo.closest('label')?.control !== a) achados.add(`por baixo de outro: ${nome(a)} sob ${nome(topo)}`);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) achados.add(`a página anda para o lado (${document.documentElement.scrollWidth}px)`);
  return [...achados];
}

let problemas = 0, script;
try {
  await cdp('Page.enable');
  for (const { id, mesas } of jogos) for (const n of mesas) for (const [width, height] of TELAS) {
    const onde = `${id} (${n}) ${width}x${height}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    if (script) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: script });
    ({ identifier: script } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(${preparar})(${JSON.stringify(id)},${n})` }));
    await cdp('Page.navigate', { url: 'about:blank' });
    await cdp('Page.navigate', { url: `${base}?game=${id}&match=teste` });
    // A mesa está pronta quando o chat (montado junto do tabuleiro) aparece.
    let pronta = false;
    for (let i = 0; i < 100 && !pronta; i++) { await pausa(200); pronta = await avaliar(`!!document.querySelector('[class*=chat]')`); }
    if (!pronta) { console.log(`${onde}: a mesa não abriu (${await avaliar('document.body.innerText.slice(0,120)')})`); problemas++; continue; }
    await pausa(1500);
    // A janela de espera cobre tudo de propósito; se sobrou aberta, sai antes de medir.
    await avaliar(`document.querySelectorAll('dialog[open]').forEach((d) => d.close())`);
    await pausa(100);
    const achados = await avaliar(`(${medir})()`);
    problemas += achados.length;
    console.log(achados.length ? `${onde}:\n  ${achados.join('\n  ')}` : `${onde}: ok`);
  }
} finally {
  ws.close();
  nav.kill();
  await vite.close();
  await pausa(500);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* o Chrome ainda segura o perfil */ }
}
console.log(`\n${problemas} problema(s).`);
process.exitCode = problemas ? 1 : 0;
