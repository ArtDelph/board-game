// Conteúdo do duelo. Nomes e desenhos próprios; custos e efeitos seguem o jogo original (docs/duelo.md).

/** Madeira, Pedra, Barro (brutos); Seda e Tinta (finos). */
export type Rec = 'M' | 'P' | 'B' | 'S' | 'T';
export const NOME_REC: Record<Rec, string> = { M: 'madeira', P: 'pedra', B: 'barro', S: 'seda', T: 'tinta' };
export type Cor = 'marrom' | 'cinza' | 'vermelha' | 'azul' | 'verde' | 'amarela' | 'roxa';
export const NOME_COR: Record<Cor, string> = { marrom: 'Matéria', cinza: 'Ofício', vermelha: 'Guarda', azul: 'Cultura', verde: 'Saber', amarela: 'Comércio', roxa: 'Confraria' };
/** 7 símbolos de ciência (índices 1 a 7). */
export const SIMBOLOS = ['', 'Luneta', 'Balança', 'Ampulheta', 'Pilão', 'Compasso', 'Pena', 'Roda'];
export type Guilda = 'amarela' | 'brutos' | 'maravilhas' | 'azul' | 'verde' | 'moedas' | 'vermelha';

export interface Carta {
  id: string; nome: string; era: 1 | 2 | 3; cor: Cor; custo: string; moedas: number;
  prod?: string; escolha?: string; barato?: string; esc?: number; pts?: number; ganha?: number; simb?: number;
  /** Moedas ao construir, por carta destas cores (ou por maravilha feita). */
  por?: { o: Cor | 'maravilha'; n: number };
  guilda?: Guilda;
  /** De graça para quem tem esta carta. */
  elo?: string;
}

type Extra = Omit<Carta, 'id' | 'nome' | 'era' | 'cor' | 'custo' | 'moedas'>;
const c = (era: 1 | 2 | 3, cor: Cor, id: string, nome: string, custo: string, ex: Extra = {}): Carta =>
  ({ id, nome, era, cor, custo: custo.replace(/\d/g, ''), moedas: Number(custo.replace(/\D/g, '') || 0), ...ex });

