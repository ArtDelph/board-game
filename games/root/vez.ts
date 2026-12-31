// Quem precisa agir agora. Sem importar o motor, para o aviso de "sua vez" (todos ficam ativos no boardgame.io).
import type { Estado } from './estado';

export const vezNoRoot = (G: Estado, eu: string) =>
  !G.vencedor && (G.pendente.length ? G.pendente[0].quem === eu : !G.batalha && G.fase !== 'preparo' && G.vez === eu);
