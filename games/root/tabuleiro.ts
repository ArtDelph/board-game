// Mapa de outono (conferido na imagem do guia oficial) e trilhas dos tabuleiros de facção.
import type { Item, Naipe } from './cartas';
import { INVERNO, LAGO, MONTANHA } from './mapas';

export type Faccao = 'marquesa' | 'aguias' | 'alianca' | 'malandro' | 'corvos';
export type NaipeClareira = Exclude<Naipe, 'passaro'>;

export interface InfoClareira { naipe: NaipeClareira; vagas: number; ruina?: boolean }

export const CLAREIRAS: Record<number, InfoClareira> = {
  1: { naipe: 'raposa', vagas: 1 },
  2: { naipe: 'coelho', vagas: 2 },
  3: { naipe: 'rato', vagas: 2 },
  4: { naipe: 'coelho', vagas: 2, ruina: true },
  5: { naipe: 'rato', vagas: 2 },
  6: { naipe: 'raposa', vagas: 2, ruina: true },
  7: { naipe: 'rato', vagas: 3, ruina: true },
  8: { naipe: 'raposa', vagas: 2, ruina: true },
  9: { naipe: 'coelho', vagas: 1 },
  10: { naipe: 'raposa', vagas: 2 },
  11: { naipe: 'rato', vagas: 2 },
  12: { naipe: 'coelho', vagas: 1 },
};
export const IDS = Object.keys(CLAREIRAS).map(Number);
export const CANTOS = [1, 3, 9, 12];
export const OPOSTO: Record<number, number> = { 1: 12, 12: 1, 3: 9, 9: 3 };

export const CAMINHOS: [number, number][] = [
  [1, 2], [1, 4], [1, 5], [2, 3], [3, 4], [3, 8], [4, 6], [5, 6], [5, 9],
  [6, 7], [6, 9], [6, 11], [7, 8], [7, 12], [8, 12], [9, 10], [10, 11], [11, 12],
];
export const vizinhas = (c: number) => CAMINHOS.flatMap(([a, b]) => (a === c ? [b] : b === c ? [a] : []));

/** Clareiras que cercam cada floresta, em ordem (rios não dividem florestas no outono). */
export const FLORESTAS: number[][] = [
  [1, 2, 3, 4], [1, 4, 6, 5], [5, 6, 9], [6, 9, 10, 11], [3, 8, 7, 6, 4], [6, 7, 12, 11], [7, 8, 12],
];
const arestas = (f: number[]) => f.map((a, i) => [a, f[(i + 1) % f.length]].sort((x, y) => x - y).join('-'));
export const florestasVizinhas = (i: number) =>
  FLORESTAS.flatMap((f, k) => (k !== i && arestas(f).some((e) => arestas(FLORESTAS[i]).includes(e)) ? [k] : []));

export type MapaId = 'outono' | 'inverno' | 'lago' | 'montanha';
export interface DadosMapa {
  vagas: number[]; // por clareira 1..12, contando a da ruína
  ruinas: number[];
  caminhos: [number, number][];
  fechados: [number, number][]; // montanha
  rios: [number, number][]; // no lago, a margem entre clareiras costeiras
  costeiras: number[];
  cantos: number[];
  oposto: Record<number, number>;
  florestas: number[][];
  pos: Record<number, [number, number]>; // no desenho de 1216x1114
  matas: [number, number][]; // marcador de cada floresta
  passagem?: number; // montanha: clareira da torre
}
export const MAPAS: Record<MapaId, DadosMapa> = {
  outono: {
    vagas: IDS.map((i) => CLAREIRAS[i].vagas),
    ruinas: IDS.filter((i) => CLAREIRAS[i].ruina),
    caminhos: CAMINHOS, fechados: [], rios: [[2, 4], [4, 7], [7, 11], [11, 9]], costeiras: [], cantos: CANTOS, oposto: OPOSTO, florestas: FLORESTAS,
    pos: {
      1: [135, 145], 2: [630, 125], 3: [1055, 250], 4: [480, 325], 5: [125, 440], 6: [360, 610],
      7: [760, 525], 8: [1085, 575], 9: [125, 930], 10: [440, 990], 11: [700, 850], 12: [1035, 935],
    },
    matas: [[605, 265], [275, 380], [205, 660], [405, 845], [730, 390], [715, 710], [960, 680]],
  },
  inverno: INVERNO,
  lago: LAGO,
  montanha: { ...MONTANHA, passagem: 5 },
};
export const NOME_MAPA: Record<MapaId, string> = { outono: 'Outono', inverno: 'Inverno', lago: 'Lago', montanha: 'Montanha' };

// Trilhas: o índice é quantas peças daquele tipo já estão no mapa.
export const MADEIRA_CUSTO = [0, 1, 2, 3, 3, 4];
export const PV_PREDIO = {
  serraria: [0, 1, 2, 3, 4, 5],
  oficina: [0, 2, 2, 3, 4, 5],
  recrutador: [0, 1, 2, 3, 3, 4],
};
/** Poleiros: PV do Anoitecer com 1..7 poleiros no mapa. */
export const PV_POLEIRO = [0, 1, 2, 3, 4, 4, 5];
export const SIMPATIA_CUSTO = [1, 1, 1, 2, 2, 2, 3, 3, 3, 3];
export const SIMPATIA_PV = [0, 1, 1, 1, 2, 2, 3, 4, 4, 4];
/** Relacionamento do Malandro: ajudas para subir do nível i e PV ao chegar no seguinte. */
export const AJUDAS = [1, 2, 3];
export const PV_RELACAO = [1, 2, 2];

export const GUERREIROS: Record<Faccao, number> = { marquesa: 25, aguias: 20, alianca: 10, malandro: 0, corvos: 15 };
export const ALCANCE: Record<Faccao, number> = { marquesa: 10, aguias: 7, alianca: 3, malandro: 5, corvos: 3 };
export const ALCANCE_MINIMO: Record<number, number> = { 2: 17, 3: 18, 4: 21 };
export const SUPRIMENTO: Partial<Record<Item, number>> = { bolsa: 2, bota: 2, besta: 1, martelo: 1, espada: 2, bule: 2, moedas: 2 };
export const PERSONAGENS: Record<string, Item[]> = {
  ladrao: ['bota', 'tocha', 'bule', 'espada'],
  funileiro: ['bota', 'tocha', 'bolsa', 'martelo'],
  andarilho: ['bota', 'tocha', 'besta', 'espada'],
  // Expansões (Ribeirinhos e Pacote do Malandro)
  arbitro: ['bota', 'tocha', 'espada', 'espada'],
  patife: ['bota', 'bota', 'tocha', 'besta'],
  vagante: ['moedas', 'tocha', 'bota'],
  aventureiro: ['bota', 'tocha', 'martelo'],
  gaviao: ['moedas', 'tocha', 'espada', 'besta'],
  ronin: ['bota', 'bota', 'tocha', 'espada'],
  // Homeland
  trapaceiro: ['bota', 'bule', 'besta', 'tocha'],
  gladiador: ['bota', 'tocha', 'martelo'],
  carcereiro: ['bota', 'besta', 'tocha'],
};
export const ITENS_RUINA: Item[] = ['bolsa', 'bota', 'martelo', 'espada'];
