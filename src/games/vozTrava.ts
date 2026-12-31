// Trava do microfone pedida por um jogo (ex.: Mordaca do Bang!). Vale para a voz da sala e a do grupo.
import { useSyncExternalStore } from 'react';

let travada = false;
const ouvintes = new Set<() => void>();
export function travarVoz(v: boolean) {
  if (v === travada) return;
  travada = v;
  ouvintes.forEach((f) => f());
}
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const useVozTravada = () => useSyncExternalStore(assinar, () => travada, () => false);
