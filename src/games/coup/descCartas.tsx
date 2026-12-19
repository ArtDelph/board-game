import type { CartaId } from '../../../games/coup/content/cartas';

/** O que cada personagem faz (resumo do manual). */
export const descCarta: Record<CartaId, { acao: string; bloqueia: string }> = {
  duque: { acao: 'Taxar: pega 3 moedas do Tesouro.', bloqueia: 'Bloqueia a Ajuda Externa.' },
  assassino: { acao: 'Assassinar: paga 3 moedas e o alvo perde 1 influência.', bloqueia: 'Pode ser bloqueado pela Condessa.' },
  capitao: { acao: 'Extorquir: pega 2 moedas de outro jogador.', bloqueia: 'Bloqueia Extorquir.' },
  embaixador: { acao: 'Trocar: compra 2 cartas da Corte, escolhe e devolve o excedente.', bloqueia: 'Bloqueia Extorquir.' },
  condessa: { acao: 'Não tem ação própria.', bloqueia: 'Bloqueia Assassinar.' },
  bufao: { acao: 'Desordem: compra 1 carta da Corte e 1 carta de um adversário (ele escolhe); pode trocar uma delas por uma sua; devolve uma à Corte e outra ao adversário.', bloqueia: 'Bloqueia Extorquir e Desordem.' },
  burocrata: { acao: 'Cooperação: pega 3 moedas do Tesouro e entrega 1 a um adversário.', bloqueia: 'Bloqueia Ajuda Externa (qualquer jogador).' },
  burgues: { acao: 'Dividendos: pega 4 moedas; outros podem declarar o Burguês e recebem 1 moeda cada (se não forem contestados com sucesso).', bloqueia: 'Não bloqueia nada.' },
  benfeitor: { acao: 'Redistribuição: tira 3 moedas de quem tem mais e dá a quem tem menos (empate: o jogador da vez decide).', bloqueia: 'Bloqueia Redistribuição (qualquer jogador).' },
  inquisidor: { acao: 'Trocar (compra 1 carta) ou Examinar a carta de um alvo.', bloqueia: 'Bloqueia Extorquir.' },
};
