import { useSyncExternalStore } from 'react';
import { catalogo } from '../games/metas';
import { API } from './grupoApi';

const CHAVE = 'bg:token', OCULTO = 'bg:oculto';
const token = () => localStorage.getItem(CHAVE) ?? sessionStorage.getItem(CHAVE) ?? '';

/** Chamada com a conta. Erro vem com o texto do servidor. */
export async function conta<T = unknown>(caminho: string, o: { post?: boolean; corpo?: object } = {}): Promise<T> {
  const r = await fetch(`${API}${caminho}`, { method: o.post || o.corpo ? 'POST' : 'GET', headers: { authorization: `Bearer ${token()}` }, body: o.corpo && JSON.stringify(o.corpo) })
    .catch(() => { throw new Error('Sem conexão com o servidor.'); });
  if (!r.ok) throw new Error(r.status >= 500 ? 'O servidor falhou. Tente de novo.' : (await r.text().catch(() => '')) || 'Não deu certo. Tente de novo.');
  return r.json() as Promise<T>;
}

export type Presenca = {
  /** Amigo -> jogo em que está ('' = no site). Fora da lista = offline. */
  online: Record<number, string>; novas: Record<number, number>; pedidos: number; convites: { grupo: string; de: string }[];
};
const VAZIA: Presenca = { online: {}, novas: {}, pedidos: 0, convites: [] };
let atual = VAZIA;
const ouvintes = new Set<() => void>();
const publicar = (p: Presenca) => {
  if (JSON.stringify(p) === JSON.stringify(atual)) return;
  atual = p;
  ouvintes.forEach((f) => f());
};
export const usePresenca = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, () => atual, () => atual);
export const mensagensNovas = (p: Presenca) => Object.values(p.novas).reduce((a, n) => a + n, 0);

export const oculto = () => localStorage.getItem(OCULTO) === '1';
export function setOculto(v: boolean) { if (v) localStorage.setItem(OCULTO, '1'); else localStorage.removeItem(OCULTO); void sinalizar(); }

/** Avisa que estou aqui e busca o que mudou. Chamar tambem depois de entrar, sair ou ler uma conversa. */
export async function sinalizar() {
  const t = token();
  if (!t) return publicar(VAZIA);
  const q = new URLSearchParams(location.search);
  const jogo = q.get('match') ? q.get('game') ?? 'coup' : '';
  try {
    const p = await conta<Presenca>(`/presenca?${new URLSearchParams({ jogo, ...(oculto() ? { oculto: '1' } : {}) })}`, { post: true });
    if (token() === t) publicar(p);
  } catch { /* servidor dormindo ou sem rede: tenta no proximo ciclo */ }
}
/** Liga o aviso periodico; devolve como desligar. Aba escondida so avisa se estiver numa mesa (nao segura o servidor acordado a toa). */
export function manterPresenca() {
  const ciclo = () => { if (document.visibilityState !== 'hidden' || new URLSearchParams(location.search).has('match')) void sinalizar(); };
  ciclo();
  const t = setInterval(ciclo, 25_000);
  addEventListener('bg:nav', ciclo);
  document.addEventListener('visibilitychange', ciclo);
  return () => { clearInterval(t); removeEventListener('bg:nav', ciclo); document.removeEventListener('visibilitychange', ciclo); };
}

export const nomeJogo = (id: string) => catalogo.find((g) => g.meta.id === id)?.meta.nome ?? id;
export const situacao = (p: Presenca, id: number) => (id in p.online ? (p.online[id] ? `Jogando ${nomeJogo(p.online[id])}` : 'Online') : 'Offline');
