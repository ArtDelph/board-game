/** Cartas próprias deste site (animais do Brasil, padrões e pontos nossos). */

/** a = água, c = campo, t = árvore, m = montanha, p = prédio; o número é a altura. */
export type Req = 'a' | 'c' | 'p' | 't1' | 't2' | 't3' | 'm1' | 'm2' | 'm3';
export type Hex = [q: number, r: number];
export interface Carta { id: string; nome: string; pontos: number[]; padrao: { h: Hex; req: Req }[] }

const DIR: Record<string, Hex> = {
  A: [1, 0], B: [1, -1], C: [0, -1], D: [-1, 0], E: [-1, 1], F: [0, 1], AA: [2, 0], AB: [2, -1], DD: [-2, 0],
};
/** O primeiro hexágono é onde o animal fica; `resto` é "DIR:req". */
const carta = (id: string, nome: string, pontos: number[], alvo: Req, ...resto: string[]): Carta => ({
  id, nome, pontos,
  padrao: [{ h: [0, 0], req: alvo }, ...resto.map((s) => { const [d, req] = s.split(':'); return { h: DIR[d], req: req as Req }; })],
});

export const ANIMAIS: Carta[] = [
  carta('tucano', 'Tucano', [4, 9, 15], 't2', 'A:c', 'AA:c'),
  carta('preguica', 'Preguiça', [5, 11, 18], 't3', 'A:a'),
  carta('mico', 'Mico-leão', [4, 9, 14], 't2', 'A:t2'),
  carta('arara', 'Arara', [6, 13], 't3', 'A:m2'),
  carta('beija-flor', 'Beija-flor', [2, 5, 9, 14], 't1', 'A:c'),
  carta('jiboia', 'Jiboia', [5, 11, 18], 't2', 'A:a', 'B:a'),
  carta('tie', 'Tiê-sangue', [4, 9, 15], 't1', 'A:p'),
  carta('harpia', 'Harpia', [6, 14], 'm3', 'A:t2'),
  carta('moco', 'Mocó', [3, 7, 11, 16], 'm1', 'A:c'),
  carta('sussuarana', 'Sussuarana', [5, 11, 18], 'm2', 'A:t1', 'AA:c'),
  carta('andorinhao', 'Andorinhão', [4, 9, 15], 'm2', 'A:a'),
  carta('teiu', 'Teiú', [3, 7, 12, 17], 'm1', 'A:a'),
  carta('urubu-rei', 'Urubu-rei', [7, 16], 'm3', 'A:m1', 'B:c'),
  carta('gato-mourisco', 'Gato-mourisco', [4, 10, 16], 'm2', 'A:m2'),
  carta('tamandua', 'Tamanduá', [4, 9, 15], 'c', 'A:t1', 'D:t1'),
  carta('ema', 'Ema', [3, 7, 12, 17], 'c', 'A:c', 'F:a'),
  carta('tatu', 'Tatu', [3, 6, 10, 15], 'c', 'A:m1'),
  carta('seriema', 'Seriema', [4, 9, 15], 'c', 'A:c', 'AA:t2'),
  carta('lobo-guara', 'Lobo-guará', [5, 11, 18], 'c', 'A:c', 'B:t2'),
  carta('buraqueira', 'Coruja-buraqueira', [3, 7, 12, 17], 'c', 'A:p'),
  carta('joao-de-barro', 'João-de-barro', [4, 9, 15], 'p', 'A:t1', 'D:c'),
  carta('gamba', 'Gambá', [5, 11, 18], 'p', 'A:t2'),
  carta('morcego', 'Morcego', [5, 12], 'p', 'A:m3'),
  carta('cambacica', 'Cambacica', [3, 7, 12, 17], 'p', 'A:c'),
  carta('sagui', 'Sagui', [5, 11, 18], 'p', 'A:t2', 'B:p'),
  carta('capivara', 'Capivara', [3, 7, 11, 16], 'a', 'A:c'),
  carta('jacare', 'Jacaré', [4, 10, 16], 'a', 'A:a', 'AB:c'),
  carta('boto', 'Boto', [4, 9, 15], 'a', 'A:a', 'D:a'),
  carta('tartaruga', 'Tartaruga', [3, 7, 12, 17], 'a', 'A:m1'),
  carta('garca', 'Garça', [3, 7, 12, 17], 'a', 'A:t1'),
  carta('lontra', 'Lontra', [5, 11, 18], 'a', 'A:t2', 'B:a'),
  carta('sapo', 'Sapo', [2, 5, 9, 14], 'a', 'A:p'),
];

export interface Contagem { arvores: number[]; montanhas: number[]; predios: number; prediosValidos: number; agua: number; campos: number[]; grupos: number[] }
export interface Espirito extends Carta { texto: string; vale: (c: Contagem) => number }

const espirito = (id: string, nome: string, texto: string, vale: (c: Contagem) => number, alvo: Req, ...resto: string[]): Espirito =>
  ({ ...carta(id, nome, [0], alvo, ...resto), texto, vale });

export const ESPIRITOS: Espirito[] = [
  espirito('curupira', 'Curupira', '2 pontos por árvore', (c) => 2 * c.arvores.length, 't2', 'A:t1', 'B:t1'),
  espirito('iara', 'Iara', '2 pontos por peça de água', (c) => 2 * c.agua, 'a', 'A:a', 'AA:a'),
  espirito('boitata', 'Boitatá', '5 pontos por campo (2+ peças)', (c) => 5 * c.campos.filter((n) => n >= 2).length, 'c', 'A:c', 'B:c'),
  espirito('caipora', 'Caipora', '5 pontos por grupo isolado de peças', (c) => 5 * c.grupos.length, 'c', 'A:t2'),
  espirito('saci', 'Saci', '4 pontos por prédio', (c) => 4 * c.predios, 'p', 'A:p'),
  espirito('mapinguari', 'Mapinguari', '4 pontos por montanha de altura 2 ou 3', (c) => 4 * c.montanhas.filter((h) => h >= 2).length, 'm2', 'A:c'),
  espirito('anhanga', 'Anhangá', '3 pontos por montanha', (c) => 3 * c.montanhas.length, 'm2', 'A:m1'),
  espirito('matinta', 'Matinta', '4 pontos por prédio que pontua', (c) => 4 * c.prediosValidos, 'p', 'A:a'),
  espirito('cobra-grande', 'Cobra-grande', '1 ponto por peça de água e por campo', (c) => c.agua + c.campos.length, 'a', 'A:a', 'B:c'),
  espirito('uirapuru', 'Uirapuru', '5 pontos por árvore de altura 3', (c) => 5 * c.arvores.filter((h) => h === 3).length, 't3', 'A:c'),
];
