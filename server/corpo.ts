/** Lê o corpo bruto do pedido com limite de bytes (fecha a conexão antes de responder 413). */
export async function corpoBytes(ctx: any, max = 10_000): Promise<Buffer> {
  const len = Number(ctx.get('content-length'));
  if (Number.isFinite(len) && len > max) {
    ctx.set('Connection', 'close');
    ctx.throw(413, 'Pedido grande demais');
  }
  const partes: Buffer[] = [];
  let n = 0;
  for await (const c of ctx.req) {
    const b = Buffer.isBuffer(c) ? c : Buffer.from(c);
    n += b.length;
    if (n > max) {
      ctx.set('Connection', 'close');
      ctx.throw(413, 'Pedido grande demais');
    }
    partes.push(b);
  }
  return Buffer.concat(partes);
}

/** Lê o corpo JSON do pedido. O boardgame.io só interpreta corpo nas rotas dele; nas nossas, ctx.request.body vem vazio. */
export async function corpoJson(ctx: any, max = 10_000): Promise<Record<string, unknown>> {
  const buf = await corpoBytes(ctx, max);
  try {
    const v = JSON.parse(buf.toString('utf8') || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return ctx.throw(400, 'Corpo invalido'); }
}

/** Valida data URL de imagem (jpeg/png/webp) conferindo também os magic bytes reais do binário. */
export function imagemValida(dataUrl: string): boolean {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return false;
  const b = Buffer.from(m[2].slice(0, 24), 'base64');
  if (m[1] === 'jpeg') return b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (m[1] === 'png') return b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  return b.length >= 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP';
}
