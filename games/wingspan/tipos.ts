/** Alimentos: i inseto, s semente, p peixe, f fruta, r roedor, n néctar (só com Oceania). */
export type Comida = 'i' | 's' | 'p' | 'f' | 'r' | 'n';
/** Habitats: f floresta, c campo, a alagado. */
export type Hab = 'f' | 'c' | 'a';
/** Ninhos: t taça, p plataforma, c cavidade, s solo, e estrela (curinga). */
export type Ninho = 't' | 'p' | 'c' | 's' | 'e';
export type Pacote = 'base' | 'europa' | 'oceania' | 'asia' | 'americas';

export interface Ave {
  id: string;
  nome: string;
  latim: string;
  habitats: Hab[];
  /** Cada item é uma ficha a pagar; "p/r" aceita uma das duas; "*" aceita qualquer. */
  custo: string[];
  pontos: number;
  ninho: Ninho;
  ovos: number;
  /** Envergadura em cm. */
  env: number;
  /** "" sem poder; senão "quando:tipo:arg:arg". quando: m ativada, b ao jogar, r entre turnos, f fim de rodada, j fim de jogo. */
  poder: string;
  pacote: Pacote;
}

export interface Vaga { ave: string; ovos: number; guardada: number; sob: number; dupla?: boolean }

export interface Jogador {
  mao: string[];
  nMao?: number;
  comida: Record<Comida, number>;
  mapa: Record<Hab, Vaga[]>;
  bonus: string[];
  nBonus?: number;
  /** Turnos que restam na rodada. */
  cubos: number;
  /** Pontos ganhos em cada meta de rodada. */
  metas: number[];
  /** Aves de poder "entre turnos" já usadas desde o último turno próprio. */
  rosaUsada: string[];
  /** Ações feitas na rodada (cubos em cada linha; j = pôr ave). */
  acoes: Record<Hab | 'j', number>;
  /** Cartas a descartar no fim do turno. */
  descartar: number;
  /** Opções iniciais enquanto a mesa é montada. */
  inicial?: { bonus: string[] };
  pronto: boolean;
  /** Americas: beija-flor em cada fileira e posição nas 5 colunas da trilha. */
  bf?: Record<Hab, string | null>;
  trilha?: number[];
  /** Oceania: néctar gasto em cada fileira. */
  gasto?: Record<Hab, number>;
}

export interface Jardim { baralho: string[]; descarte: string[]; casas: (string | null)[]; devolvidos: string[] }
export interface Duet { mapa: (string | null)[]; reserva: Record<string, number> }

export interface Automa {
  dificuldade: 0 | 1 | 2;
  baralho: number[];
  descarte: number[];
  /** Aves viradas para cima (valem os pontos impressos). */
  abertas: string[];
  /** Quantidade de cartas viradas para baixo. */
  viradas: number;
  ovos: number;
  bonus: string;
  /** Cubos sobre a meta da rodada. */
  cubosMeta: number;
  metas: number[];
  cubos: number;
  gasto?: Record<Hab, number>;
}

export interface Opcao { id: string; txt: string }
export interface Pergunta { p: string; titulo: string; opcoes: Opcao[]; tipo: string; aves?: string[] }
export interface Tarefa { t: string; p: string; [k: string]: any }

export interface Placar { nectar?: number; beija?: number; mapa?: number; p: string; aves: number; bonus: number; metas: number; ovos: number; guardada: number; sob: number; total: number; sobra: number }

export interface Opcoes { dificuldade?: number; metaAzul?: boolean; europa?: boolean; oceania?: boolean; asia?: boolean; americas?: boolean; duet?: boolean }

export interface Estado {
  cfg: Required<Opcoes>;
  ordem: string[];
  jogadores: Record<string, Jogador>;
  automa: Automa | null;
  rodada: number;
  primeiro: number;
  vez: string;
  montando: boolean;
  baralho: string[];
  nBaralho?: number;
  descarte: string[];
  bandeja: string[];
  comedouro: string[];
  fora: string[];
  baralhoBonus: string[];
  metasRodada: string[];
  jardim: Jardim | null;
  duet: Duet | null;
  fila: Tarefa[];
  pergunta: Pergunta | null;
  log: string[];
  fim: { placar: Placar[]; vencedores: string[] } | null;
}

export interface Sorte { Shuffle<T>(a: T[]): T[]; D6(): number }

export const HABS: Hab[] = ['f', 'c', 'a'];
export const COMIDAS: Comida[] = ['i', 's', 'p', 'f', 'r'];
export const NOME_HAB: Record<Hab, string> = { f: 'floresta', c: 'campo', a: 'alagado' };
export const NOME_COMIDA: Record<Comida, string> = { i: 'inseto', s: 'semente', p: 'peixe', f: 'fruta', r: 'roedor', n: 'néctar' };
export const NOME_NINHO: Record<Ninho, string> = { t: 'taça', p: 'plataforma', c: 'cavidade', s: 'solo', e: 'estrela' };
export const AUTOMA = 'automa';
