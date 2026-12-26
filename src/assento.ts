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
  try { localStorage.setItem(chaveSala(game, match), JSON.stringify({ ...c, t: Date.now() })); } catch { /* modo privado / quota cheia */ }
  const tk = tokenConta();
  if (tk) fetch(`${API}/conta/assento?${new URLSearchParams({ matchID: match, ...c })}`, { method: 'POST', headers: { authorization: `Bearer ${tk}` } }).catch(() => {});
  return c;
}

/** 404 da partida (nao confundir com "Game not found" = servidor desatualizado). */
export const semSala = (e: unknown) => {
  const s = `${(e as Error)?.message ?? e} ${String((e as { details?: unknown })?.details ?? '')}`;
  return /404|not found/i.test(s) && !/Game .* not found/i.test(s);
};
