/** Lê o corpo JSON do pedido. O boardgame.io só interpreta corpo nas rotas dele; nas nossas, ctx.request.body vem vazio. */
export async function corpoJson(ctx: any, max = 10_000): Promise<Record<string, unknown>> {
  const partes: Buffer[] = [];
  let n = 0;
  for await (const c of ctx.req) {
    const b = Buffer.from(c);
    n += b.length;
    if (n > max) ctx.throw(413, 'Pedido grande demais');
    partes.push(b);
  }
  try {
    const v = JSON.parse(Buffer.concat(partes).toString('utf8') || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return ctx.throw(400, 'Corpo invalido'); }
}
