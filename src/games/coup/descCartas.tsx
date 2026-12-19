import type { CartaId } from '../../../games/coup/content/cartas';

/** O que cada personagem faz (resumo do manual). */
export const descCarta: Record<CartaId, { acao: string; bloqueia: string }> = {
  duque: { acao: 'Taxar: pega 3 moedas do Tesouro.', bloqueia: 'Bloqueia a Ajuda Externa.' },
  assassino: { acao: 'Assassinar: paga 3 moedas e o alvo perde 1 influência.', bloqueia: 'Pode ser bloqueado pela Condessa.' },
  capitao: { acao: 'Extorquir: pega 2 moedas de outro jogador.', bloqueia: 'Bloqueia Extorquir.' },
  embaixador: { acao: 'Trocar: compra 2 cartas da Corte, escolhe e devolve o excedente.', bloqueia: 'Bloqueia Extorquir.' },
  condessa: { acao: 'Não tem ação própria.', bloqueia: 'Bloqueia Assassinar.' },
  inquisidor: { acao: 'Trocar (compra 1 carta) ou Examinar a carta de um alvo.', bloqueia: 'Bloqueia Extorquir.' },
};
