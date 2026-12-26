import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import nodemailer from 'nodemailer';
import type Router from '@koa/router';
import { sb, ok } from './db';
import { corpoJson, imagemValida } from './corpo';

const scryptAsync = promisify(scrypt);
const hash = async (senha: string, salt = randomBytes(16).toString('hex')) =>
  `${salt}:${((await scryptAsync(senha, salt, 32)) as Buffer).toString('hex')}`;
const confere = async (senha: string, h: string) => {
  const [salt, k] = typeof h === 'string' ? h.split(':') : [];
  if (!salt || !k || !/^[0-9a-f]{64}$/i.test(k)) return false;
  const derivado = (await scryptAsync(senha, salt, 32)) as Buffer;
  return timingSafeEqual(Buffer.from(k, 'hex'), derivado);
};

/** Usuario logado a partir do header Authorization: Bearer <token>, ou null (convidado). Traz só id e nome nas rotas comuns. */
export async function usuarioDe(ctx: any): Promise<{ id: number; nome: string; avatar?: string | null; email?: string | null } | null> {
  const t = String(ctx.get('authorization')).replace(/^Bearer /, '');
  if (!t) return null;
  const s = await ok(sb.from('sessao').select('usuario_id, expira').eq('token', t).maybeSingle());
  if (!s || (s.expira && s.expira < Date.now())) return null;
  return await ok(sb.from('usuario').select('id, nome').eq('id', s.usuario_id).maybeSingle());
}

const ehDuplicado = (e: unknown) => /23505|duplicate key|unique/i.test(String((e as Error)?.message ?? e));

