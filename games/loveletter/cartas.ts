// Love Letter Premium (Seiji Kanai / AEG). 16 cartas para 2-4 jogadores; 32 para 5-8.
export type CartaId =
  | 'assassino' | 'bufao' | 'guarda' | 'padre' | 'cardeal' | 'barao' | 'baronesa' | 'aia' | 'bajulador'
  | 'principe' | 'conde' | 'rei' | 'comandante' | 'condessa' | 'rainha' | 'princesa' | 'bispo';

export interface Carta { valor: number; nome: string; base: number; premium: number; texto: string }

export const CARTAS: Record<CartaId, Carta> = {
  assassino: { valor: 0, nome: 'Assassino', base: 0, premium: 1, texto: 'Fica na mão: se um Guarda escolher você, quem jogou o Guarda sai da rodada. Depois descarte o Assassino e compre outra.' },
  bufao: { valor: 0, nome: 'Bufão', base: 0, premium: 1, texto: 'Dê a ficha de Bufão a outro jogador. Se ele vencer a rodada, você ganha uma ficha de afeto.' },
  guarda: { valor: 1, nome: 'Guarda', base: 5, premium: 8, texto: 'Escolha outro jogador e diga um número (menos 1). Se ele tiver essa carta, sai da rodada.' },
  padre: { valor: 2, nome: 'Padre', base: 2, premium: 2, texto: 'Olhe, em segredo, a carta da mão de outro jogador.' },
  cardeal: { valor: 2, nome: 'Cardeal', base: 0, premium: 2, texto: 'Dois jogadores (você pode ser um) trocam de mão. Depois olhe a carta de um deles.' },
  barao: { valor: 3, nome: 'Barão', base: 2, premium: 2, texto: 'Compare em segredo sua mão com a de outro jogador. O menor valor sai da rodada.' },
  baronesa: { valor: 3, nome: 'Baronesa', base: 0, premium: 2, texto: 'Olhe a mão de um ou dois outros jogadores.' },
  aia: { valor: 4, nome: 'Aia', base: 2, premium: 2, texto: 'Até seu próximo turno, cartas dos outros não afetam você.' },
  bajulador: { valor: 4, nome: 'Bajulador', base: 0, premium: 2, texto: 'Escolha um jogador (pode ser você). Se a próxima carta escolher alguém, tem de escolher ele.' },
  principe: { valor: 5, nome: 'Príncipe', base: 2, premium: 2, texto: 'Um jogador (pode ser você) descarta a mão e compra outra carta.' },
  conde: { valor: 5, nome: 'Conde', base: 0, premium: 2, texto: 'No seu descarte ao fim da rodada: +1 no valor da carta da sua mão.' },
  rei: { valor: 6, nome: 'Rei', base: 1, premium: 1, texto: 'Troque de mão com outro jogador.' },
  comandante: { valor: 6, nome: 'Comandante', base: 0, premium: 1, texto: 'Se você sair da rodada com ele no seu descarte, ganha uma ficha de afeto.' },
  condessa: { valor: 7, nome: 'Condessa', base: 1, premium: 1, texto: 'Se tiver também o Rei ou o Príncipe, é obrigado a descartá-la.' },
  rainha: { valor: 7, nome: 'Rainha Viúva', base: 0, premium: 1, texto: 'Compare em segredo sua mão com a de outro jogador. O MAIOR valor sai da rodada.' },
  princesa: { valor: 8, nome: 'Princesa', base: 1, premium: 1, texto: 'Se você descartar esta carta por qualquer motivo, sai da rodada.' },
  bispo: { valor: 9, nome: 'Bispo', base: 0, premium: 1, texto: 'Diga um número (menos 1) e um jogador: acertando, ganha uma ficha de afeto. No fim da rodada a Princesa vence o Bispo.' },
};

export const IDS = Object.keys(CARTAS) as CartaId[];
export const fichasParaVencer = (n: number) => (n === 2 ? 7 : n === 3 ? 5 : 4);
export const cartasDoBaralho = (n: number) => IDS.filter((id) => (n > 4 ? CARTAS[id].premium : CARTAS[id].base) > 0);
export const copias = (id: CartaId, n: number) => (n > 4 ? CARTAS[id].premium : CARTAS[id].base);
/** Numeros que o Guarda e o Bispo podem dizer (todos os valores do baralho, menos 1). */
export const numeros = (n: number) => [...new Set(cartasDoBaralho(n).map((id) => CARTAS[id].valor))].filter((v) => v !== 1).sort((a, b) => a - b);
