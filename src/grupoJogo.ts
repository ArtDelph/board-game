import { lerCred, sentar } from './assento';
import type { GrupoEstado, Identidade } from './grupoApi';
import { navegar } from './nav';

/** Minha cadeira na partida atual do grupo; null = estou de fora desta. */
export const minhaCadeira = (g: GrupoEstado, eu: Identidade): number | null => {
  if (!g.jogo) return null;
  const pos = (g.jogo.pids ?? g.membros.map((m) => m.pid)).indexOf(eu.pid);
  return pos >= 0 && pos < g.jogo.n ? pos : null;
};

// Quem saiu da mesa de propósito não é puxado de volta para ela.
const SAI = 'bg:saiDaMesa';
export const sairDaMesa = (match: string) => sessionStorage.setItem(SAI, match);
export const saiDaMesa = (match: string) => sessionStorage.getItem(SAI) === match;

/** Senta na cadeira reservada e abre a mesa do grupo, sem passar pela página do grupo. */
export async function irParaMesa(g: GrupoEstado, eu: Identidade) {
  const pos = minhaCadeira(g, eu);
  if (!g.jogo || pos === null) return;
  const { game, match, tema } = g.jogo;
  if (!lerCred(game, match)) await sentar(game, match, String(pos), g.membros.find((m) => m.pid === eu.pid)?.nome ?? 'Jogador');
  sessionStorage.removeItem(SAI);
  navegar(`?${new URLSearchParams({ game, match, tema, grupo: g.id })}`);
}
