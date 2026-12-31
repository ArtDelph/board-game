import type Router from '@koa/router';
import { corpoJson } from './corpo';

interface Salas {
  metadata(id: string): any;
  desfazer(id: string, playerID: string): { state: unknown } | { erro: string };
  publicar(id: string, type: string, dado: unknown): void;
}

/** Desfaz a última jogada da sala (exige credenciais de quem a fez) e manda o estado a todos. */
export function rotasDesfazer(router: Router<any, any>, salas: Salas) {
  router.post('/partida/:id/desfazer', async (ctx) => {
    const id = ctx.params.id;
    const md = salas.metadata(id);
    if (!md) ctx.throw(404, 'sala inexistente');
    const b = await corpoJson(ctx);
    const p = md.players?.[String(b.playerID)];
    if (!p || !p.credentials || p.credentials !== b.credentials) ctx.throw(403, 'sem permissao');
    const r = salas.desfazer(id, String(b.playerID));
    if ('erro' in r) { ctx.body = r; return; }
    salas.publicar(id, 'update', r.state);
    salas.publicar(id, 'chat', { id: `desfazer-${Date.now()}`, sender: String(b.playerID), payload: '↩ desfiz minha última jogada' });
    ctx.body = {};
  });
}
