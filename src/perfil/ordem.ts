import type { GameMeta } from '../../games/types';

/** Ordem dos jogos na tela inicial: favoritos sempre primeiro, depois a escolha da pessoa. */
export function ordenarJogos<T extends { meta: Pick<GameMeta, 'id' | 'nome' | 'minPlayers' | 'maxPlayers'> }>(l: T[], fav: string[], ordem: string): T[] {
  const nome = (a: T, b: T) => a.meta.nome.localeCompare(b.meta.nome, 'pt-BR');
  const por: Record<string, (a: T, b: T) => number> = {
    za: (a, b) => nome(b, a),
    muitos: (a, b) => b.meta.maxPlayers - a.meta.maxPlayers || nome(a, b),
    poucos: (a, b) => a.meta.minPlayers - b.meta.minPlayers || a.meta.maxPlayers - b.meta.maxPlayers || nome(a, b),
  };
  return [...l].sort((a, b) => Number(fav.includes(b.meta.id)) - Number(fav.includes(a.meta.id)) || (por[ordem] ?? nome)(a, b));
}
