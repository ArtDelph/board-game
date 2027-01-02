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
  /** Identifica o pedido de entrada: repetir (resposta perdida) devolve a mesma pessoa. */
  chave?: string;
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
  /** Partidas ja somadas ao placar (republicar uma delas nao conta de novo). */
  contadas?: string[];
  /** Credencial da cadeira reservada para cada pid na partida atual. Nunca sai em `publico`. */
  chaves?: Record<number, string>;
  /** Jogos que ja terminaram nesta noite. */
  jogados?: string[];
  /** Pids que o lider excluiu (pids nunca se repetem): o aparelho da pessoa se reconhece aqui. */
  expulsos?: number[];
  /** Grupo aberto por uma TV (modo festa): ultima consulta (ms). Vale mesmo sem ninguem dentro. */
  tv?: number;
  /** Ultima gravacao no banco (ms). */
  salvo?: number;
}
export const MAX_GRUPO = 12;
/** Sem dar sinal por este tempo a pessoa conta como ausente (abas escondidas consultam ate 1x por minuto). */
export const AUSENTE = 75_000;
/** Com o grupo cheio, quem sumiu ha este tempo cede a vaga. */
export const CEDE_VAGA = 5 * 60_000;
/** A presenca so vive na memoria: de tempos em tempos vai ao banco para o grupo nao expirar no reinicio. */
export const REGRAVA = 10 * 60_000;
/** Grupo sem ninguem por este tempo e apagado. */
const VALE = 6 * 3600_000;
const grupos = new Map<string, Grupo>();
const nomeLimpo = (s: unknown) => String(s ?? '').trim().slice(0, 20) || 'Jogador';
const aqui = (m: Membro) => Date.now() - m.visto < AUSENTE;
const publico = (g: Grupo) => ({ id: g.id, lider: g.lider, jogo: g.jogo && { ...g.jogo, acabou: g.lugares === null }, v: g.v, partidas: g.partidas, jogados: g.jogados ?? [], expulsos: g.expulsos ?? [], membros: g.membros.map((m) => ({ pid: m.pid, nome: m.nome, aqui: aqui(m), olha: !!m.olha, vitorias: g.vitorias[m.pid] ?? 0, votos: g.votos[m.pid] ?? [] })) });

/** Chat do grupo: so na memoria, fora do objeto `Grupo`, para nao ir ao banco. */
type Fala = { id: number; pid: number; nome: string; texto: string };
const conversas = new WeakMap<Grupo, Fala[]>();

export const grupoExiste = (id: string) => grupos.has(id);
export const membroDoGrupo = (id: string, pid: string, token: string) =>
  grupos.get(id)?.membros.some((m) => String(m.pid) === pid && m.token === token) ?? false;

/** Onde os grupos ficam guardados (null = apagar). */
type Guardar = (id: string, g: Grupo | null) => void;
/** Repoe os grupos salvos antes de o servidor abrir. */
export function reporGrupos(l: Grupo[]) {
  // Quem estava aqui ganha o prazo de novo: o reinicio nao tira a lideranca de ninguem.
  for (const g of l) if (g?.id && Array.isArray(g.membros) && g.membros.length) { for (const m of g.membros) m.visto = Date.now(); grupos.set(g.id, g); }
}

