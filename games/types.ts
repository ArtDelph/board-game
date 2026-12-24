export interface GameMeta {
  id: string;
  nome: string;
  minPlayers: number;
  maxPlayers: number;
  recommended: [number, number];
  /** Quantidades aceitas quando nem todo número entre min e max serve (ex.: só 2 ou 4, por causa das duplas). */
  numeros?: number[];
}

/** O jogo aceita exatamente `n` pessoas? */
export const cabe = (m: GameMeta, n: number) => (m.numeros ? m.numeros.includes(n) : n >= m.minPlayers && n <= m.maxPlayers);
/** "2 ou 4", "3 a 6", "1 jogador". */
export const faixa = (m: GameMeta) => (m.maxPlayers === 1 ? '1 jogador' : `${m.numeros ? m.numeros.join(' ou ') : m.minPlayers === m.maxPlayers ? m.minPlayers : `${m.minPlayers} a ${m.maxPlayers}`} jogadores`);
