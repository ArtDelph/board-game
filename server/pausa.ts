import type Router from '@koa/router';
import { corpoJson } from './corpo';

interface Salas { metadata(id: string): any; pausar(id: string, sim: boolean): number | null; max: number }

/** Pausa da sala: guarda a partida por ate 3 h sem jogadas (exige credenciais de um jogador da sala). */
export function rotasPausa(router: Router<any, any>, salas: Salas) {
  router.get('/partida/:id/pausa', (ctx) => {
    const md = salas.metadata(ctx.params.id);
    if (!md) ctx.throw(404, 'sala inexistente');
    ctx.set('Cache-Control', 'no-store');
    ctx.body = { pausadaEm: md.pausadaEm ?? null, expiraEm: md.pausadaEm ? md.pausadaEm + salas.max : null, max: salas.max };
  });
  router.post('/partida/:id/pausa', async (ctx) => {
    const md = salas.metadata(ctx.params.id);
    if (!md) ctx.throw(404, 'sala inexistente');
    const b = await corpoJson(ctx);
    const p = md.players?.[String(b.playerID)];
    if (!p || !p.credentials || p.credentials !== b.credentials) ctx.throw(403, 'sem permissao');
    const em = salas.pausar(ctx.params.id, !!b.pausar);
    ctx.body = { pausadaEm: em, expiraEm: em ? em + salas.max : null, max: salas.max };
  });
}
