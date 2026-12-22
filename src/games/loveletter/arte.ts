import type { CartaId } from '../../../games/loveletter/cartas';

const imagens = import.meta.glob('../../../assets/loveletter/*.jpg', { eager: true, import: 'default' }) as Record<string, string>;
const img = (n: string) => imagens[`../../../assets/loveletter/${n}.jpg`];

export const verso = img('verso');
/** O Guarda muda de arte no baralho de 5-8 jogadores (o numero de copias impresso muda). */
export const arte = (c: CartaId, grande = false) => img(c === 'guarda' && grande ? 'guarda2' : c);
