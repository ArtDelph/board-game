import { useCallback, useSyncExternalStore } from 'react';

export const API: string = import.meta.env.VITE_API_URL || `http://${location.hostname}:8000`;
export interface GrupoEstado {
  id: string;
  lider: number;
  v: number;
  membros: { pid: number; nome: string; vitorias?: number; votos?: string[]; aqui?: boolean; olha?: boolean }[];
  /** Partidas terminadas pelo grupo nesta noite. */
  partidas?: number;
  /** Ids dos jogos terminados nesta noite. */
  jogados?: string[];
  /** Chat do grupo (só para quem é membro). */
  conversa?: { id: number; pid: number; nome: string; texto: string }[];
  jogo: { game: string; match: string; tema: string; n: number; pids?: number[]; acabou?: boolean } | null;
}
export interface Identidade { pid: number; token: string }

export const lerId = (id: string): Identidade | null => {
  try { return JSON.parse(localStorage.getItem(`bg:grupo:${id}`) ?? 'null'); } catch { return null; }
};
export const salvarId = (id: string, i: Identidade) => {
  localStorage.setItem(`bg:grupo:${id}`, JSON.stringify(i));
  localStorage.setItem(ATIVO, id);
};
const ATIVO = 'bg:grupoAtivo';
/** Grupo em que este aparelho está agora (o início mostra a volta para ele). */
export const grupoAtivo = () => { const id = localStorage.getItem(ATIVO); return id && lerId(id) ? id : null; };
export const esquecerGrupo = (id: string) => {
  localStorage.removeItem(`bg:grupo:${id}`);
  if (localStorage.getItem(ATIVO) === id) localStorage.removeItem(ATIVO);
};

/** Último nome usado neste aparelho: ninguém digita duas vezes. */
export const lerNome = () => localStorage.getItem('bg:nome') ?? '';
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
/** Uma consulta por grupo a cada 1,5s, dividida por todos os pedaços da tela que a usam (barra, voz, fim de jogo). */
const fontes = new Map<string, { atual: Leitura; ouvintes: Set<() => void>; timer: number; buscar: () => Promise<void> }>();
function fonte(id: string) {
  let f = fontes.get(id);
  if (f) return f;
  let texto = '';
  // Número do pedido: resposta que chega depois de uma mais nova é descartada (não volta à mesa anterior).
  let pedidos = 0, aplicado = 0;
  const nova = {
    atual: VAZIA, ouvintes: new Set<() => void>(), timer: 0,
    buscar: async () => {
      const n = ++pedidos;
      try {
        const eu = lerId(id);
        const g = await chamar<GrupoEstado>(`/grupo/${id}`, eu ? { token: eu.token } : {}, 'GET');
        if (n < aplicado) return;
        aplicado = n;
        const antes = nova.atual;
        const t = JSON.stringify(g);
        // Nada mudou: não redesenha a tela.
        if (t === texto && !antes.erro && !antes.inexistente) return;
        texto = t;
        nova.atual = { g, erro: '', inexistente: false };
      } catch (e) {
        if (n < aplicado) return;
        aplicado = n;
        const antes = nova.atual;
        nova.atual = { ...antes, erro: textoErro(e), inexistente: (e as ErroApi)?.status === 404 };
        if (antes.erro === nova.atual.erro && antes.inexistente === nova.atual.inexistente) return;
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
export const atualizarGrupo = (id: string) => fontes.get(id)?.buscar();

/** Estado do grupo. `inexistente` = servidor respondeu 404 (grupo acabou). */
export function useGrupo(id: string): Leitura {
  // Assinatura estável: refazê-la a cada desenho zeraria a leitura.
  const assinar = useCallback((ouvir: () => void) => {
    const f = fonte(id);
    f.ouvintes.add(ouvir);
    if (f.ouvintes.size === 1) { void f.buscar(); f.timer = window.setInterval(f.buscar, 1500); }
    return () => {
      f.ouvintes.delete(ouvir);
      if (f.ouvintes.size) return;
      clearInterval(f.timer);
      // A leitura fica para a próxima tela do mesmo grupo (página para mesa) não piscar.
      setTimeout(() => { if (!f.ouvintes.size && fontes.get(id) === f) fontes.delete(id); }, 5000);
    };
  }, [id]);
  return useSyncExternalStore(assinar, () => fonte(id).atual, () => VAZIA);
}