export const CARTAS: Carta[] = [
  c(1, 'marrom', 'lenha', 'Lenhadores', '', { prod: 'M' }),
  c(1, 'marrom', 'pedreira', 'Pedreira', '', { prod: 'P' }),
  c(1, 'marrom', 'barreiro', 'Barreiro', '', { prod: 'B' }),
  c(1, 'marrom', 'serraria', 'Clareira', '1', { prod: 'M' }),
  c(1, 'marrom', 'lajedo', 'Lajedo', '1', { prod: 'P' }),
  c(1, 'marrom', 'olaria', 'Olaria', '1', { prod: 'B' }),
  c(1, 'cinza', 'casulos', 'Casulos', '1', { prod: 'S' }),
  c(1, 'cinza', 'tinteiro', 'Tinteiro', '1', { prod: 'T' }),
  c(1, 'vermelha', 'cavalarica', 'Cavalariça', 'M', { esc: 1 }),
  c(1, 'vermelha', 'quartel', 'Alojamento', 'B', { esc: 1 }),
  c(1, 'vermelha', 'palicada', 'Paliçada', '2', { esc: 1 }),
  c(1, 'vermelha', 'atalaia', 'Atalaia', '', { esc: 1 }),
  c(1, 'verde', 'escriba', 'Sala do Escriba', '2', { simb: 6 }),
  c(1, 'verde', 'oficina', 'Oficina', 'T', { simb: 5, pts: 1 }),
  c(1, 'verde', 'botica', 'Botica', '2', { simb: 4 }),
  c(1, 'verde', 'boticario', 'Curandeiro', 'S', { simb: 7, pts: 1 }),
  c(1, 'amarela', 'taverna', 'Venda', '', { ganha: 4 }),
  c(1, 'amarela', 'paiolpedra', 'Paiol de Pedra', '3', { barato: 'P' }),
  c(1, 'amarela', 'paiolbarro', 'Paiol de Barro', '3', { barato: 'B' }),
  c(1, 'amarela', 'paiolmadeira', 'Paiol de Madeira', '3', { barato: 'M' }),
  c(1, 'azul', 'teatro', 'Teatrinho', '', { pts: 3 }),
  c(1, 'azul', 'altar', 'Capela', '', { pts: 3 }),
  c(1, 'azul', 'banhos', 'Banhos', 'P', { pts: 3 }),

  c(2, 'marrom', 'engenho', 'Serra d’Água', '2', { prod: 'MM' }),
  c(2, 'marrom', 'cantaria', 'Cantaria', '2', { prod: 'PP' }),
  c(2, 'marrom', 'tijolaria', 'Tijolaria', '2', { prod: 'BB' }),
  c(2, 'cinza', 'tear', 'Tear', '', { prod: 'S' }),
  c(2, 'cinza', 'prensa', 'Secagem de Papel', '', { prod: 'T' }),
  c(2, 'vermelha', 'haras', 'Haras', 'BM', { esc: 1, elo: 'cavalarica' }),
  c(2, 'vermelha', 'caserna', 'Caserna', '3', { esc: 1, elo: 'quartel' }),
  c(2, 'vermelha', 'muralha', 'Muralha', 'PP', { esc: 2 }),
  c(2, 'vermelha', 'arcos', 'Campo de Arcos', 'PMT', { esc: 2 }),
  c(2, 'vermelha', 'patio', 'Pátio de Armas', 'BBS', { esc: 2 }),
  c(2, 'verde', 'escola', 'Escola', 'MTT', { simb: 7, pts: 1 }),
  c(2, 'verde', 'ensaio', 'Casa de Ensaios', 'MSS', { simb: 5, pts: 1 }),
  c(2, 'verde', 'dispensario', 'Dispensário', 'BBP', { simb: 4, pts: 2, elo: 'botica' }),
  c(2, 'verde', 'biblioteca', 'Sala de Leitura', 'PMS', { simb: 6, pts: 2, elo: 'escriba' }),
  c(2, 'amarela', 'cervejaria', 'Alambique', '', { ganha: 6 }),
  c(2, 'amarela', 'largo', 'Largo do Mercado', '3B', { escolha: 'ST' }),
  c(2, 'amarela', 'tropa', 'Pouso de Tropas', '2ST', { escolha: 'MBP' }),
  c(2, 'amarela', 'alfandega', 'Alfândega', '4', { barato: 'ST' }),
  c(2, 'azul', 'matriz', 'Matriz', 'MT', { pts: 4, elo: 'altar' }),
  c(2, 'azul', 'estatua', 'Estátua', 'BB', { pts: 4, elo: 'teatro' }),
  c(2, 'azul', 'forum', 'Casa de Justiça', 'MMS', { pts: 5 }),
  c(2, 'azul', 'aqueduto', 'Aqueduto', 'PPP', { pts: 5, elo: 'banhos' }),
  c(2, 'azul', 'tribuna', 'Tribuna', 'PM', { pts: 4 }),

  c(3, 'vermelha', 'arena', 'Picadeiro', 'BBPP', { esc: 2, elo: 'patio' }),
  c(3, 'vermelha', 'arsenal', 'Arsenal', 'BBBMM', { esc: 3 }),
  c(3, 'vermelha', 'maquinas', 'Casa de Máquinas', 'MMMS', { esc: 2, elo: 'arcos' }),
  c(3, 'vermelha', 'forte', 'Forte', 'PPBT', { esc: 2, elo: 'palicada' }),
  c(3, 'vermelha', 'comando', 'Comando', '8', { esc: 3 }),
  c(3, 'verde', 'academia', 'Academia', 'PMSS', { simb: 3, pts: 3 }),
  c(3, 'verde', 'universidade', 'Universidade', 'BST', { simb: 1, pts: 2, elo: 'escola' }),
  c(3, 'verde', 'gabinete', 'Gabinete', 'MMST', { simb: 3, pts: 3 }),
  c(3, 'verde', 'observatorio', 'Observatório', 'PTT', { simb: 1, pts: 2, elo: 'ensaio' }),
  c(3, 'amarela', 'feira', 'Grande Feira', 'BPM', { por: { o: 'maravilha', n: 2 }, pts: 3, elo: 'cervejaria' }),
  c(3, 'amarela', 'junta', 'Junta do Comércio', 'TT', { por: { o: 'cinza', n: 3 }, pts: 3 }),
  c(3, 'amarela', 'porto', 'Porto', 'MST', { por: { o: 'marrom', n: 2 }, pts: 3 }),
  c(3, 'amarela', 'farol', 'Farol', 'BBS', { por: { o: 'amarela', n: 1 }, pts: 3, elo: 'taverna' }),
  c(3, 'amarela', 'armaria', 'Armaria', 'PPS', { por: { o: 'vermelha', n: 1 }, pts: 3 }),
  c(3, 'azul', 'palacio', 'Palácio', 'BPMSS', { pts: 7 }),
  c(3, 'azul', 'jardim', 'Jardim Botânico', 'BBMM', { pts: 6, elo: 'estatua' }),
  c(3, 'azul', 'panteao', 'Memorial', 'BMTT', { pts: 6, elo: 'matriz' }),
  c(3, 'azul', 'prefeitura', 'Prefeitura', 'PPPMM', { pts: 7 }),
  c(3, 'azul', 'camara', 'Câmara', 'BBPT', { pts: 5, elo: 'tribuna' }),
  c(3, 'azul', 'obelisco', 'Obelisco', 'PPS', { pts: 5 }),

  c(3, 'roxa', 'g-mercadores', 'Confraria dos Mercadores', 'BMST', { guilda: 'amarela' }),
  c(3, 'roxa', 'g-barqueiros', 'Confraria dos Barqueiros', 'BPST', { guilda: 'brutos' }),
  c(3, 'roxa', 'g-mestres', 'Confraria dos Mestres', 'PPBMS', { guilda: 'maravilhas' }),
  c(3, 'roxa', 'g-juizes', 'Confraria dos Juízes', 'MMBT', { guilda: 'azul' }),
  c(3, 'roxa', 'g-sabios', 'Confraria dos Sábios', 'BBMM', { guilda: 'verde' }),
  c(3, 'roxa', 'g-prestamistas', 'Confraria dos Prestamistas', 'PPMM', { guilda: 'moedas' }),
  c(3, 'roxa', 'g-capitaes', 'Confraria dos Capitães', 'PPBT', { guilda: 'vermelha' }),
];
export const carta = Object.fromEntries(CARTAS.map((x) => [x.id, x])) as Record<string, Carta>;

