import { AccessToken } from 'livekit-server-sdk';
import type Router from '@koa/router';

// Env: LIVEKIT_URL (ws://host:7880), LIVEKIT_API_KEY, LIVEKIT_API_SECRET. Sem elas, voz fica desligada.
export function rotasVoz(router: Router<any, any>) {
  router.get('/voz/token', async (ctx) => {
    const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
    if (!url || !key || !secret) ctx.throw(503, 'LiveKit nao configurado');
    const q = (k: string) => String(ctx.query[k] ?? '').slice(0, 40);
    const sala = `${q('game')}-${q('match')}`;
    const at = new AccessToken(key, secret, { identity: `${sala}-${q('playerID')}`, name: q('nome') || `Jogador ${Number(q('playerID')) + 1}` });
    at.addGrant({ room: sala, roomJoin: true, canPublish: true, canSubscribe: true });
    ctx.body = { url, token: await at.toJwt() };
  });
}
