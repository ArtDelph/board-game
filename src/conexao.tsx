import { useEffect, useState } from 'react';
import { API } from './grupoApi';

export type EstadoServidor = 'ok' | 'acordando' | 'falhou';
let estado: EstadoServidor = 'ok';
let rodando: Promise<boolean> | null = null;
const ouvintes = new Set<(e: EstadoServidor) => void>();
const mudar = (e: EstadoServidor) => { estado = e; ouvintes.forEach((f) => f(e)); };
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function ping(): Promise<boolean> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 10000);
  try {
    const r = await fetch(`${API}/health`, { signal: c.signal, cache: 'no-store' });
    return r.ok;
  } catch { return false; } finally { clearTimeout(t); }
}

/** Acorda o servidor (Render free dorme). Backoff 1s..8s, ~2 min no total. Reaproveita a chamada em curso. */
export function acordarServidor(): Promise<boolean> {
  if (rodando) return rodando;
  rodando = (async () => {
    const inicio = Date.now();
    let espera = 1000;
    // Se a 1a resposta demora, mostra o aviso (cold start ~50s).
    const aviso = setTimeout(() => { if (rodando) mudar('acordando'); }, 1500);
    try {
      while (Date.now() - inicio < 120000) {
        if (await ping()) { mudar('ok'); return true; }
        mudar('acordando');
        await dormir(espera);
        espera = Math.min(espera * 2, 8000);
      }
      mudar('falhou');
      return false;
    } finally { clearTimeout(aviso); rodando = null; }
  })();
  return rodando;
}

/** Repete chamadas que falham por rede/5xx (servidor acordando); 4xx falha na hora. */
export async function comRetry<T>(fn: () => Promise<T>, tentativas = 4): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= tentativas - 1 || !transitorio(e)) throw e;
      await acordarServidor();
      await dormir(500 * (i + 1));
    }
  }
}

function transitorio(e: unknown): boolean {
  const s = String((e as Error)?.message ?? e);
  return e instanceof TypeError || /Failed to fetch|NetworkError|Load failed|HTTP status (50\d|429)|^Error: 50\d/i.test(s);
}

/** Texto claro para erros de criar/entrar em sala. */
export function msgErro(e: unknown): string {
  const det = String((e as { details?: unknown })?.details ?? '');
  const s = `${(e as Error)?.message ?? e} ${det}`;
  if (/Game .* not found/i.test(s)) return 'Servidor desatualizado: ele ainda não conhece este jogo. Aguarde alguns minutos (nova versão em publicação) e tente de novo.';
  if (/Match .* not found/i.test(s)) return 'Sala não encontrada. Confira o link ou crie uma nova.';
  if (/Player .* not found|already|ocupad/i.test(s)) return 'Esse assento já foi ocupado. Atualize e tente de novo.';
  if (/numPlayers/i.test(s)) return 'Número de jogadores inválido para este jogo.';
  if (transitorio(e)) return 'Não consegui falar com o servidor. Ele pode estar acordando; tente de novo em instantes.';
  return det || String((e as Error)?.message ?? e);
}

export function useServidor(): EstadoServidor {
  const [e, setE] = useState<EstadoServidor>(estado);
  useEffect(() => { ouvintes.add(setE); return () => { ouvintes.delete(setE); }; }, []);
  return e;
}

/** Aviso discreto no fluxo da pagina (abaixo da fileira de botoes fixos do topo): nao cobre nada. */
export function AvisoServidor() {
  const e = useServidor();
  useEffect(() => {
    acordarServidor();
    // Ao voltar a aba ou a rede, confere o servidor de novo.
    const f = () => { if (document.visibilityState !== 'hidden') acordarServidor(); };
    document.addEventListener('visibilitychange', f);
    addEventListener('online', f);
    return () => { document.removeEventListener('visibilitychange', f); removeEventListener('online', f); };
  }, []);
  if (e === 'ok') return null;
  return (
    <p className="aviso-servidor" role="status" aria-live="polite">
      {e === 'acordando' ? 'Acordando o servidor… pode levar até 1 minuto.' : 'Servidor indisponível. '}
      {e === 'falhou' && <button type="button" onClick={() => acordarServidor()}>Tentar de novo</button>}
    </p>
  );
}

/** Opcoes do socket.io no cliente: reconecta sempre (backoff ate 5s), websocket com fallback para polling. */
export const SOCKET_OPTS = { reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 500, reconnectionDelayMax: 5000, timeout: 20000, transports: ['websocket', 'polling'] };
