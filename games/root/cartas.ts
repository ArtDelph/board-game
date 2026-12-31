// Catálogo das cartas do jogo base. Imagens em assets/originais/root/ (carta-NN.jpg, missao-NN.jpg).
export type Naipe = 'raposa' | 'coelho' | 'rato' | 'passaro';
export type Item = 'bota' | 'bolsa' | 'bule' | 'moedas' | 'espada' | 'besta' | 'martelo' | 'tocha';
export type Tipo = 'emboscada' | 'dominio' | 'item' | 'melhoria' | 'favor';
export type Custo = Partial<Record<Naipe | 'qualquer', number>>;

export interface Carta {
  id: string;
  nome: string;
  naipe: Naipe;
  tipo: Tipo;
  imagens: number[]; // uma por cópia física
  custo?: Custo;
  item?: Item;
  pontos?: number;
  efeito: string;
}

const EMBOSCADA =
  'No início da batalha, o defensor pode usar para causar 2 danos imediatos, depois descartar. Cancelada se o atacante usar uma emboscada correspondente.';
const DOMINIO = 'Com 10 ou mais pontos, jogue durante o Dia e remova seu marcador de pontos. Se for gasta pelo naipe, fica disponível para outros. Você vence se ';

const emboscada = (naipe: Naipe, imagens: number[]): Carta => ({
  id: `emboscada-${naipe}`, nome: 'Emboscada!', naipe, tipo: 'emboscada', imagens, efeito: EMBOSCADA,
});
const dominio = (naipe: Naipe, imagem: number, condicao: string): Carta => ({
  id: `dominio-${naipe}`, nome: 'Domínio', naipe, tipo: 'dominio', imagens: [imagem], efeito: DOMINIO + condicao,
});
const item = (
  id: string, nome: string, naipe: Naipe, imagem: number, custo: Custo, peca: Item, pontos: number,
): Carta => ({
  id, nome, naipe, tipo: 'item', imagens: [imagem], custo, item: peca, pontos,
  efeito: `Pegue o item, marque ${pontos} PV e descarte.`,
});
const melhoria = (
  id: string, nome: string, naipe: Naipe, imagens: number[], custo: Custo, efeito: string,
): Carta => ({ id, nome, naipe, tipo: 'melhoria', imagens, custo, efeito });
const favor = (id: string, nome: string, naipe: Naipe, imagem: number, custo: Custo, alvo: string): Carta => ({
  id, nome, naipe, tipo: 'favor', imagens: [imagem], custo,
  efeito: `Remova todas as peças inimigas em clareiras de ${alvo}, depois descarte.`,
});

