import { useEffect, useState } from 'react';

export const API: string = import.meta.env.VITE_API_URL || `http://${location.hostname}:8000`;
export interface GrupoEstado {
  id: string;
  lider: number;
  v: number;
  membros: { pid: number; nome: string; vitorias?: number; votos?: string[] }[];
  /** Partidas terminadas pelo grupo nesta noite. */
  partidas?: number;
  jogo: { game: string; match: string; tema: string; n: number } | null;
}
export interface Identidade { pid: number; token: string }

export const lerId = (id: string): Identidade | null => {
  try { return JSON.parse(localStorage.getItem(`bg:grupo:${id}`) ?? 'null'); } catch { return null; }
};
export const salvarId = (id: string, i: Identidade) => localStorage.setItem(`bg:grupo:${id}`, JSON.stringify(i));

/** Erro HTTP com status (5xx vira "HTTP status 5xx" para o comRetry reconhecer como transitorio). */
export class ErroApi extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

export async function chamar<T = unknown>(caminho: string, params: Record<string, string> = {}, metodo = 'POST'): Promise<T> {
  const r = await fetch(`${API}${caminho}?${new URLSearchParams(params)}`, { method: metodo });
  if (!r.ok) {
    const txt = await r.text().catch(() => '');
    throw new ErroApi(r.status, r.status >= 500 ? `HTTP status ${r.status}` : txt || `HTTP status ${r.status}`);
  }
  return r.json() as Promise<T>;
}

/** Texto do erro sem o prefixo "Error:". */
export const textoErro = (e: unknown) => String((e as Error)?.message ?? e).replace(/^Error:\s*/, '');

/** Consulta o grupo a cada 1,5s. `inexistente` = servidor respondeu 404 (grupo acabou ou servidor reiniciou). */
export function useGrupo(id: string) {
  const [g, setG] = useState<GrupoEstado | null>(null);
  const [erro, setErro] = useState('');
  const [inexistente, setInexistente] = useState(false);
  useEffect(() => {
    let vivo = true;
    const buscar = () =>
      chamar<GrupoEstado>(`/grupo/${id}`, {}, 'GET')
        .then((x) => { if (vivo) { setG(x); setErro(''); setInexistente(false); } })
        .catch((e) => { if (vivo) { setErro(textoErro(e)); setInexistente((e as ErroApi)?.status === 404); } });
    buscar();
    const t = setInterval(buscar, 1500);
    return () => { vivo = false; clearInterval(t); };
  }, [id]);
  return { g, erro, inexistente };
}