export function rotasGrupos(router: Router<any, any>, fimDe: (match: string) => unknown = () => undefined, guardar: Guardar = () => {},
  salaDe: (match: string) => { players: Record<string, { name?: string; credentials?: string }> } | undefined = () => undefined,
  gravarSala: (match: string, md: any) => void = () => {}) {
  const gravar = (g: Grupo) => { g.salvo = Date.now(); guardar(g.id, g); };
  const mudou = (g: Grupo) => { g.v++; gravar(g); };
  /** Lider ausente: passa para quem esta aqui ha mais tempo, para o grupo nao travar. */
  const cuidarLider = (g: Grupo) => {
    const l = g.membros.find((m) => m.pid === g.lider);
    if (l && aqui(l)) return;
    const novo = g.membros.find(aqui);
    if (novo) { g.lider = novo.pid; mudou(g); }
  };
  const limpar = () => { for (const g of [...grupos.values()]) if (g.membros.every((m) => Date.now() - m.visto > VALE) && Date.now() - (g.tv ?? 0) > VALE) { grupos.delete(g.id); guardar(g.id, null); } };
  setInterval(limpar, 10 * 60_000).unref();
  /** Soma a partida atual ao placar assim que ela termina (uma vez so). */
  const contar = (g: Grupo) => {
    if (!g.jogo || !g.lugares) return;
    const go = fimDe(g.jogo.match);
    if (go === undefined) return;
    for (const a of vencedoresDe(go)) { const pid = g.lugares[Number(a)]; if (pid !== undefined) g.vitorias[pid] = (g.vitorias[pid] ?? 0) + 1; }
    (g.contadas ??= []).push(g.jogo.match);
    if (!(g.jogados ??= []).includes(g.jogo.game)) g.jogados.push(g.jogo.game);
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
  const tirar = (g: Grupo, pid: number) => {
    g.membros = g.membros.filter((x) => x.pid !== pid);
    delete g.votos[pid];
  };
  const entrar = (g: Grupo, nome: string, chave = '') => {
    const ja = chave ? g.membros.find((m) => m.chave === chave) : undefined;
    if (ja) return { pid: ja.pid, token: ja.token };
    if (g.membros.length >= MAX_GRUPO) {
      // Sai quem sumiu ha mais tempo; as vitorias dele continuam guardadas.
      const some = g.membros.filter((m) => m.pid !== g.lider && Date.now() - m.visto > CEDE_VAGA).sort((a, b) => a.visto - b.visto)[0];
      if (!some) throw Object.assign(new Error('Grupo cheio'), { status: 400, expose: true });
      tirar(g, some.pid);
    }
    const m: Membro = { pid: g.prox++, nome, token: randomBytes(12).toString('hex'), visto: Date.now(), ...(chave ? { chave } : {}) };
    g.membros.push(m);
    mudou(g);
    return { pid: m.pid, token: m.token };
  };

  const criacoes = new Map<string, number[]>();
  const novoGrupo = () => {
    if (grupos.size >= 500) {
      const maisAntigo = [...grupos.values()].sort((a, b) => Math.max(...a.membros.map((m) => m.visto), 0) - Math.max(...b.membros.map((m) => m.visto), 0))[0];
      if (maisAntigo && maisAntigo.membros.every((m) => !aqui(m))) { grupos.delete(maisAntigo.id); guardar(maisAntigo.id, null); }
    }
    let id = '';
    do { id = randomBytes(4).toString('hex'); } while (grupos.has(id));
    const g: Grupo = { id, lider: 0, membros: [], jogo: null, prox: 0, v: 0, vitorias: {}, partidas: 0, lugares: null, votos: {} };
    grupos.set(g.id, g);
    return g;
  };
  router.post('/grupo/criar', (ctx) => {
    const ip = String(ctx.get('x-forwarded-for') || ctx.ip || '').split(',')[0].trim();
    if (ip && ip !== '127.0.0.1' && ip !== '::1') {
      const agora = Date.now(), rec = (criacoes.get(ip) ?? []).filter((t) => agora - t < 60_000);
      if (rec.length >= 15) ctx.throw(429, 'Muitos grupos criados. Aguarde um instante.');
      criacoes.set(ip, [...rec, agora]);
    }
    const g = novoGrupo();
    // A TV nao e membro: quem entrar primeiro (o primeiro a escanear o QR) e o lider.
    if (q(ctx, 'tv')) { g.tv = Date.now(); ctx.body = { id: g.id }; return; }
    ctx.body = { id: g.id, ...entrar(g, nomeLimpo(ctx.query.nome)) };
  });
  router.get('/grupo/:id', (ctx) => { const g = achar(ctx);
    if (g.tv) g.tv = Date.now();
    const m = g.membros.find((x) => x.token === q(ctx, 'token'));
    if (m) {
      m.visto = Date.now();
      if (Date.now() - (g.salvo ?? 0) > REGRAVA) gravar(g);
    }
    cuidarLider(g);
    contar(g);
    ctx.body = m ? { ...publico(g), conversa: conversas.get(g) ?? [] } : publico(g);
  });
  router.post('/grupo/:id/falar', (ctx) => {
    const g = achar(ctx);
    const m = eu(ctx, g);
    const texto = q(ctx, 'texto').trim().slice(0, 200);
    if (!texto) ctx.throw(400, 'Mensagem vazia');
    const l = conversas.get(g) ?? [];
    const minha = [...l].reverse().find((f) => f.pid === m.pid);
    if (minha && Date.now() - minha.id < 700) ctx.throw(429, 'Devagar: espere um instante');
    // O id e o horario (sempre crescente), para o aviso de nao lidas sobreviver a um reinicio.
    conversas.set(g, [...l, { id: Math.max(Date.now(), (l.at(-1)?.id ?? 0) + 1), pid: m.pid, nome: m.nome, texto }].slice(-40));
    ctx.body = { ok: true };
  });
  // Partida avulsa que quer trocar de jogo: vira grupo com quem estava na mesa. So entra quem tem lugar nela.
  const grupoDaSala = (match: string) => [...grupos.values()].find((g) => g.de === match);
  router.get('/sala/:match/grupo', (ctx) => {
    const g = grupoDaSala(ctx.params.match);
    // Sem o id: com ele qualquer um entraria por /grupo/:id/entrar. Quem tem cadeira o recebe no POST.
    ctx.body = { nomes: g?.membros.map((m) => m.nome) ?? [] };
  });
  router.post('/sala/:match/grupo', (ctx) => {
    const p = salaDe(ctx.params.match)?.players[q(ctx, 'playerID')];
    if (!p?.credentials || p.credentials !== q(ctx, 'credentials')) return ctx.throw(403, 'Voce nao esta nesta sala');
    let g = grupoDaSala(ctx.params.match);
    if (!g) { g = novoGrupo(); g.de = ctx.params.match; }
    ctx.body = { id: g.id, ...entrar(g, nomeLimpo(p.name), `sala:${q(ctx, 'playerID')}`) };
  });
  router.post('/grupo/:id/entrar', (ctx) => {
    const g = achar(ctx);
    // `sala:` e reservado a quem prova ter a cadeira.
    const chave = q(ctx, 'chave').slice(0, 40);
    ctx.body = entrar(g, nomeLimpo(ctx.query.nome), chave.startsWith('sala:') ? '' : chave);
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
  // Excluir do grupo. Nao e banimento (pelo link a pessoa volta) e a partida em andamento segue igual.
  router.post('/grupo/:id/excluir', (ctx) => {
    const g = achar(ctx);
    const m = souLider(ctx, g);
    const pid = Number(q(ctx, 'pid') || NaN);
    if (pid === m.pid || !g.membros.some((x) => x.pid === pid)) ctx.throw(400, 'Membro invalido');
    tirar(g, pid);
    (g.expulsos ??= []).push(pid);
    mudou(g);
    ctx.body = publico(g);
  });
  /** Poe o nome de cada um na sua cadeira: quem abrir o link da sala nao toma o lugar de quem esta chegando. */
  const reservar = (g: Grupo, match: string, pids: number[]) => {
    const chaves: Record<number, string> = {};
    const md = salaDe(match);
    if (!md) return chaves;
    pids.forEach((pid, i) => {
      const lugar = md.players[i];
      if (!lugar || lugar.name || lugar.credentials) return;
      lugar.name = g.membros.find((m) => m.pid === pid)!.nome;
      lugar.credentials = chaves[pid] = randomBytes(16).toString('hex');
    });
    gravarSala(match, md);
    return chaves;
  };
  router.post('/grupo/:id/cadeira', (ctx) => {
    const g = achar(ctx);
    const m = eu(ctx, g);
    const credentials = g.chaves?.[m.pid];
    if (!credentials || !g.jogo || g.jogo.match !== q(ctx, 'match')) return ctx.throw(404, 'Sem cadeira reservada');
    ctx.body = { playerID: String(g.jogo.pids.indexOf(m.pid)), credentials };
  });
  router.post('/grupo/:id/jogo', (ctx) => {
    const g = achar(ctx);
    souLider(ctx, g);
    contar(g);
    // Quem joga, na ordem das cadeiras (sem `pids` = todo mundo).
    const todos = g.membros.map((m) => m.pid);
    const pids = q(ctx, 'pids') ? [...new Set(q(ctx, 'pids').split(',').map(Number))] : todos;
    if (pids.some((p) => !todos.includes(p))) ctx.throw(400, 'Alguem saiu do grupo. Tente de novo.');
    const match = q(ctx, 'match');
    // Republicar a mesma mesa nao refaz a reserva das cadeiras.
    if (g.jogo?.match !== match) g.chaves = reservar(g, match, pids);
    g.lugares = g.contadas?.includes(match) ? null : pids;
    g.jogo = { game: q(ctx, 'game'), match, tema: q(ctx, 'tema') || 'funbox', n: pids.length, pids };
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
    g.jogo = null; g.lugares = null; g.chaves = {};
    mudou(g);
    ctx.body = publico(g);
  });
  router.post('/grupo/:id/sair', (ctx) => {
    const g = achar(ctx);
    const m = eu(ctx, g);
    tirar(g, m.pid);
    if (g.lider === m.pid && g.membros.length) g.lider = (g.membros.find(aqui) ?? g.membros[0]).pid;
    if (g.membros.length || g.tv) mudou(g); else { grupos.delete(g.id); guardar(g.id, null); }
    ctx.body = { ok: true };
  });
  /** Cadeira passada a outra pessoa: a reserva do dono antigo deixa de valer. */
  return (match: string, assento: number) => {
    for (const g of grupos.values()) {
      if (g.jogo?.match !== match) continue;
      const pid = g.jogo.pids[assento];
      if (pid !== undefined && g.chaves?.[pid]) { delete g.chaves[pid]; mudou(g); }
    }
  };
}
