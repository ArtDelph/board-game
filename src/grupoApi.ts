import { useCallback, useSyncExternalStore } from 'react';

export const API: string = import.meta.env.VITE_API_URL || `${location.protocol === 'https:' ? 'https:' : 'http:'}//${location.hostname}:8000`;
export interface GrupoEstado {
  id: string;
  lider: number;
  v: number;
  membros: { pid: number; nome: string; vitorias?: number; votos?: string[]; aqui?: boolean; olha?: boolean }[];
  /** Partidas terminadas pelo grupo nesta noite. */
  partidas?: number;
  /** Ids dos jogos terminados nesta noite. */
  jogados?: string[];
  /** Pids que o líder excluiu. */
  expulsos?: number[];
  /** Chat do grupo (só para quem é membro). */
  conversa?: { id: number; pid: number; nome: string; texto: string }[];
  jogo: { game: string; match: string; tema: string; n: number; pids?: number[]; acabou?: boolean } | null;
}
export interface Identidade { pid: number; token: string }

export const lerId = (id: string): Identidade | null => {
  try { return JSON.parse(localStorage.getItem(`bg:grupo:${id}`) ?? 'null'); } catch { return null; }
};
export const salvarId = (id: string, i: Identidade) => {
  try {
    localStorage.setItem(`bg:grupo:${id}`, JSON.stringify(i));
    localStorage.setItem(ATIVO, id);
  } catch { /* modo privado / sem espaco */ }
};
const ATIVO = 'bg:grupoAtivo';
/** Grupo em que este aparelho está agora (o início mostra a volta para ele). */
export const grupoAtivo = () => { try { const id = localStorage.getItem(ATIVO); return id && lerId(id) ? id : null; } catch { return null; } };
export const esquecerGrupo = (id: string) => {
  try {
    localStorage.removeItem(`bg:grupo:${id}`);
    if (localStorage.getItem(ATIVO) === id) localStorage.removeItem(ATIVO);
  } catch { /* sem espaco */ }
};

/** Fui excluído: o grupo deixa de ser o ativo. A identidade fica guardada, senão a conta entraria de novo sozinha. */
export const fuiExcluido = (g: GrupoEstado, eu: Identidade | null) => {
  if (!eu || !g.expulsos?.includes(eu.pid)) return false;
  try { if (localStorage.getItem(ATIVO) === g.id) localStorage.removeItem(ATIVO); } catch { /* sem espaco */ }
  return true;
};

/** Último nome usado neste aparelho: ninguém digita duas vezes. */
export const lerNome = () => { try { return localStorage.getItem('bg:nome') ?? ''; } catch { return ''; } };
export const guardarNome = (n: string) => { try { localStorage.setItem('bg:nome', n); } catch { /* sem espaço */ } };

/** Quem entra na próxima partida: está aqui e não pediu para só olhar. */
export const quemJoga = (g: GrupoEstado) => g.membros.filter((m) => m.aqui !== false && !m.olha);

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

type Leitura = { g: GrupoEstado | null; erro: string; inexistente: boolean };
const VAZIA: Leitura = { g: null, erro: '', inexistente: false };
/** Uma consulta por grupo a cada 1,5s (pausada com aba oculta e sem empilhar chamadas), dividida entre barra, voz e fim de jogo. */
const fontes = new Map<string, { atual: Leitura; ouvintes: Set<() => void>; timer: number; vis?: () => void; buscar: (forcar?: boolean) => Promise<void> }>();
function fonte(id: string) {
  let f = fontes.get(id);
  if (f) return f;
  let texto = '';
  let pedidos = 0, aplicado = 0, emVoo = false;
  const nova = {
    atual: VAZIA, ouvintes: new Set<() => void>(), timer: 0, vis: undefined as (() => void) | undefined,
    buscar: async (forcar = false) => {
      if (!forcar && (emVoo || document.visibilityState === 'hidden')) return;
      emVoo = true;
      const n = ++pedidos;
      try {
        const eu = lerId(id);
        const g = await chamar<GrupoEstado>(`/grupo/${id}`, eu ? { token: eu.token } : {}, 'GET');
        if (n < aplicado) return;
        aplicado = n;
        fuiExcluido(g, eu);
        const antes = nova.atual;
        const t = JSON.stringify(g);
        if (t === texto && !antes.erro && !antes.inexistente) return;
        texto = t;
        nova.atual = { g, erro: '', inexistente: false };
      } catch (e) {
        if (n < aplicado) return;
        aplicado = n;
        const antes = nova.atual;
        nova.atual = { ...antes, erro: textoErro(e), inexistente: (e as ErroApi)?.status === 404 };
        if (antes.erro === nova.atual.erro && antes.inexistente === nova.atual.inexistente) return;
      } finally {
        emVoo = false;
      }
      nova.ouvintes.forEach((o) => o());
    },
  };
  f = nova;
  fontes.set(id, f);
  return f;
}
/** Última leitura do grupo, se alguma tela o está acompanhando. */
export const lerGrupo = (id: string) => fontes.get(id)?.atual.g ?? null;
/** Consulta já, sem esperar o próximo ciclo (depois de uma ação minha). */
export const atualizarGrupo = (id: string) => fontes.get(id)?.buscar(true);

/** Estado do grupo. `inexistente` = servidor respondeu 404 (grupo acabou). */
export function useGrupo(id: string): Leitura {
  const assinar = useCallback((ouvir: () => void) => {
    const f = fonte(id);
    f.ouvintes.add(ouvir);
    if (f.ouvintes.size === 1) {
      void f.buscar(true);
      f.timer = window.setInterval(() => void f.buscar(false), 1500);
      f.vis = () => { if (document.visibilityState !== 'hidden') void f.buscar(true); };
      document.addEventListener('visibilitychange', f.vis);
    }
    return () => {
      f.ouvintes.delete(ouvir);
      if (f.ouvintes.size) return;
      clearInterval(f.timer);
      if (f.vis) document.removeEventListener('visibilitychange', f.vis);
      setTimeout(() => { if (!f.ouvintes.size && fontes.get(id) === f) fontes.delete(id); }, 5000);
    };
  }, [id]);
  return useSyncExternalStore(assinar, () => fonte(id).atual, () => VAZIA);
}
