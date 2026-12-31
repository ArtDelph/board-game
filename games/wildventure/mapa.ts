// Mapa próprio: três trilhas saem da Vila e só se anda para longe dela.
import type { Especie } from './cartas';

export type Encanto = 'sol' | 'lua' | 'estrela';
export const NOME_ENCANTO: Record<Encanto, string> = { sol: 'Sol', lua: 'Lua', estrela: 'Estrela' };
export const SIMBOLO: Record<Encanto, string> = { sol: '☀', lua: '☾', estrela: '★' };

export type Premio =
  | { t: 'moedas'; n: number }
  | { t: 'compra'; n: number }
  | { t: 'inicial'; especie: Especie }
  | { t: 'bau'; bau: 'ferro' | 'ouro' | 'rubi' };

export type Ficha = { t: 'ouro' } | { t: 'cinco' } | { t: 'ninho' } | { t: 'encanto'; encanto: Encanto; n: number };

export interface Casa { x: number; y: number; premio: Premio | null; prox: string[] }

const moedas = (n: number): Premio => ({ t: 'moedas', n });
const compra = (n: number): Premio => ({ t: 'compra', n });
const inicial = (especie: Especie): Premio => ({ t: 'inicial', especie });
const bau = (b: 'ferro' | 'ouro' | 'rubi'): Premio => ({ t: 'bau', bau: b });
const c = (x: number, y: number, premio: Premio | null, ...prox: string[]): Casa => ({ x, y, premio, prox });

export const VILA = 'vila';
export const MAPA: Record<string, Casa> = {
  vila: c(50, 92, null, 'a1', 'b1', 'c1'),
  a1: c(33, 84, moedas(2), 'a2'),
  a2: c(19, 72, compra(1), 'a3'),
  a3: c(17, 56, moedas(3), 'a4', 'd4'),
  a4: c(8, 41, inicial('coelho'), 'a5'),
  a5: c(8, 24, bau('ferro')),
  d4: c(27, 43, inicial('sapo'), 'd5'),
  d5: c(24, 27, compra(2), 'd6'),
  d6: c(27, 10, bau('rubi')),
  b1: c(50, 77, compra(1), 'b2'),
  b2: c(46, 63, inicial('sapo'), 'b3'),
  b3: c(52, 50, moedas(2), 'b4'),
  b4: c(45, 37, compra(1), 'b5'),
  b5: c(52, 23, moedas(4), 'b6'),
  b6: c(47, 8, bau('ferro')),
  c1: c(67, 84, inicial('corvo'), 'c2'),
  c2: c(81, 72, moedas(3), 'c3'),
  c3: c(83, 56, compra(1), 'c4', 'e4'),
  c4: c(73, 43, moedas(2), 'c5'),
  c5: c(73, 24, bau('rubi')),
  e4: c(92, 42, moedas(3), 'e5'),
  e5: c(92, 26, inicial('coelho'), 'e6'),
  e6: c(88, 9, bau('ferro')),
};

export const fichasIniciais = (): Record<string, Ficha> => ({
  a5: { t: 'ouro' },
  a3: { t: 'cinco' },
  c2: { t: 'cinco' },
  a2: { t: 'ninho' },
  b4: { t: 'ninho' },
  c3: { t: 'ninho' },
  b3: { t: 'encanto', encanto: 'lua', n: 2 },
  c4: { t: 'encanto', encanto: 'estrela', n: 2 },
});

/** Casas ao alcance de 1 a n passos, sempre para longe da Vila. */
export function destinos(de: string, n: number): string[] {
  const vistas = new Set<string>();
  let frente = [de];
  for (let i = 0; i < n && frente.length; i++) {
    frente = frente.flatMap((id) => MAPA[id].prox);
    frente.forEach((id) => vistas.add(id));
  }
  return [...vistas];
}
