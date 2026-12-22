import { randomBytes } from 'node:crypto';
import type Router from '@koa/router';
import { sb, ok, lista } from './db';
import { usuarioDe } from './contas';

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
    ctx.type = m[1];
    ctx.body = Buffer.from(m[2], 'base64');
  });
  router.get('/fotos', async (ctx) => {
    const u = await logado(ctx);
    ctx.body = (await lista(sb.from('foto_turma').select('id').eq('usuario_id', u.id).order('criado_em'))).map((f) => f.id);
  });
  router.post('/fotos', async (ctx) => {
    const u = await logado(ctx);
    let raw = '';
    for await (const c of ctx.req) { raw += c; if (raw.length > 90_000) ctx.throw(413, 'Imagem grande demais'); }
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw)) ctx.throw(400, 'Imagem invalida');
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

  // Ranking do mes entre amigos + conquistas (tudo calculado do historico, na hora).
  router.get('/ranking', async (ctx) => {
    const u = await logado(ctx);
    const am = await lista(sb.from('amizade').select('a_id, b_id').eq('status', 'aceita').or(`a_id.eq.${u.id},b_id.eq.${u.id}`));
    const ids: number[] = [u.id, ...am.map((x) => (x.a_id === u.id ? x.b_id : x.a_id))];
    const nomes = new Map((await lista(sb.from('usuario').select('id, nome').in('id', ids))).map((x) => [x.id, x.nome as string]));
    const linhas: Linha[] = await lista(sb.from('partida_jogador').select('partida_id, usuario_id, resultado').in('usuario_id', ids));
    const minhas = linhas.filter((l) => l.usuario_id === u.id);
    const ps = linhas.length ? await lista(sb.from('partida').select('id, jogo, fim').in('id', [...new Set(linhas.map((l) => l.partida_id))])) : [];
    const info = new Map(ps.map((p) => [p.id, p as { jogo: string; fim: number }]));

    const agora = new Date();
    const inicio = Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1);
    const placar: Record<string, Record<number, { nome: string; v: number; n: number }>> = {};
    for (const l of linhas) {
      const p = info.get(l.partida_id);
      if (!p || p.fim < inicio) continue;
      const jogo = (placar[p.jogo] ??= {});
      const q = (jogo[l.usuario_id] ??= { nome: nomes.get(l.usuario_id) ?? '?', v: 0, n: 0 });
      q.n++;
      if (l.resultado === 'vitoria') q.v++;
    }

    // Maior vitima: amigo que mais perdeu em partidas que voce venceu.
    const venci = new Set(minhas.filter((l) => l.resultado === 'vitoria').map((l) => l.partida_id));
    const vit = new Map<number, number>();
    for (const l of linhas) if (l.usuario_id !== u.id && l.resultado === 'derrota' && venci.has(l.partida_id)) vit.set(l.usuario_id, (vit.get(l.usuario_id) ?? 0) + 1);
    const top = [...vit].sort((a, b) => b[1] - a[1])[0];

    const ordem = minhas.flatMap((l) => (info.get(l.partida_id) ? [{ ...l, ...info.get(l.partida_id)! }] : [])).sort((a, b) => a.fim - b.fim);
    let seq = 0, melhorSeq = 0;
    for (const p of ordem) { seq = p.resultado === 'vitoria' ? seq + 1 : 0; melhorSeq = Math.max(melhorSeq, seq); }
    const jogos = new Set(ordem.map((p) => p.jogo)).size;
    const bl = await lista(sb.from('blefe').select('n').eq('usuario_id', u.id)).catch(() => []);
    const blefes = bl.reduce((a, x) => a + x.n, 0);
    const c = (titulo: string, desc: string, tem: number, meta: number) => ({ titulo, desc, tem: Math.min(tem, meta), meta });
    const conquistas = [
      c('Estreia', 'Termine a primeira partida', ordem.length, 1),
      c('Da casa', 'Termine 50 partidas', ordem.length, 50),
      c('Primeira vitória', 'Vença uma partida', venci.size, 1),
      c('Colecionador', 'Vença 25 partidas', venci.size, 25),
      c('Imparável', 'Vença 5 seguidas', melhorSeq, 5),
      c('Curioso', 'Jogue 5 jogos diferentes', jogos, 5),
      c('Enciclopédia', 'Jogue 15 jogos diferentes', jogos, 15),
      c('Cara de paisagem', 'Coup: 10 blefes que ninguém contestou', blefes, 10),
      c('Mentiroso profissional', 'Coup: 50 blefes que ninguém contestou', blefes, 50),
    ];
    ctx.body = {
      conquistas,
      vitima: top ? { nome: nomes.get(top[0]) ?? '?', n: top[1] } : null,
      placar: Object.entries(placar).map(([jogo, q]) => ({ jogo, linhas: Object.values(q).sort((a, b) => b.v - a.v || a.n - b.n) })),
    };
  });
}
