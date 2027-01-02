import { LobbyClient } from 'boardgame.io/client';
import { tokenConta } from './Conta';
import { API } from './grupoApi';
import { comRetry } from './conexao';
import { dadosJogador } from './prefs';

export const lobby = new LobbyClient({ server: API });
export type Cred = { playerID: string; credentials: string };
export const chaveSala = (game: string, match: string) => `bg:${game}:${match}`;

export const lerCred = (game: string, match: string): Cred | null => {
  try { const c = JSON.parse(localStorage.getItem(chaveSala(game, match)) ?? 'null'); return c?.credentials ? c : null; } catch { return null; }
};

/** Senta no assento, guarda a credencial neste aparelho e vincula à conta (histórico, ranking e conquistas). */
export async function sentar(game: string, match: string, playerID: string, playerName: string): Promise<Cred> {
  const { playerCredentials } = await comRetry(() => lobby.joinMatch(game, match, { playerID, playerName, data: dadosJogador() }));
  const c = { playerID, credentials: playerCredentials };
  guardarCred(game, match, c);
  return c;
}

/** Guarda a credencial neste aparelho e vincula o assento à conta. */
export function guardarCred(game: string, match: string, c: Cred) {
  try { localStorage.setItem(chaveSala(game, match), JSON.stringify({ ...c, t: Date.now() })); } catch { /* modo privado / quota cheia */ }
  const tk = tokenConta();
  if (tk) fetch(`${API}/conta/assento?${new URLSearchParams({ matchID: match, ...c })}`, { method: 'POST', headers: { authorization: `Bearer ${tk}` } }).catch(() => {});
}

export const esquecerCred = (game: string, match: string) => {
  try { localStorage.removeItem(chaveSala(game, match)); } catch { /* ok */ }
};

/** Cadeira que a conta já tem nesta sala (outro aparelho ou dados apagados); null = nenhuma. */
export async function recuperarCred(game: string, match: string): Promise<Cred | null> {
  const tk = tokenConta();
  if (!tk) return null;
  try {
    const r = await fetch(`${API}/partida/${match}/cadeira/recuperar`, { method: 'POST', headers: { authorization: `Bearer ${tk}` } });
    const x = r.ok ? await r.json() : null;
    if (!x?.credentials) return null;
    const c = { playerID: String(x.playerID), credentials: String(x.credentials) };
    guardarCred(game, match, c);
    return c;
  } catch { return null; }
}

/** Assume a cadeira de quem caiu, pelo link de uso único. */
export async function assumirCadeira(game: string, match: string, token: string, nome: string): Promise<Cred> {
  const r = await fetch(`${API}/partida/${match}/cadeira/assumir`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, nome }) });
  if (!r.ok) throw new Error(r.status === 410 || r.status === 404 ? 'Este link não vale mais. Peça outro a quem está na mesa.' : 'Não consegui assumir a cadeira. Tente de novo.');
  const x = await r.json();
  const c = { playerID: String(x.playerID), credentials: String(x.credentials) };
  guardarCred(game, match, c);
  const data = dadosJogador();
  if (data) void lobby.updatePlayer(game, match, { ...c, data }).catch(() => {});
  return c;
}

/** 404 da partida (nao confundir com "Game not found" = servidor desatualizado). */
export const semSala = (e: unknown) => {
  const s = `${(e as Error)?.message ?? e} ${String((e as { details?: unknown })?.details ?? '')}`;
  return /404|not found/i.test(s) && !/Game .* not found/i.test(s);
};
