export const PACOTES: Record<string, { nome: string; itens: string[] }> = {
  classico: { nome: 'Clássico (8)', itens: ['Nome', 'Animal', 'Cor', 'Fruta', 'Objeto', 'Cidade ou país', 'Comida', 'Profissão'] },
  rapido: { nome: 'Rápido (5)', itens: ['Nome', 'Animal', 'Objeto', 'Comida', 'Lugar'] },
  cultura: { nome: 'Cultura (8)', itens: ['Filme', 'Série ou novela', 'Cantor ou banda', 'Música', 'Famoso', 'Marca', 'Time', 'Personagem'] },
  zoeira: { nome: 'Zoeira (8)', itens: ['Nome', 'Desculpa para faltar', 'Apelido', 'Tem na geladeira', 'Mico', 'Minha sogra é…', 'Presente ruim', 'Xingamento leve'] },
};
/** Sem as letras quase impossíveis (H, K, Q, U, W, X, Y, Z). */
export const LETRAS = [...'ABCDEFGIJLMNOPRSTV'];