export interface Maravilha {
  id: string; nome: string; custo: string;
  pts?: number; ganha?: number; esc?: number; escolha?: string; denovo?: true; perdaRival?: number;
  destroi?: 'marrom' | 'cinza'; reviver?: true; biblioteca?: true;
}
export const MARAVILHAS: Maravilha[] = [
  { id: 'piramides', nome: 'Serra da Capivara', custo: 'PPPT', pts: 9 },
  { id: 'colosso', nome: 'Redentor', custo: 'BBBS', esc: 2, pts: 3 },
  { id: 'farol', nome: 'Farol da Barra', custo: 'MPTT', escolha: 'MPB', pts: 4 },
  { id: 'artemis', nome: 'Teatro Amazonas', custo: 'MPST', ganha: 12, denovo: true },
  { id: 'mausoleu', nome: 'Ouro Preto', custo: 'BBSST', reviver: true, pts: 2 },
  { id: 'biblioteca', nome: 'Biblioteca Real', custo: 'MMMST', biblioteca: true, pts: 4 },
  { id: 'pireu', nome: 'Ver-o-Peso', custo: 'MMPB', escolha: 'ST', denovo: true, pts: 2 },
  { id: 'jardins', nome: 'Inhotim', custo: 'MMST', ganha: 6, denovo: true, pts: 3 },
  { id: 'zeus', nome: 'Missões', custo: 'PMBTT', destroi: 'marrom', esc: 1, pts: 3 },
  { id: 'esfinge', nome: 'Pão de Açúcar', custo: 'PBSS', denovo: true, pts: 6 },
  { id: 'apia', nome: 'Estrada Real', custo: 'PPBBT', ganha: 3, perdaRival: 3, denovo: true, pts: 3 },
  { id: 'circo', nome: 'Maracanã', custo: 'PPMS', destroi: 'cinza', esc: 1, pts: 3 },
];
export const maravilha = Object.fromEntries(MARAVILHAS.map((x) => [x.id, x])) as Record<string, Maravilha>;

export interface Descoberta { id: string; nome: string; texto: string; pts?: number; ganha?: number; simb?: number }
export const DESCOBERTAS: Descoberta[] = [
  { id: 'lavoura', nome: 'Lavoura', texto: 'Ganhe 6 moedas. Vale 4 pontos.', ganha: 6, pts: 4 },
  { id: 'arquitetura', nome: 'Arquitetura', texto: 'Suas próximas maravilhas custam 2 recursos a menos.' },
  { id: 'economia', nome: 'Economia', texto: 'Você recebe o que o rival gasta comprando recursos.' },
  { id: 'lei', nome: 'Lei', texto: 'Vale um símbolo de ciência: Balança.', simb: 2 },
  { id: 'alvenaria', nome: 'Alvenaria', texto: 'Suas próximas cartas de Cultura custam 2 recursos a menos.' },
  { id: 'matematica', nome: 'Matemática', texto: 'No fim, 3 pontos por descoberta sua (esta incluída).' },
  { id: 'filosofia', nome: 'Filosofia', texto: 'Vale 7 pontos.', pts: 7 },
  { id: 'estrategia', nome: 'Estratégia', texto: 'Suas próximas cartas de Guarda ganham 1 escudo a mais.' },
  { id: 'teologia', nome: 'Teologia', texto: 'Suas próximas maravilhas dão uma jogada extra.' },
  { id: 'urbanismo', nome: 'Urbanismo', texto: 'Ganhe 6 moedas, e mais 4 a cada construção de graça por elo.', ganha: 6 },
];
export const descoberta = Object.fromEntries(DESCOBERTAS.map((x) => [x.id, x])) as Record<string, Descoberta>;

/** Colunas (meias-larguras) de cada fileira, de cima para baixo. Fileiras pares começam abertas. */
export const FORMATOS: Record<1 | 2 | 3, number[][]> = {
  1: [[5, 7], [4, 6, 8], [3, 5, 7, 9], [2, 4, 6, 8, 10], [1, 3, 5, 7, 9, 11]],
  2: [[1, 3, 5, 7, 9, 11], [2, 4, 6, 8, 10], [3, 5, 7, 9], [4, 6, 8], [5, 7]],
  3: [[5, 7], [4, 6, 8], [3, 5, 7, 9], [4, 8], [3, 5, 7, 9], [4, 6, 8], [5, 7]],
};
