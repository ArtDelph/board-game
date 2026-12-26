/** Naipes: 0 Rio, 1 Mata, 2 Céu, 3 Lume (trunfo). Carta = naipe * 100 + valor. */
export const NAIPES = ['Rio', 'Mata', 'Céu', 'Lume'] as const;
export const LUME = 3;
export const naipe = (c: number) => Math.floor(c / 100);
export const valor = (c: number) => c % 100;
export const nomeCarta = (c: number) => `${NAIPES[naipe(c)]} ${valor(c)}`;
/** A partir deste valor a carta conta como "alta" no rádio (os Lumes mudam com a mesa). */
export const alta = (s: number, n: number) => (s === LUME ? TAMANHO[n].lume - 1 : 7);

/** Maior valor dos naipes e dos Lumes: assim o baralho se divide por igual (30, 32 e 35 cartas). */
export const TAMANHO: Record<number, { cor: number; lume: number }> = { 3: { cor: 9, lume: 3 }, 4: { cor: 9, lume: 5 }, 5: { cor: 10, lume: 5 } };
export const baralho = (n: number) => [0, 1, 2, 3].flatMap((s) => Array.from({ length: s === LUME ? TAMANHO[n].lume : TAMANHO[n].cor }, (_, i) => s * 100 + i + 1));

export type Tipo = 'capturar' | 'vazas' | 'naipe' | 'seco' | 'primeira' | 'ultima' | 'nenhuma';
export interface Fase { nome: string; missoes: Tipo[]; /** Capturas numeradas em ordem. */ ordem?: boolean; /** Rádios da equipe; sem isso, um por pessoa. */ radios?: number }

export const FASES: Fase[] = [
  { nome: 'Porto da partida', missoes: ['capturar'] },
  { nome: 'Águas calmas', missoes: ['capturar', 'capturar'] },
  { nome: 'Trilha das castanheiras', missoes: ['naipe', 'capturar'] },
  { nome: 'Corredeiras', missoes: ['capturar', 'capturar'], ordem: true },
  { nome: 'Acampamento na várzea', missoes: ['vazas', 'capturar'] },
  { nome: 'Mata fechada', missoes: ['seco', 'capturar', 'capturar'] },
  { nome: 'Noite de temporal', missoes: ['primeira', 'ultima', 'capturar'] },
  { nome: 'Pedral escondido', missoes: ['nenhuma', 'naipe', 'capturar', 'capturar'], radios: 2 },
  { nome: 'Cachoeira alta', missoes: ['capturar', 'capturar', 'capturar'], ordem: true, radios: 2 },
  { nome: 'Nascente perdida', missoes: ['vazas', 'seco', 'ultima', 'capturar', 'capturar'], radios: 1 },
];
