// Confere pelo DOM (sem prints) se algum elemento fixo cobre uma ação no celular.
// Rodar só quando pedido:  node tools/celular/conferir.mjs [jogo ...]
// Meio e fim de partida: gere os estados (ver estados.setup.ts) e passe ESTADOS=<pasta>. Pode rodar em paralelo.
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

const perfil = mkdtempSync(join(tmpdir(), 'celular-'));
const vite = await createServer({
  cacheDir: join(perfil, 'vite'), // processos em paralelo não podem dividir o cache
  // Tudo pré-otimizado: reotimizar no meio derruba a importação do tabuleiro.
  optimizeDeps: { entries: ['index.html', 'src/**/*.{ts,tsx}', '!src/**/*.test.*'] },
  configFile: false, root: raiz, logLevel: 'error', plugins: [react()],
  envDir: join(raiz, 'tools/celular'), // sem .env: o front não aponta para o site no ar
  resolve: { alias: [{ find: /^boardgame\.io\/multiplayer$/, replacement: join(raiz, 'tools/celular/local.js') }] },
  server: { port: 5199, host: '127.0.0.1' },
});
await vite.listen();
const base = vite.resolvedUrls.local[0];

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
function preparar(jogo, n, estado) {
  window.__n = n;
  window.__estado = estado;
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
function medir(dentro) {
  const nome = (e) => `${e.tagName.toLowerCase()}${e.classList.length ? `.${[...e.classList].join('.')}` : ''} "${(e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
  const visivel = (e) => { if (e.closest('[inert]')) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const todos = [...document.body.querySelectorAll('*')];
  const fixos = todos.filter((e) => { const s = getComputedStyle(e); return s.position === 'fixed' && s.pointerEvents !== 'none' && visivel(e); }).filter((e) => { const m = [...document.querySelectorAll('dialog[open]')].find((d) => d.matches(':modal')); return !m || m.contains(e); });
  const acoes = todos.filter((e) => (!dentro || e.closest(dentro)) && e.matches('button,a[href],input,select,textarea,[role=button]') && visivel(e));
  const fundo = (e) => { const r = e.getBoundingClientRect(); return r.width >= innerWidth - 1 && r.height >= innerHeight - 1 && e.firstElementChild; };
  const achados = new Set();
  for (let [a, b] of fixos.flatMap((x) => fixos.map((y) => [x, y]))) {
    if (a === b || a.contains(b) || b.contains(a) || !(a.compareDocumentPosition(b) & 4)) continue;
    const p = (fundo(a) || a).getBoundingClientRect(), q = (fundo(b) || b).getBoundingClientRect();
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
    if (fixo && fundo(fixo) && !fixo.contains(a)) continue; // atrás de uma tela modal: de propósito
    if (fixo) achados.add(`coberto: ${nome(a)} por ${nome(fixo)}`);
    // Bloco do fluxo passando por cima (cartas em leque aparecem aqui: conferir antes de mexer).
    else if (topo && !a.contains(topo) && !topo.contains(a) && topo.closest('label')?.control !== a) achados.add(`por baixo de outro: ${nome(a)} sob ${nome(topo)}`);
  }
  // Caixa menor que o conteúdo, sem recorte nem rolagem: o que sobra cai por cima do vizinho.
  for (const e of todos) {
    const s = getComputedStyle(e);
    if ((dentro && !e.closest(dentro)) || s.overflowY !== 'visible' || !e.clientHeight || !visivel(e) || e.closest('svg,[inert]')) continue;
    const { bottom: base, right } = e.getBoundingClientRect();
    const vaza = [...e.children].find((f) => !['absolute', 'fixed'].includes(getComputedStyle(f).position) && visivel(f) && (f.getBoundingClientRect().bottom > base + 16 || f.getBoundingClientRect().right > right + 8 || (f.scrollWidth > f.clientWidth + 8 && f.clientWidth > 0 && getComputedStyle(f).overflowX === 'visible' && f.matches('button'))));
    if (vaza) achados.add(`vaza da caixa: ${nome(vaza)} de ${nome(e)}`);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) achados.add(`a página anda para o lado (${document.documentElement.scrollWidth}px)`);
  return [...achados];
}

/** Roda na página: toca nas explicações e nas cartas e acusa jogada sem querer, janela que não cabe e carta secreta à mostra. */
async function tocar(medir) {
  const achados = new Set();
  let explicacoes = 0, toques = 0;
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const passo = () => window.__estadoAtual()?._stateID;
  const nome = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${(e.getAttribute('aria-label') || e.textContent || e.querySelector('img')?.alt || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
  const fechar = async () => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); await espera(30); };
  for (const e of document.querySelectorAll('button button, button dialog, a button, label .ampliar-carta, button .ampliar-carta')) achados.add(`controle dentro de controle: ${nome(e)} em ${nome(e.parentElement.closest('button,a,label'))}`);
  // Explicações: nunca jogam; abrem e fecham dentro da tela.
  const vistos = new Map();
  for (const e of document.querySelectorAll('.ampliar-carta, .ampliar-btn, main summary')) {
    const chave = nome(e);
    vistos.set(chave, (vistos.get(chave) ?? 0) + 1);
    if (vistos.get(chave) > 1 || vistos.size > 40 || !e.isConnected || !e.checkVisibility()) continue;
    explicacoes++;
    const antes = passo();
    e.click();
    await espera(60);
    if (passo() !== antes) achados.add(`explicação jogou: ${chave}`);
    if (e.tagName === 'SUMMARY') {
      for (const a of medir()) achados.add(`com "${chave}" aberto: ${a}`);
      e.click();
    } else {
      const d = document.querySelector('dialog[open]');
      if (!d) achados.add(`não abriu: ${chave}`);
      else {
        const r = d.getBoundingClientRect();
        if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) achados.add(`janela não cabe: ${chave}`);
        for (const a of medir('dialog[open]')) if (!a.startsWith('fixos')) achados.add(`na janela de ${chave}: ${a}`);
      }
      await fechar();
      if (passo() !== antes) achados.add(`fechar a explicação jogou: ${chave}`);
    }
    await espera(30);
  }
  // Duelo: carta virada não aparece no DOM nem abre janela.
  const G = window.__estadoAtual()?.G;
  for (const e of document.querySelectorAll('[class*=du-][class*=virada], .du-carta[data-virada], .bd-verso')) {
    const antes = passo();
    e.click();
    await espera(60);
    if (passo() !== antes) achados.add(`carta virada jogou: ${nome(e)}`);
    if (document.querySelector('dialog[open]')) { achados.add(`carta virada abriu janela: ${nome(e)}`); await fechar(); }
  }
  void G;
  // Toque nas cartas e botões da mesa: anota o que joga direto e mede a tela que aparece depois.
  const fixo = (e) => { for (let x = e; x; x = x.parentElement) if (getComputedStyle(x).position === 'fixed') return true; return false; };
  const tipos = new Map();
  const cartas = [...document.querySelectorAll('button')].filter((e) => {
    if (e.disabled || e.matches('.ampliar-btn, .ampliar-carta') || e.closest('dialog') || !e.checkVisibility() || fixo(e)) return false;
    const t = `${e.className}|${e.parentElement?.className}`;
    tipos.set(t, (tipos.get(t) ?? 0) + 1);
    return tipos.get(t) <= 2;
  });
  for (const e of cartas.slice(0, 10)) {
    if (!e.isConnected || e.disabled) continue;
    toques++;
    const antes = passo(), chave = nome(e);
    e.click();
    await espera(900);
    const jogou = passo() !== antes;
    if (jogou) achados.add(`1 toque já joga: ${chave}`);
    for (const a of medir(document.querySelector('dialog[open]') ? 'dialog[open]' : undefined)) achados.add(`depois de tocar em ${chave}: ${a}`);
    await fechar();
  }
  return { achados: [...achados], feito: `${explicacoes} explicações, ${toques} toques` };
}

const ESTADOS = process.env.ESTADOS;
let problemas = 0, script;
try {
  await cdp('Page.enable');
  for (const { id, mesas } of jogos) for (const n of mesas) {
    const arq = ESTADOS && join(ESTADOS, `${id}-${n}.json`);
    if (ESTADOS && !existsSync(arq)) { console.log(`${id} (${n}): sem estados gerados`); continue; }
    const pontos = arq ? Object.entries(JSON.parse(readFileSync(arq, 'utf8'))).filter(([, e]) => e) : [['início', null]];
    for (const [ponto, estado] of pontos) {
      if (script) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: script });
      ({ identifier: script } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(${preparar})(${JSON.stringify(id)},${n},${JSON.stringify(estado)})` }));
      for (const [i, [width, height]] of TELAS.entries()) {
        const onde = `${id} (${n}) ${ponto} ${width}x${height}`;
        await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
        await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
        // A mesa está pronta quando o chat (montado junto do tabuleiro) aparece; tenta duas vezes.
        let pronta = false;
        for (let vez = 0; vez < 2 && !pronta; vez++) {
          await cdp('Page.navigate', { url: 'about:blank' });
          await cdp('Page.navigate', { url: `${base}?game=${id}&match=teste` });
          for (let k = 0; k < 60 && !pronta; k++) { await pausa(200); pronta = await avaliar(`!!document.querySelector('[class*=chat]')`); }
        }
        if (!pronta) { console.log(`${onde}: a mesa não abriu (${await avaliar('document.body.innerText.slice(0,120)')})`); problemas++; continue; }
        await pausa(900);
        const achados = [];
        // Janela aberta (espera, resultado) cobre o resto de propósito: mede dentro dela, fecha e mede a mesa.
        if (await avaliar(`!!document.querySelector('dialog[open]')`)) achados.push(...(await avaliar(`(${medir})('dialog[open]')`)).filter((a) => !a.startsWith('fixos')).map((a) => `na janela inicial: ${a}`));
        await avaliar(`document.querySelectorAll('dialog[open]').forEach((d) => d.close())`);
        await pausa(100);
        achados.push(...await avaliar(`(${medir})()`));
        if (process.env.AJUDA) {
          await avaliar(`document.querySelector('.ajuda-btn')?.click()`);
          await pausa(600);
          await avaliar(`[...document.querySelectorAll('dialog[open] details')].forEach((d) => { d.open = true; })`);
          await pausa(900);
          await avaliar(`[...document.querySelectorAll('dialog[open] details')].forEach((d) => { d.open = true; })`);
          await pausa(300);
          const r = await avaliar(`(() => { const d = document.querySelector('dialog[open]'); if (!d) return null; const q = d.getBoundingClientRect(); return { itens: d.querySelectorAll('details li').length, fora: q.left < -1 || q.right > innerWidth + 1 || q.top < -1 || q.bottom > innerHeight + 1, lado: [d, ...d.querySelectorAll('*')].some((e) => e.scrollWidth > e.clientWidth + 2 && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.querySelector('details')) }; })()`);
          const a = r ? (await avaliar(`(${medir})('dialog[open]')`)).filter((x) => !x.startsWith('fixos')) : ['Como jogar não abriu'];
          if (r?.fora) a.push('janela do Como jogar não cabe');
          if (r?.lado) a.push('Como jogar rola para o lado');
          if (r && !r.itens) a.push('lista de cartas não apareceu');
          problemas += a.length;
          console.log(a.length ? `${onde} ajuda:\n  ${a.join('\n  ')}` : `${onde} ajuda: ok (${r.itens} cartas listadas)`);
          continue;
        }
        let feito = '';
        { const t = await avaliar(`(${tocar})(${medir})`); achados.push(...t.achados); feito = ` (${t.feito})`; }
        problemas += achados.length;
        console.log(achados.length ? `${onde}:\n  ${achados.join('\n  ')}` : `${onde}: ok${feito}`);
      }
    }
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
