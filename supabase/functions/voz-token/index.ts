// Edge Function: gera token do LiveKit. Secrets: LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET, ALLOWED_ORIGINS (opcional).
// Deploy: npx supabase functions deploy voz-token --no-verify-jwt
import { AccessToken } from 'npm:livekit-server-sdk@2';

const ID_OK = /^[a-zA-Z0-9_-]{1,40}$/;
const corsPara = (req: Request) => {
  const permitidas = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  const origem = req.headers.get('origin') ?? '';
  const allow = !permitidas.length ? '*' : permitidas.includes(origem) ? origem : permitidas[0];
  return { 'Access-Control-Allow-Origin': allow, 'Access-Control-Allow-Headers': 'content-type, authorization', Vary: 'Origin' };
};
const json = (req: Request, b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsPara(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsPara(req) });
  const permitidas = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  const origem = req.headers.get('origin') ?? '';
  if (permitidas.length && (!origem || !permitidas.includes(origem))) return json(req, { erro: 'Origem nao permitida' }, 403);
  const url = Deno.env.get('LIVEKIT_URL'), key = Deno.env.get('LIVEKIT_API_KEY'), secret = Deno.env.get('LIVEKIT_API_SECRET');
  if (!url || !key || !secret) return json(req, { erro: 'LiveKit nao configurado' }, 503);
  const q = new URL(req.url).searchParams;
  const g = (k: string) => (q.get(k) ?? '').slice(0, 40);
  const game = g('game'), match = g('match'), playerID = g('playerID');
  if (!ID_OK.test(game) || !ID_OK.test(match) || !ID_OK.test(playerID)) return json(req, { erro: 'Parametros invalidos' }, 400);
  const sala = `${game}-${match}`;
  const at = new AccessToken(key, secret, { identity: `${sala}-${playerID}`, name: g('nome') || `Jogador ${Number(playerID) + 1}` });
  at.addGrant({ room: sala, roomJoin: true, canPublish: true, canSubscribe: true });
  return json(req, { url, token: await at.toJwt() });
});
