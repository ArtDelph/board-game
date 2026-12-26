import { randomBytes } from 'node:crypto';
import type Router from '@koa/router';
import { sb, ok, lista, porIds } from './db';
import { amizadesDe } from './amigos';
import { confronto, conquistasDe, type Feito } from './conquistas';
import { usuarioDe } from './contas';
import { corpoBytes, imagemValida } from './corpo';

const MAX_FOTOS = 40;
type Linha = { partida_id: number; usuario_id: number; resultado: string };

export function rotasSocial(router: Router<any, any>) {
  const logado = async (ctx: any) => (await usuarioDe(ctx)) ?? ctx.throw(401, 'Nao logado');

  // Imagem publica: so quem tem o id (aleatorio, 128 bits) consegue ver.
  router.get('/foto/:id', async (ctx) => {
    const r = await ok(sb.from('foto_turma').select('img').eq('id', ctx.params.id).maybeSingle());
    const m = r?.img.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    if (!m) return ctx.throw(404, 'Foto inexistente');
    ctx.set('Cache-Control', 'public, max-age=31536000, immutable');
    ctx.set('X-Content-Type-Options', 'nosniff');
    ctx.set('Content-Security-Policy', "default-src 'none'");
    ctx.type = m[1];
    ctx.body = Buffer.from(m[2], 'base64');
  });
  router.get('/fotos', async (ctx) => {
    const u = await logado(ctx);
    ctx.body = (await lista(sb.from('foto_turma').select('id').eq('usuario_id', u.id).order('criado_em'))).map((f) => f.id);
  });
  router.post('/fotos', async (ctx) => {
    const u = await logado(ctx);
    const raw = (await corpoBytes(ctx, 90_000)).toString('utf8');
    if (!imagemValida(raw)) ctx.throw(400, 'Imagem invalida');
    const tem = await lista(sb.from('foto_turma').select('id').eq('usuario_id', u.id));
    if (tem.length >= MAX_FOTOS) ctx.throw(409, `Limite de ${MAX_FOTOS} fotos`);
    const id = randomBytes(16).toString('hex');
    await ok(sb.from('foto_turma').insert({ id, usuario_id: u.id, img: raw, criado_em: Date.now() }));
    ctx.body = { id };
  });
  router.post('/fotos/apagar', async (ctx) => {
    const u = await logado(ctx);
    await ok(sb.from('foto_turma').delete().eq('id', String(ctx.query.id)).eq('usuario_id', u.id));
    ctx.body = { ok: true };
  });

  /** Historico e conquistas de uma pessoa e dos amigos dela. */
  async function pacote(id: number) {
    const { amigos } = await amizadesDe(id);
    const linhas: Linha[] = await porIds([id, ...amigos], (i) => sb.from('partida_jogador').select('partida_id, usuario_id, resultado').in('usuario_id', i).order('partida_id').order('usuario_id'));
    const ps = await porIds([...new Set(linhas.map((l) => l.partida_id))], (i) => sb.from('partida').select('id, jogo, fim').in('id', i).order('id'));
    const info = new Map(ps.map((p) => [p.id, p as { jogo: string; fim: number }]));
    const de = (q: number) => linhas.flatMap((l): Feito[] => { const p = info.get(l.partida_id); return p && l.usuario_id === q ? [{ partida: l.partida_id, jogo: p.jogo, fim: Number(p.fim), resultado: l.resultado }] : []; });
    const meus = de(id);
    // Maior vitima: amigo que mais perdeu em partidas que a pessoa venceu.
    const top = amigos.map((a) => [a, confronto(meus, de(a)).eu] as const).sort((a, b) => b[1] - a[1])[0];
    const bl = await lista(sb.from('blefe').select('n').eq('usuario_id', id)).catch(() => []);
    return { amigos, de, meus, top: top?.[1] ? top : undefined, conquistas: conquistasDe(meus, { blefes: bl.reduce((a, x) => a + x.n, 0), amigos: amigos.length, rival: top?.[1] ?? 0 }) };
  }

  // Ranking do mes entre amigos + conquistas (tudo calculado do historico, na hora).
  router.get('/ranking', async (ctx) => {
    const u = await logado(ctx);
    const { amigos, de, top, conquistas } = await pacote(u.id);
    const ids = [u.id, ...amigos];
    const us = await lista<any>(sb.from('usuario').select('id, nome, avatar').in('id', ids));
    const nomes = new Map(us.map((x) => [x.id, x.nome as string]));
    // O mes vira a meia-noite de Brasilia.
    const br = new Date(Date.now() - 3 * 3_600_000);
    const inicio = Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), 1, 3);
    const placar: Record<string, { nome: string; v: number; n: number }[]> = {};
    const geral: { id: number; nome: string; avatar: string | null; v: number; n: number }[] = [];
    for (const x of us) {
      const mes = de(x.id).filter((p) => p.fim >= inicio);
      if (!mes.length) continue;
      geral.push({ id: x.id, nome: x.nome, avatar: x.avatar, v: mes.filter((p) => p.resultado === 'vitoria').length, n: mes.length });
      for (const jogo of new Set(mes.map((p) => p.jogo))) {
        const j = mes.filter((p) => p.jogo === jogo);
        (placar[jogo] ??= []).push({ nome: x.nome, v: j.filter((p) => p.resultado === 'vitoria').length, n: j.length });
      }
    }
    const ordem = (a: { v: number; n: number }, b: { v: number; n: number }) => b.v - a.v || a.n - b.n;
    ctx.body = {
      conquistas,
      vitima: top ? { nome: nomes.get(top[0]) ?? '?', n: top[1] } : null,
      geral: geral.sort(ordem),
      placar: Object.entries(placar).map(([jogo, l]) => ({ jogo, linhas: l.sort(ordem) })),
    };
  });

  // Perfil de um amigo: numeros dele e o placar entre voces. So amigos veem; e-mail nunca sai daqui.
  router.get('/amigos/:id/perfil', async (ctx) => {
    const u = await logado(ctx), o = Number(ctx.params.id);
    if (!Number.isInteger(o) || !(await amizadesDe(u.id)).amigos.includes(o)) return ctx.throw(403, 'Vocês não são amigos');
    const p = await pacote(o);
    const jogos = new Map<string, number>();
    for (const x of p.meus) jogos.set(x.jogo, (jogos.get(x.jogo) ?? 0) + 1);
    ctx.body = {
      partidas: p.meus.length, vitorias: p.meus.filter((x) => x.resultado === 'vitoria').length,
      favorito: [...jogos].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      conquistas: { tem: p.conquistas.filter((c) => c.tem >= c.meta).length, total: p.conquistas.length },
      confronto: confronto(p.de(u.id), p.meus),
    };
  });
}
