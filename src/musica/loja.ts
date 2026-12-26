import { useSyncExternalStore } from 'react';

/** Liga o painel da playlist (montado em main.tsx) aos botões que o abrem (chat e tela do grupo). */
let estado = { aberto: false, tocando: false };
const ouvintes = new Set<() => void>();
export function mudarMusica(novo: Partial<typeof estado>) {
  const n = { ...estado, ...novo };
  if (n.aberto === estado.aberto && n.tocando === estado.tocando) return;
  estado = n;
  ouvintes.forEach((f) => f());
}
export const useMusica = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, () => estado, () => estado);
