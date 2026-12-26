import { AccessToken } from 'livekit-server-sdk';
import type Router from '@koa/router';

const ID_OK = /^[a-zA-Z0-9_-]{1,40}$/;

// Env: LIVEKIT_URL (ws://host:7880), LIVEKIT_API_KEY, LIVEKIT_API_SECRET. Sem elas, voz fica desligada.
export function rotasVoz(router: Router<any, any>, autorizar?: (game: string, match: string, playerID: string, token: string) => boolean) {
  const pedidos = new Map<string, number[]>();
  router.get('/voz/token', async (ctx) => {
    const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
    if (!url || !key || !secret) ctx.throw(503, 'LiveKit nao configurado');
    const ip = String(ctx.get('x-forwarded-for') || ctx.ip || 'local').split(',')[0].trim();
    const agora = Date.now(), rec = (pedidos.get(ip) ?? []).filter((t) => agora - t < 60_000);
    if (rec.length >= 25) ctx.throw(429, 'Muitos pedidos de voz');
    pedidos.set(ip, [...rec, agora]);

    const q = (k: string) => String(ctx.query[k] ?? '').slice(0, 40);
    const game = q('game'), match = q('match'), playerID = q('playerID'), cred = String(ctx.query.cred ?? '');
    if (!ID_OK.test(game) || !ID_OK.test(match) || !ID_OK.test(playerID)) ctx.throw(400, 'Parametros invalidos');
    if (autorizar && !autorizar(game, match, playerID, cred)) ctx.throw(403, 'Sem permissao para entrar na voz');
    const sala = `${game}-${match}`;
    const at = new AccessToken(key, secret, { identity: `${sala}-${playerID}`, name: q('nome') || `Jogador ${Number(playerID) + 1}` });
    at.addGrant({ room: sala, roomJoin: true, canPublish: true, canSubscribe: true });
    ctx.set('Cache-Control', 'no-store');
    ctx.body = { url, token: await at.toJwt() };
  });
}
