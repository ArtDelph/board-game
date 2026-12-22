import type Router from '@koa/router';
import { sb, ok, lista } from './db';
import { usuarioDe } from './contas';

/** Chamado pelo storage quando ctx.gameover aparece. Idempotente por match_id (UNIQUE). */
export async function registrarFim(matchID: string, jogo: string, go: any, blefes?: Record<string, number>) {
  const vencedores = new Set<string>((go?.vencedores ?? (go?.winner !== undefined ? [go.winner] : [])).map(String));
  const empate = !!go?.draw;
  const p = await lista(
    sb.from('partida')
      .upsert({ jogo, match_id: matchID, fim: Date.now(), vencedor_assento: vencedores.size === 1 ? Number([...vencedores][0]) : null }, { onConflict: 'match_id', ignoreDuplicates: true })
      .select('id'),
  );
  if (!p.length) return; // ja registrada
  const lugares = await lista(sb.from('assento_usuario').select('assento, usuario_id').eq('match_id', matchID));
  if (!lugares.length) return;
  await ok(sb.from('partida_jogador').insert(lugares.map((l) => ({
    partida_id: p[0].id, usuario_id: l.usuario_id, assento: l.assento,
    resultado: empate ? 'empate' : vencedores.has(String(l.assento)) ? 'vitoria' : 'derrota',
  }))));
  const b = lugares.filter((l) => blefes?.[l.assento]).map((l) => ({ match_id: matchID, usuario_id: l.usuario_id, n: blefes![l.assento] }));
  // Falha branda: sem a migracao (server/migracao-social.sql) o historico continua funcionando.
  if (b.length) await ok(sb.from('blefe').upsert(b, { onConflict: 'match_id,usuario_id' })).catch((e) => console.error('[blefe]', e.message));
}

export function rotasHistorico(router: Router<any, any>, fetchMeta: (id: string) => any) {
  // Logado vincula o assento recem-ocupado a sua conta (confere credencial do assento).
  router.post('/conta/assento', async (ctx) => {
    const u = await usuarioDe(ctx);
    if (!u) { ctx.body = { ok: false }; return; }
    const { matchID, playerID, credentials } = ctx.query as Record<string, string>;
    const p = fetchMeta(matchID)?.players?.[Number(playerID)];
    if (!p || p.credentials !== credentials) ctx.throw(403, 'Credencial invalida');
    await ok(sb.from('assento_usuario').upsert({ match_id: matchID, assento: Number(playerID), usuario_id: u.id }));
    ctx.body = { ok: true };
  });

  router.get('/historico', async (ctx) => {
    const u = await usuarioDe(ctx);
    if (!u) return ctx.throw(401, 'Nao logado');
    const meus = await lista(sb.from('partida_jogador').select('partida_id, resultado').eq('usuario_id', u.id));
    const info = meus.length ? await lista(sb.from('partida').select('id, jogo, match_id, fim').in('id', meus.map((m) => m.partida_id))) : [];
    const porId = new Map(info.map((i) => [i.id, i]));
    const todas = meus.flatMap((m) => {
      const i = porId.get(m.partida_id);
      return i ? [{ jogo: i.jogo, matchID: i.match_id, fim: i.fim, resultado: m.resultado }] : [];
    });
    const partidas = [...todas].sort((a, b) => b.fim - a.fim).slice(0, 30);
    const cont = new Map<string, { jogo: string; resultado: string; n: number }>();
    for (const t of todas) {
      const k = `${t.jogo}|${t.resultado}`;
      cont.set(k, { jogo: t.jogo, resultado: t.resultado, n: (cont.get(k)?.n ?? 0) + 1 });
    }
    const stats = [...cont.values()];
    ctx.body = { partidas, stats };
  });
}
