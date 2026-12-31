/** O que o usuário precisa apontar na tela para usar. */
export type Alvo = 'nada' | 'fioAlheio' | 'fioQualquer' | 'colegaNumero' | 'jogador';
export type EquipId = 'lanterna' | 'fita' | 'megafone' | 'testador' | 'esquadro' | 'contador' | 'luva' | 'pilha';

export const EQUIPAMENTOS: Record<EquipId, { nome: string; texto: string; alvo: Alvo }> = {
  lanterna: { nome: 'Lanterna', texto: 'Espie em segredo um fio de um colega.', alvo: 'fioAlheio' },
  fita: { nome: 'Fita isolante', texto: 'Apaga um curto do medidor.', alvo: 'nada' },
  megafone: { nome: 'Megafone', texto: 'Revela para todos o número de um fio comum de um colega.', alvo: 'fioAlheio' },
  testador: { nome: 'Ponta dupla', texto: 'No próximo corte, aponte dois fios do mesmo suporte: basta um combinar.', alvo: 'nada' },
  esquadro: { nome: 'Esquadro', texto: 'Diz se um fio e o vizinho à direita são iguais ou diferentes.', alvo: 'fioQualquer' },
  contador: { nome: 'Contador', texto: 'Um colega diz quantos fios de um número ainda tem.', alvo: 'colegaNumero' },
  luva: { nome: 'Luva de borracha', texto: 'Neste turno, um desencapado não derruba: conta só como curto.', alvo: 'nada' },
  pilha: { nome: 'Pilha nova', texto: 'Recarrega a habilidade de alguém da turma.', alvo: 'jogador' },
};

/** Personagem de cada assento; a habilidade é um equipamento usado 1x por missão. */
export const TURMA: { id: string; nome: string; poder: EquipId }[] = [
  { id: 'faisca', nome: 'Faísca, a capivara', poder: 'testador' },
  { id: 'tiao', nome: 'Tião, o tamanduá', poder: 'lanterna' },
  { id: 'bibi', nome: 'Bibi, a arara', poder: 'contador' },
  { id: 'zeca', nome: 'Zeca, o tatu', poder: 'luva' },
  { id: 'nina', nome: 'Nina, a lontra', poder: 'esquadro' },
];
