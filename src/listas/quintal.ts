// O que cada carta do Quintal faz, a partir das tabelas de pontos do conteúdo.
import { COLECOES, DUPLAS, EFEITOS, MULTIPLICA, NOMES, TABELA, type Tipo } from '../../games/quintal/cartas';

export const EXPLICA_QUINTAL: [nome: string, texto: string][] = [
  ...DUPLAS.map((t): [string, string] => [NOMES[t], `Cada par vale 1 ponto. Baixando a dupla: ${EFEITOS[t]}.`]),
  ...COLECOES.map((t): [string, string] => [NOMES[t], `Coleção: ${TABELA[t].map((p, n) => (n ? `${n} = ${p}` : '')).filter(Boolean).join(', ')} pontos.`]),
  ...Object.entries(MULTIPLICA).map(([pote, alvo]): [string, string] => [NOMES[pote as Tipo], `+1 ponto por carta de ${NOMES[alvo!]}.`]),
  [NOMES.vagalume, 'Soma 1 ponto por carta da sua cor mais numerosa.'],
];