export const CARTAS: Carta[] = [
  // Pássaro (14)
  emboscada('passaro', [1, 2]),
  dominio('passaro', 30, 'governar 2 clareiras em cantos opostos no início do seu Amanhecer.'),
  item('trouxa-passaro', 'Trouxa do Pássaro', 'passaro', 4, { rato: 1 }, 'bolsa', 1),
  melhoria('armeiros', 'Armeiros', 'passaro', [5, 6], { raposa: 1 },
    'Em batalha, pode descartar para ignorar todos os danos recebidos do dado.'),
  item('andarilho-floresta', 'Andarilho da Floresta', 'passaro', 7, { coelho: 1 }, 'bota', 1),
  item('negociante-armas', 'Negociante de Armas', 'passaro', 8, { raposa: 2 }, 'espada', 2),
  item('besta-passaro', 'Besta', 'passaro', 9, { raposa: 1 }, 'besta', 1),
  melhoria('armadilheiros', 'Armadilheiros', 'passaro', [10, 11], { rato: 1 },
    'Como defensor em batalha, pode descartar para causar 1 dano adicional.'),
  melhoria('taticas-brutais', 'Táticas Brutais', 'passaro', [12, 13], { raposa: 2 },
    'Como atacante em batalha, pode causar 1 dano adicional, mas o defensor marca 1 PV.'),
  melhoria('reivindicacao-real', 'Reivindicação Real', 'passaro', [14], { qualquer: 4 },
    'No Amanhecer, pode descartar para marcar 1 PV por clareira que você governa.'),

  // Raposa (14)
  emboscada('raposa', [15]),
  dominio('raposa', 43, 'governar 3 clareiras de raposa no início do seu Amanhecer.'),
  item('sacola', 'Sacola Pouco Usada', 'raposa', 17, { rato: 1 }, 'bolsa', 1),
  item('cha-raposa', 'Chá de Raízes', 'raposa', 18, { rato: 1 }, 'bule', 2),
  item('viagem-raposa', 'Equipamento de Viagem', 'raposa', 19, { coelho: 1 }, 'bota', 1),
  item('protecao', 'Proteção', 'raposa', 20, { coelho: 2 }, 'moedas', 3),
  item('aco-raposas', 'Aço das Raposas', 'raposa', 21, { raposa: 2 }, 'espada', 2),
  item('bigorna', 'Bigorna', 'raposa', 22, { raposa: 1 }, 'martelo', 2),
  melhoria('maos-ao-alto', 'Mãos ao Alto!', 'raposa', [23, 24], { rato: 3 },
    'No Amanhecer, pode pegar uma carta aleatória de outro jogador. Esse jogador marca 1 PV.'),
  melhoria('coletor-impostos', 'Coletor de Impostos', 'raposa', [25, 26, 27], { coelho: 1, raposa: 1, rato: 1 },
    'Uma vez durante o Dia, pode remover um guerreiro seu do mapa para comprar uma carta.'),
  favor('favor-raposas', 'Proteção das Raposas', 'raposa', 28, { raposa: 3 }, 'raposa'),

  // Coelho (13)
  emboscada('coelho', [29]),
  dominio('coelho', 3, 'governar 3 clareiras de coelho no início do seu Amanhecer.'),
  item('contrabandista', 'Caminho do Contrabandista', 'coelho', 31, { rato: 1 }, 'bolsa', 1),
  item('cha-coelho', 'Chá de Raízes', 'coelho', 32, { rato: 1 }, 'bule', 2),
  item('visita-amigos', 'Visita aos Amigos', 'coelho', 33, { coelho: 1 }, 'bota', 1),
  item('vendinha-bolos', 'Vendinha de Bolos', 'coelho', 34, { coelho: 2 }, 'moedas', 3),
  melhoria('comando', 'Comando', 'coelho', [35, 36], { coelho: 2 },
    'No início do Dia, pode iniciar uma batalha.'),
  // Better Burrow Bank: a imagem traduzida repete "Vendinha de Bolos" e diz "Dia"; o original é no Amanhecer.
  melhoria('banco-toca', 'Banco da Toca', 'coelho', [37, 38], { coelho: 2 },
    'No início do Amanhecer, você e outro jogador compram uma carta cada.'),
  melhoria('sapateiro', 'Sapateiro', 'coelho', [39, 40], { coelho: 2 },
    'No início do Anoitecer, pode realizar um movimento.'),
  favor('favor-coelhos', 'Proteção dos Coelhos', 'coelho', 41, { coelho: 3 }, 'coelho'),

  // Rato (13)
  emboscada('rato', [42]),
  dominio('rato', 16, 'governar 3 clareiras de rato no início do seu Amanhecer.'),
  item('rato-saco', 'Rato no Saco', 'rato', 44, { rato: 1 }, 'bolsa', 1),
  item('cha-rato', 'Chá de Raízes', 'rato', 45, { rato: 1 }, 'bule', 2),
  item('viagem-rato', 'Equipamento de Viagem', 'rato', 46, { coelho: 1 }, 'bota', 1),
  item('investimentos', 'Investimentos', 'rato', 47, { coelho: 2 }, 'moedas', 3),
  item('espada', 'Espada', 'rato', 48, { raposa: 2 }, 'espada', 2),
  item('besta-rato', 'Besta', 'rato', 49, { raposa: 1 }, 'besta', 1),
  melhoria('batedores', 'Batedores', 'rato', [50, 51], { rato: 2 },
    'Como atacante em batalha, você não é afetado por emboscadas.'),
  melhoria('decodificadores', 'Decodificadores', 'rato', [52, 53], { rato: 1 },
    'Uma vez durante o Dia, pode olhar a mão de outro jogador.'),
  favor('favor-ratos', 'Proteção dos Ratos', 'rato', 54, { rato: 3 }, 'rato'),
];

export interface Missao {
  imagem: number;
  nome: string;
  naipe: Exclude<Naipe, 'passaro'>;
  itens: [Item, Item];
}

const missao = (imagem: number, nome: string, naipe: Missao['naipe'], a: Item, b: Item): Missao => ({
  imagem, nome, naipe, itens: [a, b],
});

