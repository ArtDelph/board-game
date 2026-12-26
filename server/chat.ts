import type Router from '@koa/router';
import { corpoJson } from './corpo';

export interface Msg { id: number; de: number; txt: string; em: number }
export interface Mensagens {
  /** Mais novas primeiro a cortar, devolvidas em ordem de envio; `desde` = so as com id maior. */
  conversa(a: number, b: number, desde: number): Promise<Msg[]>;
  enviar(de: number, para: number, txt: string): Promise<Msg>;
  marcarLidas(de: number, para: number): Promise<void>;
  /** Quantas nao lidas de cada remetente. */
  novas(para: number): Promise<Record<number, number>>;
}
export const POR_VEZ = 60;
export const MAX_TXT = 500;

/** Conversas em memoria: testes, e reserva enquanto a tabela do Supabase nao existir. */
export function mensagensMemoria(agora = Date.now): Mensagens {
  const pares = new Map<string, (Msg & { para: number; lida: boolean })[]>();
  const par = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
  let id = agora();
  const limpo = ({ id, de, txt, em }: Msg): Msg => ({ id, de, txt, em });
  return {
    async conversa(a, b, desde) { return (pares.get(par(a, b)) ?? []).filter((m) => m.id > desde).slice(-POR_VEZ).map(limpo); },
    async enviar(de, para, txt) {
      const m = { id: ++id, de, para, txt, em: agora(), lida: false };
      pares.set(par(de, para), [...(pares.get(par(de, para)) ?? []), m].slice(-200));
      return limpo(m);
    },
    async marcarLidas(de, para) { for (const m of pares.get(par(de, para)) ?? []) if (m.de === de) m.lida = true; },
    async novas(para) {
      const n: Record<number, number> = {};
      for (const l of pares.values()) for (const m of l) if (m.para === para && !m.lida) n[m.de] = (n[m.de] ?? 0) + 1;
      return n;
    },
  };
}

type Deps = {
  usuario: (ctx: any) => Promise<{ id: number } | null>;
  amizades: (id: number) => Promise<{ amigos: number[]; pedidos: number }>;
  convites: (id: number) => { grupo: string; de: string }[];
  mensagens: Mensagens;
  agora?: () => number;
};
/** Sem sinal por este tempo = offline (o site avisa a cada 25 s; o navegador pode atrasar). */
export const ONLINE_MS = 75_000;

/** Quem esta online e conversa entre amigos. Presenca fica so em memoria e so amigos veem. */
export function rotasChat(router: Router<any, any>, { usuario, amizades, convites, mensagens, agora = Date.now }: Deps) {
  const vistos = new Map<number, { t: number; jogo: string }>();
  const envios = new Map<number, number[]>();
  setInterval(() => {
    const t = agora();
    for (const [id, v] of vistos) if (t - v.t > ONLINE_MS) vistos.delete(id);
    for (const [id, ts] of envios) {
      const rec = ts.filter((x) => t - x < 10_000);
      if (rec.length) envios.set(id, rec); else envios.delete(id);
    }
  }, 10 * 60_000).unref?.();
  const logado = async (ctx: any) => (await usuario(ctx)) ?? ctx.throw(401, 'Entre na sua conta');
  const amigo = async (ctx: any, u: { id: number }): Promise<number> => {
    const o = Number(ctx.params.id);
    if (!Number.isInteger(o) || !(await amizades(u.id)).amigos.includes(o)) ctx.throw(403, 'Só dá para conversar com amigos');
    return o;
  };

  // O site chama de tempos em tempos: diz que estou aqui e recebe o que mudou.
  router.post('/presenca', async (ctx) => {
    const u = await logado(ctx);
    if (ctx.query.oculto === '1') vistos.delete(u.id);
    else vistos.set(u.id, { t: agora(), jogo: /^[a-z0-9-]{1,40}$/.test(String(ctx.query.jogo)) ? String(ctx.query.jogo) : '' });
    const { amigos, pedidos } = await amizades(u.id);
    const novas = await mensagens.novas(u.id);
    const online: Record<number, string> = {};
    for (const a of amigos) { const v = vistos.get(a); if (v && agora() - v.t < ONLINE_MS) online[a] = v.jogo; }
    ctx.body = { online, pedidos, convites: convites(u.id), novas: Object.fromEntries(Object.entries(novas).filter(([de]) => amigos.includes(Number(de)))) };
  });

  // Abrir a conversa marca como lido o que o amigo mandou.
  router.get('/chat/:id', async (ctx) => {
    const u = await logado(ctx), o = await amigo(ctx, u);
    const desde = Number(ctx.query.desde);
    const msgs = await mensagens.conversa(u.id, o, Number.isSafeInteger(desde) && desde > 0 ? desde : 0);
    if (msgs.some((m) => m.de === o)) await mensagens.marcarLidas(o, u.id);
    ctx.set('Cache-Control', 'no-store');
    ctx.body = msgs;
  });
  router.post('/chat/:id', async (ctx) => {
    const u = await logado(ctx), o = await amigo(ctx, u);
    const b = await corpoJson(ctx, 5_000);
    const txt = typeof b.txt === 'string' ? b.txt.trim() : '';
    if (!txt) ctx.throw(400, 'Escreva uma mensagem');
    if (txt.length > MAX_TXT) ctx.throw(400, `Mensagem longa demais (até ${MAX_TXT} letras)`);
    const recentes = (envios.get(u.id) ?? []).filter((t) => agora() - t < 10_000);
    if (recentes.length >= 8) ctx.throw(429, 'Muitas mensagens seguidas. Espere um pouco.');
    envios.set(u.id, [...recentes, agora()]);
    ctx.body = await mensagens.enviar(u.id, o, txt);
  });
}
