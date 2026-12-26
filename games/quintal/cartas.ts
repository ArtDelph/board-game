// Baralho do Quintal: 56 cartas. O id de uma carta é a posição dela em BARALHO.
export const CORES = ['vermelho', 'azul', 'verde', 'amarelo', 'roxo'] as const;
export type Cor = (typeof CORES)[number];
export const DUPLAS = ['minhoca', 'passaro', 'regador', 'gato'] as const;
export const COLECOES = ['gude', 'pena'] as const;
export type Dupla = (typeof DUPLAS)[number];
export type Tipo = Dupla | 'gude' | 'pena' | 'pote-gude' | 'pote-pena' | 'pote-minhoca' | 'pote-passaro' | 'pote-regador' | 'vagalume';
export interface Carta { tipo: Tipo; cor: Cor }

export const NOMES: Record<Tipo, string> = {
  minhoca: 'Minhoca', passaro: 'Passarinho', regador: 'Regador', gato: 'Gato', gude: 'Bolinha de gude', pena: 'Pena',
  'pote-gude': 'Pote de gudes', 'pote-pena': 'Caixa de penas', 'pote-minhoca': 'Minhocário', 'pote-passaro': 'Ninho', 'pote-regador': 'Horta', vagalume: 'Vaga-lume',
};
export const EFEITOS: Record<Dupla, string> = {
  minhoca: 'Pegue a carta do topo de um descarte',
  passaro: 'Jogue outra vez',
  regador: 'Compre 1 carta do monte',
  gato: 'Roube uma carta sorteada de alguém',
};
/** Pontos pela quantidade de cartas da coleção (posição = quantidade). */
export const TABELA: Record<(typeof COLECOES)[number], number[]> = { gude: [0, 0, 2, 4, 6, 9, 12, 15], pena: [0, 1, 3, 5, 8, 11, 14] };
/** Cada multiplicador dá +1 por carta deste tipo. */
export const MULTIPLICA: Partial<Record<Tipo, Tipo>> = { 'pote-gude': 'gude', 'pote-pena': 'pena', 'pote-minhoca': 'minhoca', 'pote-passaro': 'passaro', 'pote-regador': 'regador' };

const QUANTOS: [Tipo, number][] = [
  ['minhoca', 9], ['passaro', 9], ['regador', 9], ['gato', 9], ['gude', 7], ['pena', 6],
  ['pote-gude', 1], ['pote-pena', 1], ['pote-minhoca', 1], ['pote-passaro', 1], ['pote-regador', 1], ['vagalume', 2],
];
export const BARALHO: Carta[] = QUANTOS.flatMap(([tipo, n]) => Array<Tipo>(n).fill(tipo)).map((tipo, i) => ({ tipo, cor: CORES[i % CORES.length] }));

/** Quantidade de cartas da cor mais numerosa. */
export const bonusCor = (ids: number[]) => Math.max(0, ...CORES.map((c) => ids.filter((i) => BARALHO[i].cor === c).length));

/** Pontos das cartas de um jogador (mão + mesa). */
export function pontos(ids: number[]) {
  const n = (t: Tipo) => ids.filter((i) => BARALHO[i].tipo === t).length;
  let p = DUPLAS.reduce((s, t) => s + Math.floor(n(t) / 2), 0);
  for (const c of COLECOES) p += TABELA[c][n(c)];
  for (const [pote, alvo] of Object.entries(MULTIPLICA)) p += n(pote as Tipo) * n(alvo!);
  return n('vagalume') ? p + bonusCor(ids) : p;
}
