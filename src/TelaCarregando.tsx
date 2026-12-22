import type { ReactNode } from 'react';
import { Carregando } from './salaUi';

/** Tela de carregamento (cartas pulando). A mesma marcação está em index.html, antes do JS carregar. */
export function TelaCarregando({ texto = 'Arrumando a mesa…', children }: { texto?: string; children?: ReactNode }) {
  return (
    <main className="tela-carga">
      <div className="tela-carga__cartas" aria-hidden><i>♠</i><i>♥</i><i>♣</i></div>
      <h1>Mesa &amp; <em>Amigos</em></h1>
      <Carregando texto={texto} />
      {children}
    </main>
  );
}
