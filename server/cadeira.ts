import { randomBytes } from 'node:crypto';
import type Router from '@koa/router';
import { corpoJson } from './corpo';

/** Tempo fora antes de a cadeira poder ser passada (tela bloqueada ou troca de app não contam). */
export const FORA_MIN = 60_000;
/** Validade dos "sim" e do link de uso único. */
export const PEDIDO_MAX = 10 * 60_000;

export interface Cadeiras {
  metadata(id: string): any;
  gravar(id: string, md: any): void;
  acabou(id: string): boolean;
  /** Quando o assento ficou sem conexão (ms). */
  caiuEm(id: string, assento: string): number;
  usuario(ctx: any): Promise<{ id: number } | null>;
  assentosDe(id: string, usuario: number): Promise<number[]>;
  /** Desfaz o vínculo conta-assento: sem isso o antigo dono recuperaria a cadeira. */
  soltar(id: string, assento: number): Promise<void>;
  publicar(id: string, type: string, dado: unknown): void;
  /** Limpa o que ainda pertence ao dono antigo (desfazer, cadeira do grupo). */
  trocada(id: string, assento: number): void;
}

type Pedido = { aceitos: Set<string>; token?: string; ate: number };

/** Cadeira da partida: recuperar pela conta e passar a de quem caiu, com o "sim" de todos os presentes. */
export function rotasCadeira(router: Router<any, any>, s: Cadeiras, agora: () => number = Date.now) {
  const pedidos = new Map<string, Pedido>();
  const sala = (ctx: any) => s.metadata(ctx.params.id) ?? ctx.throw(404, 'sala inexistente');
  const confere = (md: any, b: Record<string, unknown>) => {
    const p = md.players?.[String(b.playerID)];
    return !!p?.credentials && p.credentials === b.credentials;
  };
  const nova = () => randomBytes(16).toString('hex');

  router.post('/partida/:id/cadeira/recuperar', async (ctx) => {
    const md = sala(ctx);
    const u = await s.usuario(ctx);
    if (!u) return ctx.throw(401, 'Nao logado');
    const assento = (await s.assentosDe(ctx.params.id, u.id)).find((a) => md.players?.[a]?.credentials);
    ctx.body = assento === undefined ? {} : { playerID: String(assento), credentials: md.players[assento].credentials };
  });

  // Estado das cadeiras para quem está na mesa; com `alvo`, registra o "sim" de quem chama.
  router.post('/partida/:id/cadeira', async (ctx) => {
    const md = sala(ctx);
    const id = ctx.params.id;
    const b = await corpoJson(ctx);
    // Credencial velha (cadeira passada): responde sem erro, para a tela avisar o antigo dono.
    if (!confere(md, b)) { ctx.body = { ok: false }; return; }
    const eu = String(b.playerID);
    const t = agora();
    const players: [string, any][] = Object.entries(md.players ?? {});
    const presentes = players.filter(([, p]) => p.name && p.isConnected !== false).map(([i]) => i);
    const caidos = [];
    for (const [i, p] of players) {
      const chave = `${id}:${i}`;
      if (!p.name || p.isConnected !== false || i === eu || s.acabou(id) || t - s.caiuEm(id, i) < FORA_MIN) {
        if (p.isConnected !== false) pedidos.delete(chave);
        continue;
      }
      let ped = pedidos.get(chave);
      if (ped && ped.ate < t) { pedidos.delete(chave); ped = undefined; }
      if (String(b.alvo) === i) {
        if (!ped) pedidos.set(chave, (ped = { aceitos: new Set(), ate: t + PEDIDO_MAX }));
        ped.aceitos.add(eu);
      }
      const aprovam = presentes.filter((x) => x !== i);
      const faltam = aprovam.filter((x) => !ped?.aceitos.has(x)).length;
      if (ped && !faltam && aprovam.length) ped.token ??= nova();
      // O link só sai para quem disse "sim".
      const aceitei = !!ped?.aceitos.has(eu);
      caidos.push({ id: i, nome: String(p.name), aceitei, faltam, ...(aceitei && ped?.token ? { token: ped.token } : {}) });
    }
    ctx.body = { ok: true, caidos };
  });

  router.post('/partida/:id/cadeira/assumir', async (ctx) => {
    const md = sala(ctx);
    const id = ctx.params.id;
    const b = await corpoJson(ctx);
    const token = String(b.token ?? '');
    const achado = [...pedidos].find(([k, p]) => k.startsWith(`${id}:`) && !!token && p.token === token && p.ate >= agora());
    const alvo = achado?.[0].slice(id.length + 1) ?? '';
    const lugar = md.players?.[alvo];
    if (!lugar || lugar.isConnected !== false || s.acabou(id)) return ctx.throw(410, 'Este link não vale mais. Peça outro a quem está na mesa.');
    const nome = String(b.nome ?? '').trim().slice(0, 20) || `Jogador ${Number(alvo) + 1}`;
    pedidos.delete(achado![0]); // uso único, antes de qualquer espera
    await s.soltar(id, Number(alvo));
    const antes = String(lugar.name);
    lugar.name = nome;
    lugar.credentials = nova();
    delete lugar.data;
    s.gravar(id, md);
    s.trocada(id, Number(alvo));
    s.publicar(id, 'chat', { id: `cadeira-${agora()}`, sender: alvo, payload: `🪑 ${nome} assumiu a cadeira de ${antes}` });
    ctx.body = { playerID: alvo, credentials: lugar.credentials };
  });
}
