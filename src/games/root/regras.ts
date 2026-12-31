// Ensaia a jogada numa cópia do estado para ligar/desligar botões. O servidor continua decidindo.
import { jogada } from '../../../games/root/game';
import type { Estado, Rnd } from '../../../games/root/estado';

const RND: Rnd = { Die: () => 1, Shuffle: (a) => [...a] };

export function vale(G: Estado, pid: string, mov: Parameters<typeof jogada>[2]) {
  try {
    return jogada({ G: structuredClone(G), rnd: RND }, pid, mov);
  } catch {
    return true; // depende de informação escondida: deixa o servidor responder
  }
}
