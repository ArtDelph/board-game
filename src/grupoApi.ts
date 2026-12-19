import { useEffect, useState } from 'react';

export const API: string = import.meta.env.VITE_API_URL || `http://${location.hostname}:8000`;
export interface GrupoEstado {
  id: string;
  lider: number;
  v: number;
  membros: { pid: number; nome: string }[];
  jogo: { game: string; match: string; tema: string; n: number } | null;
}
export interface Identidade { pid: number; token: string }

export const lerId = (id: string): Identidade | null => JSON.parse(localStorage.getItem(`bg:grupo:${id}`) ?? 'null');
export const salvarId = (id: string, i: Identidade) => localStorage.setItem(`bg:grupo:${id}`, JSON.stringify(i));

export async function chamar<T = unknown>(caminho: string, params: Record<string, string> = {}, metodo = 'POST'): Promise<T> {
  const r = await fetch(`${API}${caminho}?${new URLSearchParams(params)}`, { method: metodo });
  if (!r.ok) throw new Error(await r.text());
  return r.json() as Promise<T>;
}

/** Consulta o grupo a cada 1,5s. `erro` fica preenchido se o grupo nao existe mais. */
export function useGrupo(id: string) {
  const [g, setG] = useState<GrupoEstado | null>(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    let vivo = true;
    const buscar = () =>
      chamar<GrupoEstado>(`/grupo/${id}`, {}, 'GET')
        .then((x) => { if (vivo) { setG(x); setErro(''); } })
        .catch((e) => { if (vivo) setErro(String(e.message ?? e)); });
    buscar();
    const t = setInterval(buscar, 1500);
    return () => { vivo = false; clearInterval(t); };
  }, [id]);
  return { g, erro };
}
