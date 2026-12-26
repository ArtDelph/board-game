export type Tipo = 'pipoca' | 'canjica' | 'canela' | 'quentao' | 'milho' | 'moleque';

export const TIPOS: Tipo[] = ['pipoca', 'canjica', 'canela', 'quentao', 'milho', 'moleque'];
export const QUANTAS: Record<Tipo, number> = { pipoca: 12, canjica: 8, canela: 7, quentao: 8, milho: 6, moleque: 9 };
export const NOMES: Record<Tipo, string> = { pipoca: 'Pipoca', canjica: 'Canjica', canela: 'Canela', quentao: 'Quentão', milho: 'Milho', moleque: 'Pé de moleque' };
export const REGRAS: Record<Tipo, string> = {
  pipoca: '1 ponto; 2 se um vizinho também tiver pipoca.',
  canjica: '2 pontos; com uma canela, a dupla vale 6.',
  canela: 'Sozinha não vale; polvilha uma canjica (+4).',
  quentao: 'Um vale 4; dois valem 3; três ou mais, nada.',
  milho: 'O primeiro vale 1 + 1 por outro quitute diferente; os demais, 1.',
  moleque: '+3 por vizinho que tiver menos pés de moleque que você.',
};

/** A carta é o índice nesta lista. */
export const BARALHO: Tipo[] = TIPOS.flatMap((t) => Array<Tipo>(QUANTAS[t]).fill(t));

const conta = (mesa: number[], t: Tipo) => mesa.reduce((s, c) => s + (BARALHO[c] === t ? 1 : 0), 0);

/** Pontos de uma mesa, por tipo. `vizinhos` = mesas ao lado (uma só com 2 pessoas). */
export function pontuar(mesa: number[], vizinhos: number[][]) {
  const n = (t: Tipo) => conta(mesa, t);
  const [pipoca, canjica, canela, quentao, milho, moleque] = TIPOS.map(n);
  const outros = TIPOS.filter((t) => t !== 'milho' && n(t)).length;
  const porTipo: Record<Tipo, number> = {
    pipoca: pipoca * (vizinhos.some((v) => conta(v, 'pipoca')) ? 2 : 1),
    canjica: canjica * 2,
    canela: Math.min(canjica, canela) * 4,
    quentao: quentao === 1 ? 4 : quentao === 2 ? 3 : 0,
    milho: milho ? outros + milho : 0,
    moleque: moleque ? 3 * vizinhos.filter((v) => conta(v, 'moleque') < moleque).length : 0,
  };
  return { porTipo, total: TIPOS.reduce((s, t) => s + porTipo[t], 0) };
}
