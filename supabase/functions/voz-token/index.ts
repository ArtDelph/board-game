// Edge Function: gera token do LiveKit. Secrets: LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
// Deploy: npx supabase functions deploy voz-token --no-verify-jwt
import { AccessToken } from 'npm:livekit-server-sdk@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const url = Deno.env.get('LIVEKIT_URL'), key = Deno.env.get('LIVEKIT_API_KEY'), secret = Deno.env.get('LIVEKIT_API_SECRET');
  if (!url || !key || !secret) return json({ erro: 'LiveKit nao configurado' }, 503);
  const q = new URL(req.url).searchParams;
  const g = (k: string) => (q.get(k) ?? '').slice(0, 40);
  const sala = `${g('game')}-${g('match')}`;
  const at = new AccessToken(key, secret, { identity: `${sala}-${g('playerID')}`, name: g('nome') || `Jogador ${Number(g('playerID')) + 1}` });
  at.addGrant({ room: sala, roomJoin: true, canPublish: true, canSubscribe: true });
  return json({ url, token: await at.toJwt() });
});
