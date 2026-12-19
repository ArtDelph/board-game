import { CartaFrente } from './CartaFrente';
import { CartaVerso } from './CartaVerso';
import { CartaFoto, CartaVersoFoto, img, tokensFoto } from './CartaFoto';
import { Icone } from './Icones';
import { Moeda } from './Moeda';
import { tokensClassico, type TokensArte } from './tokens';

export { CartaFrente, CartaVerso, Moeda, Icone, tokensClassico, img };
export type { TokensArte };
export type { IconeId } from './Icones';

export interface ConjuntoArte {
  tokens: TokensArte;
  CartaFrente: typeof CartaFrente | typeof CartaFoto;
  CartaVerso: typeof CartaVerso | typeof CartaVersoFoto;
  Moeda: typeof Moeda;
  Icone: typeof Icone;
}

// Arte por id de tema (TemaCoup.id). Skin novo: registre outro conjunto aqui.
export const ARTE_POR_TEMA: Record<string, ConjuntoArte> = {
  classico: { tokens: tokensClassico, CartaFrente, CartaVerso, Moeda, Icone },
  // Fotos das cartas reais (2a edicao Funbox); fallback desenhado no mesmo estilo.
  funbox: { tokens: tokensFoto, CartaFrente: CartaFoto, CartaVerso: CartaVersoFoto, Moeda, Icone },
};

export function arteDoTema(temaId: string): ConjuntoArte {
  return ARTE_POR_TEMA[temaId] ?? ARTE_POR_TEMA.classico;
}