export const MISSOES: Missao[] = [
  missao(1, 'Levantar Fundos', 'raposa', 'bule', 'moedas'),
  missao(2, 'Mensageiro', 'raposa', 'bule', 'bota'),
  missao(3, 'Consertar o Galpão', 'raposa', 'tocha', 'martelo'),
  missao(4, 'Ajuda Logística', 'raposa', 'bota', 'bolsa'),
  missao(5, 'Discursar', 'raposa', 'tocha', 'bule'),
  missao(6, 'Serviço de Guarda', 'coelho', 'tocha', 'espada'),
  missao(7, 'Mensageiro', 'coelho', 'bule', 'bota'),
  missao(8, 'Discursar', 'coelho', 'tocha', 'bule'),
  missao(9, 'Afastar um Urso', 'coelho', 'tocha', 'besta'),
  missao(10, 'Expulsar os Bandidos', 'coelho', 'espada', 'espada'),
  missao(11, 'Serviço de Guarda', 'rato', 'tocha', 'espada'),
  missao(12, 'Escoltar', 'rato', 'bota', 'bota'),
  missao(13, 'Ajuda Logística', 'rato', 'bota', 'bolsa'),
  missao(14, 'Afastar um Urso', 'rato', 'tocha', 'besta'),
  missao(15, 'Expulsar os Bandidos', 'rato', 'espada', 'espada'),
];

export const LIDERES = [
  { id: 'comandante', nome: 'Comandante', vizires: ['mover', 'batalhar'],
    efeito: 'Como atacante em batalha, cause 1 dano adicional.' },
  { id: 'despota', nome: 'Déspota', vizires: ['mover', 'construir'],
    efeito: 'Se remover ao menos uma construção ou ficha inimiga em batalha, marque 1 PV.' },
  { id: 'construtor', nome: 'Construtor', vizires: ['recrutar', 'mover'],
    efeito: 'Ignore o Desdém pelo Comércio ao fabricar.' },
  { id: 'carismatico', nome: 'Carismático', vizires: ['recrutar', 'batalhar'],
    efeito: 'Ao recrutar, coloque 2 guerreiros em vez de 1.' },
] as const;

export const MALANDROS = [
  { id: 'ladrao', nome: 'Malandro', itens: ['bota', 'tocha', 'bule', 'espada'],
    efeito: 'Roubo (gaste 1 tocha): pegue uma carta aleatória de um jogador na sua clareira.' },
  { id: 'funileiro', nome: 'Funileiro', itens: ['bota', 'tocha', 'bolsa', 'martelo'],
    efeito: 'Dia de Trabalho (gaste 1 tocha): pegue do descarte uma carta do naipe da sua clareira.' },
  { id: 'andarilho', nome: 'Andarilho', itens: ['bota', 'tocha', 'besta', 'espada'],
    efeito: 'Esconderijo (gaste 1 tocha): conserte três itens e encerre o Dia imediatamente.' },
  { id: 'arbitro', nome: 'Árbitro', itens: ['bota', 'tocha', 'espada', 'espada'],
    efeito: 'Proteção: antes dos dados, o defensor de uma batalha na sua clareira pode chamar você. Você marca 1 PV e suas espadas inteiras somam ao limite de acertos dele.' },
  { id: 'patife', nome: 'Patife', itens: ['bota', 'bota', 'tocha', 'besta'],
    efeito: 'Terra Arrasada (deixe 1 tocha na clareira): remova as peças inimigas dali. Nada mais entra nem é colocado nessa clareira.' },
  { id: 'vagante', nome: 'Vagante', itens: ['moedas', 'tocha', 'bota'],
    efeito: 'Instigar (gaste 1 tocha): obrigue um jogador a batalhar outro na sua clareira. Construções e fichas removidas contam como suas.' },
  { id: 'aventureiro', nome: 'Aventureiro', itens: ['bota', 'tocha', 'martelo'],
    efeito: 'Improviso: uma vez por turno, numa missão, um item pronto vale por qualquer outro. Ele também fica danificado.' },
  { id: 'gaviao', nome: 'Gavião', itens: ['moedas', 'tocha', 'espada', 'besta'],
    efeito: 'Planar (gaste 1 tocha): vá para qualquer clareira do mapa, sem gastar bota.' },
  { id: 'ronin', nome: 'Ronin', itens: ['bota', 'bota', 'tocha', 'espada'],
    efeito: 'Golpe Rápido: em batalha, depois dos dados, gaste 1 espada para causar 1 acerto a mais.' },
  { id: 'trapaceiro', nome: 'Trapaceiro', itens: ['bota', 'bule', 'besta', 'tocha'],
    efeito: 'Golpe de Sorte: uma vez por turno, cumpra uma missão gastando dois itens quaisquer. A missão volta embaralhada ao baralho.' },
  { id: 'gladiador', nome: 'Gladiador', itens: ['bota', 'tocha', 'martelo'],
    efeito: 'Duelo: gaste e danifique um item e remova 1 guerreiro inimigo da sua clareira para comprar 1 carta. Não gera hostilidade.' },
  { id: 'carcereiro', nome: 'Carcereiro', itens: ['bota', 'besta', 'tocha'],
    efeito: 'Coagir: uma vez por turno, gaste uma carta do naipe da clareira no lugar de um item. Depois da ação você perde 1 PV.' },
] as const;
