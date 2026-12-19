import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import type Router from '@koa/router';
import { sb, ok } from './db';

const hash = (senha: string, salt = randomBytes(16).toString('hex')) => `${salt}:${scryptSync(senha, salt, 32).toString('hex')}`;
const confere = (senha: string, h: string) => {
  const [salt, k] = h.split(':');
  return timingSafeEqual(Buffer.from(k, 'hex'), scryptSync(senha, salt, 32));
};

/** Usuario logado a partir do header Authorization: Bearer <token>, ou null (convidado). */
export async function usuarioDe(ctx: any): Promise<{ id: number; nome: string; avatar?: string | null; email?: string | null } | null> {
  const t = String(ctx.get('authorization')).replace(/^Bearer /, '');
  if (!t) return null;
  const s = await ok(sb.from('sessao').select('usuario_id, expira').eq('token', t).maybeSingle());
  if (!s || (s.expira && s.expira < Date.now())) return null;
  return await ok(sb.from('usuario').select('id, nome, avatar, email').eq('id', s.usuario_id).maybeSingle());
}

export function rotasContas(router: Router<any, any>) {
  const DIA = 86_400_000;
  // lembrar: sessao de 60 dias; senao 1 dia.
  const novaSessao = async (id: number, lembrar = true) => {
    const token = randomBytes(24).toString('hex');
    await ok(sb.from('sessao').insert({ token, usuario_id: id, criado_em: Date.now(), expira: Date.now() + (lembrar ? 60 : 1) * DIA }));
    return token;
  };
  const lembrarDe = (ctx: any) => ctx.query.lembrar !== '0';
  const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 120;
  const sha = (t: string) => createHash('sha256').update(t).digest('hex');
  async function enviarEmail(para: string, link: string) {
    const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
    if (!GMAIL_USER || !GMAIL_APP_PASSWORD) { console.log(`[email nao configurado] link de redefinir senha para ${para}: ${link}`); return; }
    const t = nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } });
    await t.sendMail({
      from: `Board Game <${GMAIL_USER}>`, to: para, subject: 'Redefinir sua senha',
      text: `Para criar uma nova senha, abra o link (vale 1 hora):\n${link}\n\nSe nao foi voce, ignore este e-mail.`,
    });
  }
  // Senha vai no header x-senha (nao na URL); nome na query.
  const cred = (ctx: any) => {
    const nome = String(ctx.query.nome ?? '').trim().slice(0, 20);
    const senha = String(ctx.get('x-senha'));
    if (nome.length < 2) ctx.throw(400, 'Nome muito curto');
    if (senha.length < 4) ctx.throw(400, 'Senha muito curta (min. 4)');
    return { nome, senha };
  };

  router.post('/conta/criar', async (ctx) => {
    const { nome, senha } = cred(ctx);
    if (await ok(sb.from('usuario').select('id').eq('nome_lc', nome.toLowerCase()).maybeSingle())) ctx.throw(409, 'Nome ja em uso');
    const email = String(ctx.query.email ?? '').trim().toLowerCase();
    if (!emailOk(email)) ctx.throw(400, 'E-mail invalido');
    if (await ok(sb.from('usuario').select('id').ilike('email', email).maybeSingle())) ctx.throw(409, 'E-mail ja em uso');
    const r = (await ok(sb.from('usuario').insert({ nome, nome_lc: nome.toLowerCase(), senha_hash: hash(senha), email, criado_em: Date.now() }).select('id').single()))!;
    ctx.body = { id: r.id, nome, token: await novaSessao(r.id, lembrarDe(ctx)) };
  });
  router.post('/conta/entrar', async (ctx) => {
    const { nome, senha } = cred(ctx);
    const u = (await ok(sb.from('usuario').select('id, nome, avatar, senha_hash').eq('nome_lc', nome.toLowerCase()).maybeSingle()))!;
    if (!u || !confere(senha, u.senha_hash)) ctx.throw(401, 'Nome ou senha incorretos');
    ctx.body = { id: u.id, nome: u.nome, avatar: u.avatar, token: await novaSessao(u.id, lembrarDe(ctx)) };
  });
  router.get('/conta/eu', async (ctx) => {
    const u = await usuarioDe(ctx);
    if (!u) ctx.throw(401, 'Nao logado');
    ctx.body = u;
  });
  // Edita perfil: corpo JSON { nome?, avatar? (data URL jpeg/png/webp <=60KB, ou '' p/ remover), senhaAtual?, senhaNova? }
  router.post('/conta/perfil', async (ctx) => {
    const u = await usuarioDe(ctx);
    if (!u) return ctx.throw(401, 'Nao logado');
    let raw = '';
    for await (const c of ctx.req) { raw += c; if (raw.length > 120_000) ctx.throw(413, 'Imagem grande demais'); }
    let b: any;
    try { b = JSON.parse(raw || '{}'); } catch { ctx.throw(400, 'JSON invalido'); }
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
        const ex = await ok(sb.from('usuario').select('id').ilike('email', email).maybeSingle());
        if (ex && ex.id !== u.id) ctx.throw(409, 'E-mail ja em uso');
      }
      upd.email = email || null;
    }
    if (typeof b.avatar === 'string') {
      if (b.avatar && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.avatar)) ctx.throw(400, 'Imagem invalida');
      if (b.avatar.length > 80_000) ctx.throw(413, 'Imagem grande demais');
      upd.avatar = b.avatar || null;
    }
    if (b.senhaNova) {
      if (String(b.senhaNova).length < 4) ctx.throw(400, 'Senha muito curta (min. 4)');
      const r = await ok(sb.from('usuario').select('senha_hash').eq('id', u.id).single());
      if (!confere(String(b.senhaAtual ?? ''), r!.senha_hash)) ctx.throw(401, 'Senha atual incorreta');
      upd.senha_hash = hash(String(b.senhaNova));
    }
    if (Object.keys(upd).length) await ok(sb.from('usuario').update(upd).eq('id', u.id));
    const novo = await ok(sb.from('usuario').select('id, nome, avatar, email').eq('id', u.id).single());
    ctx.body = novo;
  });
  // Esqueci a senha: sempre responde ok (nao revela se o e-mail existe).
  router.post('/conta/esqueci', async (ctx) => {
    const email = String(ctx.query.email ?? '').trim().toLowerCase();
    ctx.body = { ok: true };
    if (!emailOk(email)) return;
    const u = await ok(sb.from('usuario').select('id').ilike('email', email).maybeSingle());
    if (!u) return;
    const token = randomBytes(24).toString('hex');
    await ok(sb.from('reset_senha').insert({ token_hash: sha(token), usuario_id: u.id, expira: Date.now() + 3_600_000 }));
    const base = (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '');
    enviarEmail(email, `${base}/?reset=${token}`).catch((e) => console.error('email falhou:', e.message));
  });
  router.post('/conta/redefinir', async (ctx) => {
    const senha = String(ctx.get('x-senha'));
    if (senha.length < 4) ctx.throw(400, 'Senha muito curta (min. 4)');
    const h = sha(String(ctx.query.token ?? ''));
    const r = await ok(sb.from('reset_senha').select('usuario_id, expira').eq('token_hash', h).maybeSingle());
    if (!r || r.expira < Date.now()) return ctx.throw(400, 'Link invalido ou expirado');
    await ok(sb.from('usuario').update({ senha_hash: hash(senha) }).eq('id', r.usuario_id));
    await ok(sb.from('reset_senha').delete().eq('token_hash', h));
    await ok(sb.from('sessao').delete().eq('usuario_id', r.usuario_id));
    ctx.body = { ok: true };
  });
  // Login com Google: front manda o ID token (GIS) em x-credential.
  router.post('/conta/google', async (ctx) => {
    const cid = process.env.GOOGLE_CLIENT_ID;
    if (!cid) ctx.throw(501, 'Login com Google nao configurado');
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(ctx.get('x-credential')))}`);
    const g: any = resp.ok ? await resp.json() : null;
    if (!g || g.aud !== cid || g.email_verified !== 'true') ctx.throw(401, 'Conta Google invalida');
    const email = String(g.email).toLowerCase();
    const cols = 'id, nome, avatar';
    let u = await ok(sb.from('usuario').select(cols).eq('google_sub', g.sub).maybeSingle());
    if (!u) {
      u = await ok(sb.from('usuario').select(cols).ilike('email', email).maybeSingle());
      if (u) await ok(sb.from('usuario').update({ google_sub: g.sub }).eq('id', u.id));
    }
    if (!u) {
      const nome = String(ctx.query.nome ?? '').trim().slice(0, 20);
      if (!nome) { ctx.body = { precisaNome: true, sugestao: String(g.given_name ?? '').slice(0, 20) }; return; }
      if (nome.length < 2) ctx.throw(400, 'Nome muito curto');
      if (await ok(sb.from('usuario').select('id').eq('nome_lc', nome.toLowerCase()).maybeSingle())) ctx.throw(409, 'Nome ja em uso');
      u = (await ok(sb.from('usuario').insert({ nome, nome_lc: nome.toLowerCase(), senha_hash: hash(randomBytes(16).toString('hex')), email, google_sub: g.sub, criado_em: Date.now() }).select(cols).single()))!;
    }
    ctx.body = { id: u.id, nome: u.nome, avatar: u.avatar, token: await novaSessao(u.id, lembrarDe(ctx)) };
  });
  router.post('/conta/sair', async (ctx) => {
    await ok(sb.from('sessao').delete().eq('token', String(ctx.get('authorization')).replace(/^Bearer /, '')));
    ctx.body = { ok: true };
  });
}