export function rotasContas(router: Router<any, any>) {
  const DIA = 86_400_000;
  let carteiro: ReturnType<typeof nodemailer.createTransport> | null = null;
  const tentativas = new Map<string, number[]>();
  const ipDe = (ctx: any) => String(ctx.get('x-forwarded-for') || ctx.ip || 'local').split(',')[0].trim();
  const limitar = (ctx: any, max: number, janelaMs = 60_000) => {
    const ip = ipDe(ctx), agora = Date.now();
    const rec = (tentativas.get(ip) ?? []).filter((t) => agora - t < janelaMs);
    if (rec.length >= max) ctx.throw(429, 'Muitas tentativas. Aguarde um minuto.');
    rec.push(agora);
    tentativas.set(ip, rec);
  };

  setInterval(() => {
    const agora = Date.now();
    for (const [ip, ts] of tentativas) {
      const vivos = ts.filter((t) => agora - t < 60_000);
      if (vivos.length) tentativas.set(ip, vivos); else tentativas.delete(ip);
    }
    ok(sb.from('sessao').delete().lt('expira', agora)).catch(() => {});
    ok(sb.from('reset_senha').delete().lt('expira', agora)).catch(() => {});
  }, 30 * 60_000).unref();

  // lembrar: sessao de 60 dias; senao 1 dia.
  const novaSessao = async (id: number, lembrar = true) => {
    const token = randomBytes(24).toString('hex');
    await ok(sb.from('sessao').insert({ token, usuario_id: id, criado_em: Date.now(), expira: Date.now() + (lembrar ? 60 : 1) * DIA }));
    return token;
  };
  const lembrarDe = (ctx: any, b?: Record<string, unknown>) => (b?.lembrar !== undefined ? Boolean(b.lembrar) : ctx.query.lembrar !== '0');
  const emailOk = (e: string) => /^[^\s@%_]+@[^\s@%_]+\.[^\s@%_]+$/.test(e) && e.length <= 120;
  const sha = (t: string) => createHash('sha256').update(t).digest('hex');

  async function enviarEmail(para: string, link: string) {
    const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
    if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
      console.log(process.env.ALLOWED_ORIGINS ? '[email nao configurado] redefinicao solicitada' : `[email nao configurado] link de redefinir senha para ${para}: ${link}`);
      return;
    }
    carteiro ??= nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } });
    await carteiro.sendMail({
      from: `Board Game <${GMAIL_USER}>`, to: para, subject: 'Redefinir sua senha',
      text: `Para criar uma nova senha, abra o link (vale 1 hora):\n${link}\n\nSe nao foi voce, ignore este e-mail.`,
    });
  }

  // Aceita senha no corpo JSON (suporta Unicode/emojis) com fallback para header x-senha.
  const cred = async (ctx: any) => {
    const b = ctx.is('json') || Number(ctx.get('content-length')) > 0 ? await corpoJson(ctx, 4_000) : {};
    const nome = String(b.nome ?? ctx.query.nome ?? '').trim().slice(0, 20);
    const senha = typeof b.senha === 'string' ? b.senha : String(ctx.get('x-senha'));
    if (nome.length < 2) ctx.throw(400, 'Nome muito curto');
    if (senha.length < 4 || senha.length > 200) ctx.throw(400, 'Senha invalida (min. 4)');
    return { nome, senha, b };
  };

  router.post('/conta/criar', async (ctx) => {
    limitar(ctx, 10);
    const { nome, senha, b } = await cred(ctx);
    if (await ok(sb.from('usuario').select('id').eq('nome_lc', nome.toLowerCase()).maybeSingle())) ctx.throw(409, 'Nome ja em uso');
    const email = String(b.email ?? ctx.query.email ?? '').trim().toLowerCase();
    if (!emailOk(email)) ctx.throw(400, 'E-mail invalido');
    if (await ok(sb.from('usuario').select('id').eq('email', email).maybeSingle())) ctx.throw(409, 'E-mail ja em uso');
    let r: { id: number } | null = null;
    try {
      r = await ok(sb.from('usuario').insert({ nome, nome_lc: nome.toLowerCase(), senha_hash: await hash(senha), email, criado_em: Date.now() }).select('id').single());
    } catch (e) {
      if (ehDuplicado(e)) ctx.throw(409, 'Nome ou e-mail ja em uso');
      throw e;
    }
    ctx.body = { id: r!.id, nome, token: await novaSessao(r!.id, lembrarDe(ctx, b)) };
  });

  router.post('/conta/entrar', async (ctx) => {
    limitar(ctx, 15);
    const { nome, senha, b } = await cred(ctx);
    const u = await ok(sb.from('usuario').select('id, nome, avatar, senha_hash').eq('nome_lc', nome.toLowerCase()).maybeSingle());
    if (!u || !(await confere(senha, u.senha_hash))) return ctx.throw(401, 'Nome ou senha incorretos');
    ctx.body = { id: u.id, nome: u.nome, avatar: u.avatar, token: await novaSessao(u.id, lembrarDe(ctx, b)) };
  });

  router.get('/conta/eu', async (ctx) => {
    const base = await usuarioDe(ctx);
    if (!base) return ctx.throw(401, 'Nao logado');
    const u = await ok(sb.from('usuario').select('id, nome, avatar, email').eq('id', base.id).maybeSingle());
    if (!u) return ctx.throw(401, 'Nao logado');
    ctx.body = u;
  });

  // Edita perfil: corpo JSON { nome?, email?, avatar? (data URL jpeg/png/webp <=80KB, ou '' p/ remover), senhaAtual?, senhaNova? }
  router.post('/conta/perfil', async (ctx) => {
    const u = await usuarioDe(ctx);
    if (!u) return ctx.throw(401, 'Nao logado');
    const b = await corpoJson(ctx, 120_000);
    const upd: Record<string, string | null> = {};
    if (typeof b.nome === 'string' && b.nome.trim() !== u.nome) {
      const nome = b.nome.trim().slice(0, 20);
      if (nome.length < 2) ctx.throw(400, 'Nome muito curto');
      const ex = await ok(sb.from('usuario').select('id').eq('nome_lc', nome.toLowerCase()).maybeSingle());
      if (ex && ex.id !== u.id) ctx.throw(409, 'Nome ja em uso');
      upd.nome = nome; upd.nome_lc = nome.toLowerCase();
    }
    if (typeof b.email === 'string') {
      const email = b.email.trim().toLowerCase();
      if (email) {
        if (!emailOk(email)) ctx.throw(400, 'E-mail invalido');
        const ex = await ok(sb.from('usuario').select('id').eq('email', email).maybeSingle());
        if (ex && ex.id !== u.id) ctx.throw(409, 'E-mail ja em uso');
      }
      upd.email = email || null;
    }
    if (typeof b.avatar === 'string') {
      if (b.avatar.length > 80_000) ctx.throw(413, 'Imagem grande demais');
      if (b.avatar && !imagemValida(b.avatar)) ctx.throw(400, 'Imagem invalida');
      upd.avatar = b.avatar || null;
    }
    if (b.senhaNova) {
      const nova = String(b.senhaNova);
      if (nova.length < 4 || nova.length > 200) ctx.throw(400, 'Senha invalida (min. 4)');
      const r = await ok(sb.from('usuario').select('senha_hash').eq('id', u.id).single());
      if (!(await confere(String(b.senhaAtual ?? ''), r!.senha_hash))) ctx.throw(401, 'Senha atual incorreta');
      upd.senha_hash = await hash(nova);
    }
    if (Object.keys(upd).length) {
      try { await ok(sb.from('usuario').update(upd).eq('id', u.id)); }
      catch (e) { if (ehDuplicado(e)) ctx.throw(409, 'Nome ou e-mail ja em uso'); throw e; }
    }
    const novo = await ok(sb.from('usuario').select('id, nome, avatar, email').eq('id', u.id).single());
    ctx.body = novo;
  });

  // Esqueci a senha: sempre responde ok (nao revela se o e-mail existe).
  router.post('/conta/esqueci', async (ctx) => {
    limitar(ctx, 6);
    const b = ctx.is('json') || Number(ctx.get('content-length')) > 0 ? await corpoJson(ctx, 2_000) : {};
    const email = String(b.email ?? ctx.query.email ?? '').trim().toLowerCase();
    ctx.body = { ok: true };
    if (!emailOk(email)) return;
    const u = await ok(sb.from('usuario').select('id, email').eq('email', email).maybeSingle());
    if (!u?.email) return;
    const token = randomBytes(24).toString('hex');
    await ok(sb.from('reset_senha').insert({ token_hash: sha(token), usuario_id: u.id, expira: Date.now() + 3_600_000 }));
    const base = (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '');
    enviarEmail(u.email, `${base}/?reset=${token}`).catch((e) => console.error('email falhou:', e.message));
  });

  router.post('/conta/redefinir', async (ctx) => {
    limitar(ctx, 10);
    const b = ctx.is('json') || Number(ctx.get('content-length')) > 0 ? await corpoJson(ctx, 4_000) : {};
    const senha = typeof b.senha === 'string' ? b.senha : String(ctx.get('x-senha'));
    if (senha.length < 4 || senha.length > 200) ctx.throw(400, 'Senha invalida (min. 4)');
    const h = sha(String(b.token ?? ctx.query.token ?? ''));
    const r = await ok(sb.from('reset_senha').select('usuario_id, expira').eq('token_hash', h).maybeSingle());
    if (!r || r.expira < Date.now()) return ctx.throw(400, 'Link invalido ou expirado');
    await ok(sb.from('usuario').update({ senha_hash: await hash(senha) }).eq('id', r.usuario_id));
    await ok(sb.from('reset_senha').delete().eq('token_hash', h));
    await ok(sb.from('sessao').delete().eq('usuario_id', r.usuario_id));
    ctx.body = { ok: true };
  });

  // Login com Google: front manda o ID token (GIS) no corpo JSON ou em x-credential.
  router.post('/conta/google', async (ctx) => {
    limitar(ctx, 15);
    const cid = process.env.GOOGLE_CLIENT_ID;
    if (!cid) ctx.throw(501, 'Login com Google nao configurado');
    const b = ctx.is('json') || Number(ctx.get('content-length')) > 0 ? await corpoJson(ctx, 8_000) : {};
    const idToken = typeof b.credential === 'string' ? b.credential : String(ctx.get('x-credential'));
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    const g: any = resp.ok ? await resp.json() : null;
    if (!g || g.aud !== cid || g.email_verified !== 'true') ctx.throw(401, 'Conta Google invalida');
    const email = String(g.email).trim().toLowerCase();
    const cols = 'id, nome, avatar';
    let u = await ok(sb.from('usuario').select(cols).eq('google_sub', g.sub).maybeSingle());
    if (!u) {
      u = await ok(sb.from('usuario').select(cols).eq('email', email).maybeSingle());
      if (u) await ok(sb.from('usuario').update({ google_sub: g.sub }).eq('id', u.id));
    }
    if (!u) {
      const nome = String(b.nome ?? ctx.query.nome ?? '').trim().slice(0, 20);
      if (!nome) { ctx.body = { precisaNome: true, sugestao: String(g.given_name ?? '').slice(0, 20) }; return; }
      if (nome.length < 2) ctx.throw(400, 'Nome muito curto');
      if (await ok(sb.from('usuario').select('id').eq('nome_lc', nome.toLowerCase()).maybeSingle())) ctx.throw(409, 'Nome ja em uso');
      u = (await ok(sb.from('usuario').insert({ nome, nome_lc: nome.toLowerCase(), senha_hash: await hash(randomBytes(16).toString('hex')), email, google_sub: g.sub, criado_em: Date.now() }).select(cols).single()))!;
    }
    ctx.body = { id: u.id, nome: u.nome, avatar: u.avatar, token: await novaSessao(u.id, lembrarDe(ctx, b)) };
  });

  router.post('/conta/sair', async (ctx) => {
    await ok(sb.from('sessao').delete().eq('token', String(ctx.get('authorization')).replace(/^Bearer /, '')));
    ctx.body = { ok: true };
  });
}
