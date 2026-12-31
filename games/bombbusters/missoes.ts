import { OFICIAIS, PRIMEIRO_ID } from './oficial/dados';

/** Campanha do Fio a Fio: missões nossas, cada uma montada com as regras abaixo. */
export type TipoDica = 'valor' | 'paridade' | 'contagem' | 'nao';

export interface Missao {
  id: number;
  area: string;
  nome: string;
  texto: string;
  /** Números de 1 a `max`, quatro fios de cada. */
  max: number;
  /** [no painel, posições marcadas]. Marcadas > no painel = "x de y". */
  desencapados: [number, number];
  /** Sempre par: eles se cortam entre si. */
  enrolados: [number, number];
  /** Somado ao limite de curtos. */
  folga?: number;
  dica?: TipoDica;
  /** Dicas iniciais por jogador (padrão 1). */
  dicas?: number;
  capitaoMudo?: boolean;
  semEquip?: boolean;
  semPoder?: boolean;
  /** Um número sorteado precisa sair inteiro antes dos outros. */
  mestre?: boolean;
  /** Não se pode repetir o número da jogada anterior. */
  alterna?: boolean;
  /** Só dá para apontar os dois primeiros ou os dois últimos fios inteiros de cada suporte. */
  pontas?: boolean;
  /** O último fio de cada suporte fica fora de ordem, na ponta direita. */
  solto?: boolean;
  /** Turnos extras além de um por par de fios: limita a noite. */
  amanhecer?: number;
}

const m = (id: number, area: string, nome: string, max: number, desencapados: [number, number], enrolados: [number, number], texto: string, x: Partial<Missao> = {}): Missao =>
  ({ id, area, nome, max, desencapados, enrolados, texto, ...x });

const A = 'Bilheteria', B = 'Carrossel', C = 'Trem-fantasma', D = 'Montanha-russa', E = 'Roda-gigante';

