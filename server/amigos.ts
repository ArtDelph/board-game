import type Router from '@koa/router';
import { sb, ok, lista } from './db';
import { usuarioDe } from './contas';
import { grupoExiste } from './grupos';

// Convites de grupo em memoria (o proprio grupo tambem e em memoria): usuario_id -> convites.
const convites = new Map<number, { grupo: string; de: string; t: number }[]>();
const VALE = 30 * 60_000;

const convitesDe = (id: number) => {
  const meus = (convites.get(id) ?? []).filter((c) => Date.now() - c.t < VALE && grupoExiste(c.grupo));
  if (meus.length) convites.set(id, meus); else convites.delete(id);
  return meus;
};
/** Ids dos amigos e quantos pedidos esperam resposta. */
const amizadesDe = async (id: number) => {
  const l = await lista<any>(sb.from('amizade').select('a_id, b_id, status').or(`a_id.eq.${id},b_id.eq.${id}`));
  return { amigos: l.filter((x) => x.status === 'aceita').map((x): number => (x.a_id === id ? x.b_id : x.a_id)), pedidos: l.filter((x) => x.status === 'pendente' && x.b_id === id).length };
};
export { amizadesDe, convitesDe };

/** Amizade: linha (a_id = quem pediu, b_id = quem recebeu), status pendente|aceita. */
export function rotasAmigos(router: Router<any, any>) {
  const logado = async (ctx: any) => (await usuarioDe(ctx)) ?? ctx.throw(401, 'Nao logado');
  const idAlvo = (ctx: any) => {
    const o = Number(ctx.query.id);
    if (!Number.isInteger(o) || o <= 0) ctx.throw(400, 'ID invalido');
    return o;
  };
  setInterval(() => { for (const id of [...convites.keys()]) convitesDe(id); }, 15 * 60_000).unref?.();

  router.get('/amigos', async (ctx) => {
    const u = await logado(ctx);
    const l = await lista(sb.from('amizade').select('a_id, b_id, status').or(`a_id.eq.${u.id},b_id.eq.${u.id}`));
    const ids = [...new Set(l.flatMap((x) => [x.a_id, x.b_id]))].filter((i) => i !== u.id);
    const us = ids.length ? await lista(sb.from('usuario').select('id, nome, avatar').in('id', ids)) : [];
    const por = new Map(us.map((x) => [x.id, x]));
    const de = (x: any) => por.get(x.a_id === u.id ? x.b_id : x.a_id);
    const sai = (x: any) => ({ id: de(x)?.id, nome: de(x)?.nome, avatar: de(x)?.avatar });
    ctx.body = {
      convites: convitesDe(u.id),
      amigos: l.filter((x) => x.status === 'aceita' && de(x)).map(sai),
      recebidos: l.filter((x) => x.status === 'pendente' && x.b_id === u.id && de(x)).map(sai),
      enviados: l.filter((x) => x.status === 'pendente' && x.a_id === u.id && de(x)).map(sai),
    };
  });

  // Pedir amizade pelo nome. Se o outro ja tinha pedido a mim, aceita direto.
  router.post('/amigos/pedir', async (ctx) => {
    const u = await logado(ctx);
    const nome = String(ctx.query.nome ?? '').trim().toLowerCase();
    const o = await ok(sb.from('usuario').select('id').eq('nome_lc', nome).maybeSingle());
    if (!o) return ctx.throw(404, 'Jogador nao encontrado');
    if (o.id === u.id) ctx.throw(400, 'Voce nao pode se adicionar');
    const ex = await lista(sb.from('amizade').select('a_id, b_id, status').or(`and(a_id.eq.${u.id},b_id.eq.${o.id}),and(a_id.eq.${o.id},b_id.eq.${u.id})`));
    if (ex[0]?.status === 'aceita') ctx.throw(409, 'Já são amigos');
    if (ex[0]) {
      if (ex[0].a_id === u.id) ctx.throw(409, 'Pedido já enviado');
      await ok(sb.from('amizade').update({ status: 'aceita' }).eq('a_id', o.id).eq('b_id', u.id));
    } else {
      await ok(sb.from('amizade').insert({ a_id: u.id, b_id: o.id, status: 'pendente', criado_em: Date.now() }));
    }
    ctx.body = { ok: true };
  });

  router.post('/amigos/aceitar', async (ctx) => {
    const u = await logado(ctx), o = idAlvo(ctx);
    await ok(sb.from('amizade').update({ status: 'aceita' }).eq('a_id', o).eq('b_id', u.id).eq('status', 'pendente'));
    ctx.body = { ok: true };
  });

  // Convida um amigo para um grupo existente.
  router.post('/amigos/convidar', async (ctx) => {
    const u = await logado(ctx), o = idAlvo(ctx);
    const grupo = String(ctx.query.grupo ?? '');
    if (!grupoExiste(grupo)) return ctx.throw(404, 'Grupo nao encontrado');
    const f = await lista(sb.from('amizade').select('a_id').eq('status', 'aceita').or(`and(a_id.eq.${u.id},b_id.eq.${o}),and(a_id.eq.${o},b_id.eq.${u.id})`));
    if (!f.length) return ctx.throw(403, 'Nao sao amigos');
    const l = (convites.get(o) ?? []).filter((c) => c.grupo !== grupo);
    convites.set(o, [...l, { grupo, de: u.nome, t: Date.now() }]);
    ctx.body = { ok: true };
  });
  router.post('/amigos/dispensar', async (ctx) => {
    const u = await logado(ctx);
    const l = (convites.get(u.id) ?? []).filter((c) => c.grupo !== String(ctx.query.grupo));
    if (l.length) convites.set(u.id, l); else convites.delete(u.id);
    ctx.body = { ok: true };
  });

  // Remove amigo, recusa pedido recebido ou cancela pedido enviado.
  router.post('/amigos/remover', async (ctx) => {
    const u = await logado(ctx), o = idAlvo(ctx);
    await ok(sb.from('amizade').delete().or(`and(a_id.eq.${u.id},b_id.eq.${o}),and(a_id.eq.${o},b_id.eq.${u.id})`));
    ctx.body = { ok: true };
  });
}
