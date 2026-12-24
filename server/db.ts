import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error('Defina SUPABASE_URL e SUPABASE_SECRET_KEY (veja .env.example)');

/** Cliente com a chave secreta: so no servidor, nunca no front. */
export const sb = createClient(url, key, { auth: { persistSession: false } });

/** Desembrulha { data, error }: lanca se houver erro. */
export async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

/** Como ok, para listas: nunca null. */
export const lista = async <T>(p: PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> => (await ok(p)) ?? [];

/** Busca por ids em blocos e paginas: o Supabase corta a resposta em 1000 linhas. A consulta precisa ter `order`. */
export async function porIds(ids: number[], q: (ids: number[]) => any): Promise<any[]> {
  const todos: any[] = [];
  for (let i = 0; i < ids.length; i += 150) {
    for (let de = 0; ; de += 1000) {
      const l = await lista<any>(q(ids.slice(i, i + 150)).range(de, de + 999));
      todos.push(...l);
      if (l.length < 1000) break;
    }
  }
  return todos;
}

/** Confere se as tabelas existem (schema.sql executado). */
export async function iniciarDb() {
  const { error } = await sb.from('usuario').select('id').limit(1);
  if (error) throw new Error(`Banco nao pronto (${error.message}). Rode server/schema.sql no SQL Editor do Supabase.`);
}
