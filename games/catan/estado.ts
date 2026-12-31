// Tipos, constantes e utilitarios de mao. Sem regras aqui.
import { geo, type Coord, type Geo } from './geo';
import type { Cavaleiro, Pendencia, Trilha } from './cidades';
import type { CenarioTB, Mercadores } from './mercadores';
import type { CenarioEP, Explorar } from './exploradores';

export const RECURSOS = ['madeira', 'barro', 'la', 'trigo', 'ferro'] as const;
export type Recurso = (typeof RECURSOS)[number];
export type Mao = Partial<Record<string, number>>;
export type Terreno = 'mata' | 'barreiro' | 'pasto' | 'roca' | 'serra' | 'sertao' | 'mar' | 'ouro' | 'nevoa' | 'lago' | 'pantano' | 'oasis' | 'cardume' | 'fazenda' | 'conselho';
export const PRODUTO: Partial<Record<Terreno, Recurso>> = { mata: 'madeira', barreiro: 'barro', pasto: 'la', roca: 'trigo', serra: 'ferro' };
export const NOME: Record<string, string> = { madeira: 'madeira', barro: 'barro', la: 'lã', trigo: 'trigo', ferro: 'ferro', papel: 'papel', pano: 'pano', moeda: 'moeda' };

export interface Tile extends Coord { t: Terreno; n: number }
export interface Porto { e: number; t: Recurso | '3' }

export type Carta = 'vaqueiro' | 'estradas' | 'fartura' | 'atravessador' | 'marco';
export interface CartaNaMao { c: Carta; turno: number }

export const CUSTOS: Record<'estrada' | 'vila' | 'cidade' | 'carta' | 'navio', Mao> = {
  estrada: { barro: 1, madeira: 1 },
  vila: { barro: 1, madeira: 1, la: 1, trigo: 1 },
  cidade: { ferro: 3, trigo: 2 },
  carta: { ferro: 1, la: 1, trigo: 1 },
  navio: { la: 1, madeira: 1 },
};

export interface Jogador {
  res: Mao;
  dev: CartaNaMao[];
  /** Vaqueiros ja jogados. */
  vaq: number;
  estoque: { estrada: number; vila: number; cidade: number; navio: number; muralha: number };
  // ---- Cidades e Cavaleiros ----
  prog: string[];
  nProg?: number;
  /** Pontos de defensor e cartas de ponto. */
  vp: number;
  nivel: Record<Trilha, number>;
  /** Preenchidos pelo playerView nas maos alheias. */
  nRes?: number;
  nDev?: number;
}

export type Fase = 'inicio' | 'rolar' | 'acao' | 'descarte' | 'onca' | 'ouro' | 'escolha' | 'voto' | 'encerrar' | 'movimento';

export interface Oferta {
  dar: Mao;
  quer: Mao;
  /** 'sim' | 'nao' | contraproposta, do ponto de vista de quem responde. */
  resp: Record<string, 'sim' | 'nao' | { dar: Mao; quer: Mao }>;
}

export interface Config { mapa: 'sorteado' | 'primeira'; meta: number; expansao: 'base' | 'mar' | 'cidades' | 'mercadores' | 'exploradores'; cenario?: 'ilhas' | 'arquipelago' | 'neblina' | CenarioTB | CenarioEP; amigavel?: boolean; portosFortes?: boolean }

export interface Estado extends Mercadores {
  ex?: Explorar;
  /** Capitao dos Portos. */
  mestre: string | null;
  cfg: Config;
  n: number;
  tiles: Tile[];
  portos: Porto[];
  onca: number;
  /** `tombada`: peca de cidade usada como vila (sem peca de vila na reserva). */
  pv: Record<number, { p: string; k: 'vila' | 'cidade'; muralha?: boolean; tombada?: boolean }>;
  // ---- Cidades e Cavaleiros ----
  cav: Record<number, Cavaleiro>;
  metro: Partial<Record<Trilha, { p: string; v: number }>>;
  mascate: { p: string; h: number } | null;
  frota: string | null;
  barbaro: number;
  atacou: boolean;
  evento: 'navio' | Trilha | null;
  /** Soma dos dados cuja producao espera as escolhas do evento. */
  depois: number | null;
  pend: Pendencia[];
  aposEscolha: Fase;
  aposDescarte: Fase;
  decks: Record<Trilha, string[]>;
  pa: Record<number, { p: string; k: 'estrada' | 'navio' | 'ponte' }>;
  // ---- Navegadores ----
  pirata: number | null;
  /** Hexes que permitem vila inicial (vazio = qualquer terra). */
  areaInicial: number[];
  nevoa: { t: Terreno; n: number }[];
  ilha: number[];
  casa: Record<string, number[]>;
  /** Ilhas novas ja premiadas, por jogador. */
  premios: Record<string, number[]>;
  /** Navios feitos nesta vez (nao podem mover). */
  novos: number[];
  moveuNavio: boolean;
  /** Escolhas de garimpo pendentes e fase para voltar. */
  ouro: Record<string, number>;
  aposOuro: Fase;
  jog: Record<string, Jogador>;
  banco: Mao;
  baralho: Carta[];
  fase: Fase;
  turno: number;
  /** Dono da vez (modo em duplas: o jogador 1). */
  p1: string;
  /** Vez do jogador 2 (mesa de 5-6). */
  par: boolean;
  /** Preparacao: ordem de colocacao e vila que espera a estrada. */
  inicio: { ordem: string[]; i: number; vila: number | null } | null;
  dados: [number, number] | null;
  jogouDev: boolean;
  descartar: Record<string, number>;
  /** Para onde voltar depois de mover a onca. */
  volta: 'rolar' | 'acao';
  /** Estradas de graca pendentes. */
  gratis: number;
  oferta: Oferta | null;
  caminho: string | null;
  comitiva: string | null;
  log: string[];
  vencedor: string | null;
}

export const geoDe = (G: Estado): Geo => geo(G.tiles);

export const qtd = (m: Mao) => Object.values(m).reduce<number>((s, n) => s + (n ?? 0), 0);
export const tem = (m: Mao, custo: Mao) => Object.entries(custo).every(([k, n]) => (m[k] ?? 0) >= (n ?? 0));
export function somar(a: Mao, b: Mao, sinal = 1) {
  for (const [k, n] of Object.entries(b)) a[k] = (a[k] ?? 0) + sinal * (n ?? 0);
}
/** Move cartas de uma pilha para outra. */
export function transferir(de: Mao, para: Mao, cartas: Mao) {
  somar(de, cartas, -1);
  somar(para, cartas);
}
/** Mao vinda do cliente: so chaves conhecidas e inteiros positivos. */
export function maoValida(m: unknown, chaves: readonly string[] = RECURSOS): m is Mao {
  return !!m && typeof m === 'object' && Object.entries(m as Mao).every(([k, n]) => chaves.includes(k) && Number.isInteger(n) && (n as number) >= 0);
}

export function anotar(G: Estado, msg: string) {
  G.log.push(msg);
  if (G.log.length > 80) G.log.shift();
}