export const PROPRIAS: Missao[] = [
  m(1, A, 'A lâmpada do guichê', 6, [0, 0], [0, 0], 'Só fios comuns. Aprendam a cortar em dupla e sozinho.', { folga: 1, dicas: 2 }),
  m(2, A, 'Catraca emperrada', 8, [0, 0], [2, 2], 'Aparecem os fios enrolados: entre eles, qualquer um combina com qualquer um.', { folga: 1 }),
  m(3, A, 'Cofre elétrico', 8, [1, 1], [0, 0], 'O primeiro fio desencapado. Cortar um deles encerra o turno de trabalho.', { folga: 1 }),
  m(4, A, 'Placar de preços', 10, [1, 1], [2, 2], 'Um pouco de tudo, com equipamentos na bancada.'),
  m(5, A, 'Fila de sábado', 10, [1, 1], [2, 3], 'Há três posições marcadas para os enrolados, mas só duas são de verdade.'),
  m(6, A, 'Inspeção do gerente', 12, [1, 1], [4, 4], 'Painel completo, quatro enrolados.'),
  m(7, B, 'Cavalinho manco', 10, [1, 2], [2, 2], 'Um desencapado, em uma de duas posições possíveis.'),
  m(8, B, 'Música fora do tom', 10, [1, 1], [2, 2], 'O medidor está ruim: as dicas só dizem se o número é par ou ímpar.', { dica: 'paridade', dicas: 2 }),
  m(9, B, 'Disjuntor-mestre', 10, [1, 1], [2, 2], 'Um número sorteado liga o disjuntor: cortem os quatro dele antes de mexer no resto.', { mestre: true }),
  m(10, B, 'Espelhos do teto', 10, [2, 2], [0, 0], 'O medidor agora conta: cada dica diz quantos fios daquele número o suporte tem.', { dica: 'contagem', dicas: 2 }),
  m(11, B, 'Volta sem repetir', 10, [1, 1], [2, 2], 'O motor esquenta: não repitam o número da jogada anterior.', { alterna: true }),
  m(12, B, 'Última volta', 12, [2, 2], [2, 3], 'O carrossel precisa rodar antes do sol nascer.', { amanhecer: 6 }),
  m(13, C, 'Luzes apagadas', 10, [2, 2], [0, 0], 'Ninguém dá dica antes de começar.', { dicas: 0, folga: 1 }),
  m(14, C, 'Fantasma do contrário', 10, [2, 2], [2, 2], 'As dicas saem ao avesso: dizem o que o fio NÃO é.', { dica: 'nao', dicas: 2, folga: 1 }),
  m(15, C, 'Capitão rouco', 11, [1, 2], [2, 2], 'Quem comanda perdeu a voz e não dá dica inicial.', { capitaoMudo: true }),
  m(16, C, 'Teia de cobre', 10, [2, 2], [4, 4], 'Cabos presos nas paredes: só as pontas de cada suporte estão ao alcance.', { pontas: true, folga: 1 }),
  m(17, C, 'Fio perdido', 10, [1, 1], [2, 2], 'Em cada suporte, o último fio foi encaixado fora de ordem (marcado com ?).', { solto: true }),
  m(18, C, 'Trilho assombrado', 12, [3, 3], [0, 0], 'Três desencapados no escuro.', { folga: 1 }),
  m(19, D, 'Subida lenta', 12, [2, 2], [2, 2], 'Sem equipamentos nesta: deixaram a maleta no carro.', { semEquip: true }),
  m(20, D, 'Queda livre', 12, [2, 3], [4, 4], 'Duas de três posições escondem perigo, e a noite é curta.', { amanhecer: 6 }),
  m(21, D, 'Looping', 12, [2, 2], [2, 3], 'Sem repetir número, e as dicas só mostram par ou ímpar.', { alterna: true, dica: 'paridade', dicas: 2 }),
  m(22, D, 'Freio de emergência', 12, [2, 2], [2, 2], 'O freio é o disjuntor-mestre, com o relógio correndo.', { mestre: true, amanhecer: 8 }),
  m(23, D, 'Carrinho solto', 12, [2, 3], [2, 2], 'Fios fora de ordem em cada suporte.', { solto: true, folga: 1 }),
  m(24, D, 'Sem crachá', 12, [2, 2], [4, 4], 'A turma não pode usar as habilidades pessoais.', { semPoder: true }),
  m(25, E, 'Primeiro assento', 12, [3, 3], [2, 2], 'A roda é alta e o painel é grande.'),
  m(26, E, 'Vento forte', 12, [2, 3], [4, 4], 'Só as pontas alcançam, sem repetir número.', { pontas: true, alterna: true, folga: 1 }),
  m(27, E, 'Cabine do alto', 12, [3, 3], [2, 3], 'Sem equipamentos e sem dica inicial.', { semEquip: true, dicas: 0, folga: 1 }),
  m(28, E, 'Engrenagem', 12, [3, 3], [4, 4], 'Dicas ao avesso com o relógio correndo.', { dica: 'nao', dicas: 2, amanhecer: 10, folga: 1 }),
  m(29, E, 'Céu clareando', 12, [3, 4], [4, 4], 'Mestre, fio solto e pouco tempo.', { mestre: true, solto: true, amanhecer: 10, folga: 1 }),
  m(30, E, 'O parque abre às oito', 12, [4, 4], [4, 4], 'Tudo o que vocês sabem, de uma vez. Boa sorte.', { capitaoMudo: true, amanhecer: 10, folga: 1 }),
];

/** A sala lista as duas campanhas juntas; a oficial (ids 101+) tem motor próprio. */
export const MISSOES: Missao[] = [
  ...PROPRIAS,
  ...OFICIAIS.map((o) => m(PRIMEIRO_ID + o.n, `Oficial ${o.n}`, o.nome, o.azul, o.vermelho, o.amarelo, o.texto)),
];

export const missao = (id: unknown): Missao => MISSOES.find((x) => x.id === Number(id)) ?? MISSOES[0];
