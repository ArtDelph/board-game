import { chaveSala, lerCred, lobby, sentar } from './assento';
import { tokenConta } from './Conta';
import { API, chamar, lerGrupo, type GrupoEstado, type Identidade } from './grupoApi';
import { navegar } from './nav';
import { dadosJogador } from './prefs';

/** Minha cadeira na partida atual do grupo; null = estou de fora desta. */
export const minhaCadeira = (g: GrupoEstado, eu: Identidade): number | null => {
  if (!g.jogo) return null;
  const pos = (g.jogo.pids ?? g.membros.map((m) => m.pid)).indexOf(eu.pid);
  return pos >= 0 && pos < g.jogo.n ? pos : null;
};

// Quem saiu da mesa de propósito não é puxado de volta para ela.
const SAI = 'bg:saiDaMesa';
export const sairDaMesa = (match: string) => { try { sessionStorage.setItem(SAI, match); } catch { /* privado */ } };
export const saiDaMesa = (match: string) => { try { return sessionStorage.getItem(SAI) === match; } catch { return false; } };

/** Abre a mesa atual só para assistir (`ver=1`): sem cadeira e sem ver o que é secreto. */
export function assistir(g: GrupoEstado) {
  if (!g.jogo) return;
  const { game, match, tema } = g.jogo;
  try { sessionStorage.removeItem(SAI); } catch { /* privado */ }
  navegar(`?${new URLSearchParams({ game, match, tema, grupo: g.id, ver: '1' })}`);
}

/** Pega a cadeira que o servidor guardou para mim; sala sem reserva = senta como qualquer um. */
async function ocupar(g: GrupoEstado, eu: Identidade, pos: number) {
  const { game, match } = g.jogo!;
  let c: { playerID: string; credentials: string };
  try {
    c = await chamar(`/grupo/${g.id}/cadeira`, { token: eu.token, match });
  } catch (e) {
    if ((e as { status?: number }).status !== 404) throw e;
    await sentar(game, match, String(pos), g.membros.find((m) => m.pid === eu.pid)?.nome ?? 'Jogador');
    return;
  }
  try { localStorage.setItem(chaveSala(game, match), JSON.stringify({ ...c, t: Date.now() })); } catch { /* privado */ }
  const data = dadosJogador();
  if (data) void lobby.updatePlayer(game, match, { ...c, data }).catch(() => {});
  const tk = tokenConta();
  if (tk) fetch(`${API}/conta/assento?${new URLSearchParams({ matchID: match, ...c })}`, { method: 'POST', headers: { authorization: `Bearer ${tk}` } }).catch(() => {});
}

/**
 * Senta na cadeira reservada e abre a mesa do grupo, sem passar pela página do grupo.
 * Falso = não há cadeira para mim na partida mais recente.
 */
export async function irParaMesa(g: GrupoEstado, eu: Identidade): Promise<boolean> {
  const pos = minhaCadeira(g, eu);
  if (!g.jogo || pos === null) return false;
  const { game, match, tema } = g.jogo;
  if (!lerCred(game, match)) await ocupar(g, eu, pos);
  // O líder pode ter trocado de jogo enquanto eu sentava: vale a partida mais nova.
  const novo = lerGrupo(g.id);
  if (novo?.jogo && novo.v > g.v && novo.jogo.match !== match) return irParaMesa(novo, eu);
  sessionStorage.removeItem(SAI);
  navegar(`?${new URLSearchParams({ game, match, tema, grupo: g.id })}`);
  return true;
}
