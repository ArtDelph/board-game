import { sb, ok, lista } from './db';
import { mensagensMemoria, POR_VEZ, type Mensagens, type Msg } from './chat';

const msg = (r: any): Msg => ({ id: Number(r.id), de: r.de, txt: r.txt, em: Number(r.criado_em) });
const banco: Mensagens = {
  async conversa(a, b, desde) {
    const l = await lista(sb.from('mensagem').select('id, de, txt, criado_em').or(`and(de.eq.${a},para.eq.${b}),and(de.eq.${b},para.eq.${a})`).gt('id', desde).order('id', { ascending: false }).limit(POR_VEZ));
    return l.reverse().map(msg);
  },
  async enviar(de, para, txt) { return msg(await ok(sb.from('mensagem').insert({ de, para, txt, criado_em: Date.now() }).select('id, de, txt, criado_em').single())); },
  async marcarLidas(de, para) { await ok(sb.from('mensagem').update({ lida: true }).eq('de', de).eq('para', para).eq('lida', false)); },
  async novas(para) {
    const n: Record<number, number> = {};
    for (const r of await lista(sb.from('mensagem').select('de').eq('para', para).eq('lida', false).limit(500))) n[r.de] = (n[r.de] ?? 0) + 1;
    return n;
  },
};

/** Usa o Supabase; sem a tabela (server/migracao-chat.sql ainda nao rodada), guarda em memoria ate o servidor reiniciar. */
export function mensagensServidor(): Mensagens {
  const mem = mensagensMemoria();
  let avisou = false;
  const com = async <T>(f: (m: Mensagens) => Promise<T>): Promise<T> => {
    try { return await f(banco); } catch (e) {
      const t = e instanceof Error ? e.message : String(e);
      if (!/mensagem/.test(t) || !/schema cache|does not exist|could not find/i.test(t)) throw e;
      if (!avisou) { avisou = true; console.error('[chat] sem a tabela mensagem: rode server/migracao-chat.sql. Conversas ficam so em memoria.'); }
      return f(mem);
    }
  };
  return { conversa: (a, b, d) => com((m) => m.conversa(a, b, d)), enviar: (d, p, t) => com((m) => m.enviar(d, p, t)), marcarLidas: (d, p) => com((m) => m.marcarLidas(d, p)), novas: (p) => com((m) => m.novas(p)) };
}
