// Brasa & Ofício: conteúdo das cartas. A estrutura segue o manual oficial; os valores
// (custos, recompensas e metas) são nossos, porque os manuais não trazem a lista de cartas.

export const BENS = ['pao', 'carne', 'ferro', 'cristal', 'erva', 'pocao'] as const;
export type Bem = (typeof BENS)[number];
export type Ficha = Bem | 'moeda';
export const NOME_BEM: Record<Ficha, string> = { pao: 'Pão', carne: 'Carne', ferro: 'Ferro', cristal: 'Cristal', erva: 'Erva', pocao: 'Poção', moeda: 'Moeda' };

/** Poder de "acender" de cada ofício (igual ao manual). */
export const PODER: Record<Bem, string> = {
  ferro: 'Ganhe 2 iguais de um bem da loja ou de um dragão ali.',
  carne: 'Coloque um dragão da mão em qualquer loja da vila.',
  pao: 'Compre 1 dragão artesão.',
  cristal: 'Ganhe 3 bens diferentes.',
  pocao: 'Troque de lugar com outro dragão da vila e acenda o novo.',
  erva: 'Presenteie 1 bem e ganhe 2 de fama.',
};

const NOMES: Record<Bem, string[]> = {
  pao: ['Migalha', 'Bolota', 'Canela', 'Fermento', 'Quindim', 'Broa', 'Sonho', 'Pudim'],
  carne: ['Fagulho', 'Torresmo', 'Brasido', 'Chouriço', 'Paçoca', 'Fumaça', 'Espeto', 'Linguiça'],
  ferro: ['Bigorna', 'Rebite', 'Parafuso', 'Limalha', 'Martelo', 'Dobradiça', 'Fole', 'Prego'],
  cristal: ['Lasca', 'Faísca', 'Opala', 'Reflexo', 'Geada', 'Prisma', 'Quartzo', 'Orvalho'],
  erva: ['Broto', 'Musgo', 'Hortelã', 'Samambaia', 'Trevo', 'Folhinha', 'Cipó', 'Alface'],
  pocao: ['Borbulha', 'Alquimo', 'Jabuticaba', 'Elixir', 'Frasco', 'Névoa', 'Pitada', 'Xarope'],
};

export interface Dragao { id: string; nome: string; tipos: Bem[]; hidra?: Hidra }
export type Hidra = 'venus' | 'tank' | 'rosemary' | 'chowder';

export const HIDRAS: Record<Hidra, { nome: string; tipos: Bem[]; poder: string }> = {
  venus: { nome: 'Vênus-Papa-Moscas', tipos: ['carne', 'erva'], poder: 'Coloque um dragão da mão em qualquer espaço; se o ícone combinar, ganhe 2 de fama.' },
  tank: { nome: 'Encanação', tipos: ['pocao', 'ferro'], poder: 'Troque com um dragão de outra loja e acenda-o; depois pode pagar 1 moeda para acendê-lo de novo.' },
  rosemary: { nome: 'Alecrim', tipos: ['erva', 'pao'], poder: 'Compre 2 dragões do baralho: fique com 1 e dê o outro a alguém por 1 moeda.' },
  chowder: { nome: 'Caldeirada', tipos: ['carne', 'pocao'], poder: 'Coloque um dragão da mão na vila e acenda-o duas vezes.' },
};

/** `conjunto` 0 = dragão inicial; 1..6 = conjuntos do baralho; 7 = o conjunto extra. */
export function dragao(id: string): Dragao {
  const [a, k] = id.split('-');
  if (a in HIDRAS) { const h = HIDRAS[a as keyof typeof HIDRAS]; return { id, nome: h.nome, tipos: h.tipos, hidra: a as Dragao['hidra'] }; }
  return { id, nome: NOMES[a as Bem][Number(k)], tipos: [a as Bem] };
}

export type Icone = Bem | 'curinga';
export type IconeLoja = Icone | 'moeda' | 'dragao';
export interface Premio { fama?: number; moedas?: number; chique?: number; dragao?: number }
export interface Vaga { icones: Icone[]; premio: Premio }
export type Habilidade = 'bolos' | 'brasa' | 'balanca' | 'bazar' | 'presentes' | 'cera' | 'salvia' | 'correio' | 'atelie' | 'poco' | 'beco' | 'costura' | 'banco';
export interface Loja {
  id: string; nome: string; icone: IconeLoja; vagas: Vaga[];
  hab?: Habilidade; texto?: string;
  inicial?: boolean; semPedagio?: boolean; eterna?: boolean; dupla?: boolean;
}

const v = (icones: string, premio: Premio): Vaga => ({ icones: icones.split(' ') as Icone[], premio });
const ini = (id: string, nome: string, icone: Bem, a: Vaga, b: Vaga): Loja => ({ id, nome, icone, inicial: true, vagas: [v(icone, {}), a, b] });
const L = (id: string, nome: string, icone: IconeLoja, vagas: Vaga[], extra: Partial<Loja> = {}): Loja => ({ id, nome, icone, vagas, ...extra });

export const LOJAS: Loja[] = [
  // Espaços das 6 iniciais como nas cartas das págs. 4-5 do manual.
  ini('i-pao', 'Padaria do Largo', 'pao', v('pao carne', { moedas: 1 }), v('carne', { chique: 1 })),
  ini('i-carne', 'Açougue da Esquina', 'carne', v('carne ferro', { moedas: 1 }), v('ferro', { chique: 1 })),
  ini('i-ferro', 'Ferraria Velha', 'ferro', v('ferro pocao', { moedas: 1 }), v('pocao', { chique: 1 })),
  ini('i-cristal', 'Lapidário', 'cristal', v('cristal erva', { moedas: 1 }), v('erva', { chique: 1 })),
  ini('i-erva', 'Viveiro', 'erva', v('erva pao', { moedas: 1 }), v('pao', { chique: 1 })),
  ini('i-pocao', 'Botica', 'pocao', v('pocao cristal', { moedas: 1 }), v('cristal', { chique: 1 })),
  L('bolos', 'Confeitaria Fofa', 'pao', [v('pao', { fama: 3 }), v('cristal pocao', { chique: 1 }), v('carne', { fama: 4 })], { hab: 'bolos', texto: 'Pague 2 Pães para levar 2 dragões do parque.' }),
  L('brasa', 'Churrasco do Chão', 'carne', [v('carne', { fama: 3 }), v('erva ferro', { moedas: 2 }), v('pao', { dragao: 1 })], { hab: 'brasa', texto: 'Coloque um dragão em qualquer espaço vazio da vila, sem conferir ícone, e ganhe 2 moedas.' }),
  L('balanca', 'Balança & Bigorna', 'cristal', [v('cristal', { fama: 3 }), v('ferro erva', { chique: 1 }), v('curinga', { fama: 2 })], { hab: 'balanca', texto: 'Pague 2 Cristais para trocar até 6 bens diferentes: 1 de fama por bem.' }),
  L('forja', 'Forja Eterna', 'curinga', [v('curinga', {}), v('ferro carne', { fama: 5 }), v('curinga', {})], { eterna: true, texto: 'Ao ser revelada, recebe 2 dragões do baralho (1º e 3º espaços).' }),
  L('bazar', 'Bazar das Curiosidades', 'curinga', [v('cristal', { chique: 1 }), v('erva pao', { fama: 4 }), v('ferro', { moedas: 2 })], { hab: 'bazar', texto: 'Revele um visitante cuja meta você cumpre e pontue-o já.' }),
  L('jardim', 'Jardim das Prendas', 'erva', [v('erva', { fama: 3 }), v('cristal carne', { dragao: 1 }), v('pocao', { fama: 4 })], { hab: 'presentes', texto: 'Presenteie 3 bens iguais: cada um vale 2 de fama ou 1 moeda.' }),
  L('salvia', 'Sábia Sálvia', 'erva', [v('erva pocao', { fama: 4 }), v('carne', { chique: 1 }), v('pao ferro', { moedas: 1 })], { hab: 'salvia', texto: 'Ganhe 3 bens do custo de um encantamento da fileira (ou reservado); pode reservá-lo.' }),
  L('cera', 'Cera da Vovó', 'curinga', [v('pocao', { fama: 3 }), v('pao carne', { moedas: 2 }), v('cristal', { dragao: 1 })], { hab: 'cera', texto: 'Pague 1 moeda para acender os dragões daqui.' }),
  L('taverna', 'Taverna Porta Aberta', 'curinga', [v('curinga', { fama: 2 }), v('curinga', { fama: 2 }), v('curinga', { fama: 3 })], { semPedagio: true, texto: 'Ninguém precisa presentear para entrar aqui.' }),
  L('correio', 'Correio Escamado', 'curinga', [v('cristal ferro', { fama: 4 }), v('erva pocao', { dragao: 1 }), v('pao carne', { fama: 4 })], { hab: 'correio', texto: 'Compre 2 visitantes: fique com 1 e dê o outro a alguém.' }),
  L('atelie', 'Ateliê Miúdo', 'pao', [v('curinga', { fama: 3 }), v('pao cristal', { fama: 4 }), v('erva ferro', { fama: 5 })], { hab: 'atelie', texto: 'Coloque um dragão nesta loja: a fama do espaço vira moedas.' }),
  L('poco', 'Poço dos Desejos', 'moeda', [v('carne pocao', { fama: 3 }), v('curinga', { dragao: 1 }), v('ferro erva', { fama: 4 })], { hab: 'poco', texto: 'Jogue até 3 moedas na sorte: cara, 2 de fama; coroa, perde a moeda.' }),
  L('beco', 'Beco do Dragão', 'moeda', [], { hab: 'beco', texto: 'Deixe 2 moedas num espaço, leve os dois prêmios e jogue outro turno; ou recolha todas as moedas.' }),
  // Sew Cute (pág. 7 do manual base): habilidade e 1º espaço lidos na carta; o 2º e o 3º são nossos.
  L('sewcute', 'Ponto Mimoso', 'dragao', [v('curinga', { fama: 3 }), v('pao erva', { fama: 4 }), v('cristal pocao', { moedas: 2 })], { hab: 'costura', texto: '1 de fama por dragão na vila do mesmo ofício do dragão que você pegou ao colher aqui.' }),
  // Dragon Hoard Bank: poder publicado pela editora (atualização da campanha no BackerKit); espaços nossos.
  L('banco', 'Cofre do Dragão', 'cristal', [v('cristal', { fama: 3 }), v('ferro carne', { moedas: 2 }), v('pao', { fama: 4 })], { hab: 'banco', texto: 'Troque 3 de fama por 3 moedas, ou 2 moedas por 5 de fama.' }),
  L('dupla', 'Casa das Duplas', 'curinga', [v('curinga', { dragao: 1 }), v('curinga', { moedas: 1 }), v('curinga', { chique: 1 })], { dupla: true, texto: 'Até 6 dragões, em pares. Empilhar não dá o prêmio; aqui se acendem os dois do par.' }),
];
export const loja = (id: string) => LOJAS.find((l) => l.id === id)!;

/** Os dois prêmios de cada espaço de moedas do Beco. */
export const BECO: [Premio, Premio][] = [[{ fama: 3 }, { dragao: 1 }], [{ fama: 4 }, { chique: 1 }], [{ fama: 3 }, { fama: 3 }]];

/**
 * Baralho de lojas do solo (10). O manual (pág. 18) lista 10; as 5 primeiras são dele, e as outras ocupam o lugar
 * das que não têm habilidade conhecida. `forja` e `sewcute` seriam prêmio de conquista no jogo físico, mas as lojas
 * que elas trocariam não existem aqui e só sobravam 3 (taverna, jardim, correio) para 5 lugares.
 */
export const LOJAS_SOLO = ['bolos', 'brasa', 'balanca', 'cera', 'poco', 'taverna', 'jardim', 'forja', 'correio', 'sewcute'];

export interface Encanto {
  id: string; nome: string; tipo: Bem;
  custo: Bem[];
  /** Prêmio fixo, ou tabela por quantas vezes o conjunto foi pago. */
  premio: Premio; tabela?: number[];
  semMoeda?: boolean;
}

const NOMES_ENC: Record<'roxo' | 'dourado', Record<Bem, string[]>> = {
  roxo: {
    pao: ['Fornada Sem Fim', 'Massa Cantante', 'Casca Dourada'], carne: ['Brasa Mansa', 'Fumaça Cheirosa', 'Tempero Vivo'],
    ferro: ['Martelo Leve', 'Liga Estrelada', 'Ferro que Canta'], cristal: ['Espelho Sincero', 'Anel do Acaso', 'Coração Aceso'],
    erva: ['Raiz Falante', 'Flor de Todo Mês', 'Orvalho Verde'], pocao: ['Gota de Sorte', 'Frasco Risonho', 'Vapor de Sonho'],
  },
  dourado: {
    pao: ['Pão do Sol', 'Forno de Ouro', 'Miolo de Nuvem'], carne: ['Grelha Real', 'Banquete Dourado', 'Sal de Fogo'],
    ferro: ['Bigorna do Rei', 'Aço de Cometa', 'Chave Mestra'], cristal: ['Lente da Aurora', 'Prisma Coroado', 'Estrela Lapidada'],
    erva: ['Semente de Ouro', 'Pomar Encantado', 'Vinha Alta'], pocao: ['Tônico do Poente', 'Essência Rara', 'Caldeirão Fundo'],
  },
};

/**
 * Receitas lidas nas cartas roxas das figuras do manual base (págs. 5, 6, 10 e 11). Os custos são legíveis;
 * vários prêmios estão borrados (ver docs/flamecraft.md). As demais cartas têm valores nossos.
 */
const SEIS: Premio = { fama: 6 }, CINCO: Premio = { fama: 4, dragao: 1 }, ESCADA = [0, 2, 4, 8];
type Receita = Omit<Encanto, 'id' | 'nome' | 'tipo'>;
const r = (bens: string, premio: Premio): Receita => ({ custo: bens.split(' ') as Bem[], premio });
const par = (bens: string): Receita => ({ custo: bens.split(' ') as Bem[], premio: {}, tabela: ESCADA });
const LIDAS: Record<string, Receita> = {
  'r-ferro-0': r('erva cristal cristal carne carne carne', SEIS), // Smelting Pot
  'r-ferro-1': r('carne carne pocao pocao pocao', CINCO), // Spell-Cast Iron
  'r-ferro-2': par('carne pao'), // Joe Forgeman
  'r-cristal-0': par('pocao ferro'), // Mirror of Truth
  'r-cristal-1': r('pao carne carne pocao pocao pocao', SEIS), // Ring of Destiny
  'r-erva-0': r('cristal cristal pao pao pao', CINCO), // Orkish Orchids
  'r-erva-1': r('pocao ferro ferro cristal cristal cristal', SEIS), // Wraith Rose
  'r-pocao-0': r('cristal cristal cristal cristal pao pao', SEIS), // Martini: só o custo é legível (o prêmio tem 3 partes)
};

/** 18 por baralho: 3 de cada ofício, como no manual. */
export function encantos(baralho: 'roxo' | 'dourado'): Encanto[] {
  return BENS.flatMap((t, i) => {
    const o = (n: number) => BENS[(i + n) % BENS.length];
    const receitas: Omit<Encanto, 'id' | 'nome' | 'tipo'>[] = baralho === 'roxo'
      ? [
        { custo: [t, t, o(1)], premio: { fama: 5 } },
        { custo: [t, o(2), o(2), o(3)], premio: { fama: 4, dragao: 1 } },
        { custo: [t, o(4)], premio: {}, tabela: [0, 1, 4, 8] },
      ] : [
        { custo: [t, o(2), o(4)], premio: { fama: 4, moedas: 1 } },
        { custo: [o(1), o(3), o(5), t], premio: { fama: 9 }, semMoeda: true },
        { custo: [t, o(1), o(5)], premio: { fama: 3, chique: 1 } },
      ];
    return receitas.map((x, k) => {
      const id = `${baralho[0]}-${t}-${k}`;
      return { ...(LIDAS[id] ?? x), id, nome: NOMES_ENC[baralho][t][k], tipo: t };
    });
  });
}
export const encanto = (id: string): Encanto => encantos(id[0] === 'r' ? 'roxo' : 'dourado').find((e) => e.id === id)!;

export type Meta =
  // Lua (só no fim)
  | { k: 'tipoVila'; t: Bem } | { k: 'maisBem'; t: Bem } | { k: 'pares' } | { k: 'impares' } | { k: 'turma' } | { k: 'devolve' }
  // Sol (durante o jogo)
  | { k: 'distintos' } | { k: 'pocus' } | { k: 'taylor' } | { k: 'brilho' } | { k: 'tilintar' } | { k: 'estouro' } | { k: 'espalhado' }
  | { k: 'ouro' } | { k: 'deslumbre' } | { k: 'paga'; t: Bem } | { k: 'tresLojas'; t: Bem } | { k: 'partituras' };

export interface Chique { id: string; nome: string; quando: 'sol' | 'lua'; meta: Meta; texto: string }
const C = (id: string, nome: string, quando: 'sol' | 'lua', meta: Meta, texto: string): Chique => ({ id, nome, quando, meta, texto });
const porBem = (pref: string, nomes: string[], quando: 'sol' | 'lua', k: 'tipoVila' | 'maisBem' | 'paga' | 'tresLojas', texto: (b: string) => string) =>
  BENS.map((t, i) => C(`${pref}-${t}`, nomes[i], quando, { k, t }, texto(NOME_BEM[t])));

export const CHIQUES: Chique[] = [
  ...porBem('vila', ['Dona Doçura', 'Seu Umami', 'Dona Savana', 'Seu Agito', 'Dona Sombra', 'Dona Gema'], 'lua', 'tipoVila', (b) => `1 de fama por dragão de ${b} na vila; +3 se for o ofício mais numeroso.`),
  ...porBem('mais', ['Tostadinho', 'Carnaval', 'Ferreirinho', 'Zirconita', 'Florestina', 'Elixandre'], 'lua', 'maisBem', (b) => `1 de fama por ${b} guardado; +3 se ninguém tiver mais (mínimo 3).`),
  C('pares', 'Seu Parelho', 'lua', { k: 'pares' }, '2 de fama por tipo de bem que você tem em quantidade par (zero conta).'),
  // Todd (pág. 3 do manual base); ocupa o lugar de um dos visitantes de valor nosso.
  C('impares', 'Seu Quebrado', 'lua', { k: 'impares' }, '1 de fama por tipo de bem que você tem em quantidade ímpar.'),
  C('turma', 'Compadre', 'lua', { k: 'turma' }, '2 de fama por outro visitante seu.'),
  C('devolve', 'Talismã', 'lua', { k: 'devolve' }, 'Devolva visitantes não pontuados: 3 de fama cada.'),
  C('distintos', 'Bochecha', 'sol', { k: 'distintos' }, 'Pague 1 de cada bem diferente que quiser: 1 de fama cada.'),
  C('pocus', 'Abracadabra', 'sol', { k: 'pocus' }, 'Ao colher ou encantar: cada dragão que você poderia acender pode valer 2 de fama.'),
  C('taylor', 'Alfaiate Tico', 'sol', { k: 'taylor' }, 'Depois de colocar um dragão: 2 de fama por dragão naquela loja.'),
  C('brilho', 'Purpurina', 'sol', { k: 'brilho' }, 'No turno em que encantar: 5 de fama.'),
  C('tilintar', 'Pisca-Pisca', 'sol', { k: 'tilintar' }, 'No turno em que encantar: 1 de fama por encantamento na vila.'),
  C('estouro', 'Estrela Cadente', 'sol', { k: 'estouro' }, 'Pague o custo de um encantamento da fileira e leve o prêmio; ele fica na fileira.'),
  C('espalhado', 'Frufru', 'sol', { k: 'espalhado' }, 'Tenha 3 lojas com 2 dragões ou mais: 7 de fama.'),
  C('ouro', 'Corrida do Ouro', 'sol', { k: 'ouro' }, '2 de fama por espaço com prêmio em moeda já ocupado.'),
  C('deslumbre', 'Deslumbre', 'sol', { k: 'deslumbre' }, 'Visite uma loja com 3 ofícios diferentes: 5 de fama.'),
  ...porBem('paga', ['Mimosa', 'Barão da Costela', 'Dom Rebite', 'Lady Brilho', 'Mestre Raiz', 'Madame Frasco'], 'sol', 'paga', (b) => `Pague 3 de ${b}: 6 de fama.`).slice(0, 5),
  ...porBem('tres', ['Pompom', 'Fanfarra', 'Cintilante', 'Serpentina', 'Girassol', 'Bolha'], 'sol', 'tresLojas', (b) => `Tenha dragões de ${b} em 3 lojas: 6 de fama.`),
];
export const PARTITURA = C('partituras', 'Lira', 'sol', { k: 'partituras' }, '3 de fama por melhoria que você tem.');
export const chique = (id: string) => (id === PARTITURA.id ? PARTITURA : CHIQUES.find((c) => c.id === id)!);
/** Baralho de visitantes do solo (12): 9 da lista da pág. 18; os 3 `paga-` ocupam o lugar dos ilegíveis. */
export const CHIQUES_SOLO = ['taylor', 'espalhado', 'brilho', 'distintos', 'pocus', 'deslumbre', 'tilintar', 'devolve', 'impares', 'paga-pao', 'paga-carne', 'paga-ferro'];

export type Comp = 'brad' | 'daniel' | 'erick' | 'manny' | 'peter' | 'rich' | 'sandara' | 'chris' | 'luke' | 'nicole';
export const COMPANHEIROS: Record<Comp, { nome: string; texto: string }> = {
  brad: { nome: 'Bento', texto: 'Ao encantar, pague Ferro no lugar de qualquer bem. Início: reserve 1 encantamento.' },
  daniel: { nome: 'Dora', texto: 'Ao encantar, acenda os dragões do parque em vez dos da loja.' },
  erick: { nome: 'Eco', texto: 'Depois de usar a habilidade de uma loja, use-a de novo.' },
  manny: { nome: 'Malu', texto: 'Ao colocar um dragão com o poder da Carne, acenda o colocado e os outros daquela loja.' },
  peter: { nome: 'Pipo', texto: 'Quando revelar lojas novas, vá até uma e jogue outro turno.' },
  rich: { nome: 'Rosa', texto: 'Para cada moeda sua, ganhe 2 bens (máx. 18). Início: 1 moeda.' },
  sandara: { nome: 'Sol', texto: 'Pontue um visitante de sol já revelado, seu ou de outro. Início: escolha 1 entre 5.' },
  chris: { nome: 'Chico', texto: 'Acenda todos os híbridos da vila.' },
  luke: { nome: 'Lia', texto: 'Leve 2 dragões do parque e acenda 2 dragões da sua mão.' },
  nicole: { nome: 'Nina', texto: 'Escolha uma loja: colha os bens das lojas vizinhas.' },
};

export type EfeitoMelhoria = 'fundo' | 'derretida' | 'mare' | 'astral' | 'pedra' | 'presente';
export interface Melhoria { id: string; nome: string; efeito: EfeitoMelhoria; custo: Bem[] }
/** Fama das escamas de presente, por 1, 2 ou 3 bens dados. */
export const FAMA_PRESENTE = [2, 4, 6];
export const TEXTO_MELHORIA: Record<EfeitoMelhoria, string> = {
  fundo: 'Leve 1 dragão do parque (ou do baralho) e acenda-o da mão.',
  derretida: 'Ganhe 3 bens do custo de um encantamento da fileira (ou reservado); pode reservá-lo.',
  mare: 'Ponha 1 visitante da mão no fundo do baralho e compre 2.',
  astral: 'Acenda até 3 dragões diferentes do parque.',
  pedra: 'Compre 2 escamas; pode pagar 1 bem por cada uma para ficar com ela.',
  presente: 'Presenteie de 1 a 3 bens deste tipo (ou moedas): 2, 4 ou 6 de fama.',
};
const M = (id: string, nome: string, custo: string): Melhoria => ({ id, nome, efeito: id.split('-')[0] as EfeitoMelhoria, custo: custo.split(' ') as Bem[] });
/**
 * As 11 escamas (de 18) com efeito confirmado. Custo lido na carta na Funda, na Astral, na de Pedra (manual) e
 * nas de Casca e Fria (imagem da editora: o `custo` delas é o bem que se presenteia); os outros são nossos.
 */
export const MELHORIAS: Melhoria[] = [
  M('fundo-0', 'Escama Funda', 'carne pocao'),
  M('fundo-1', 'Escama de Terra', 'erva ferro'),
  M('derretida-0', 'Escama Derretida', 'ferro pao'),
  M('derretida-1', 'Escama de Geada', 'cristal carne'),
  M('mare-0', 'Escama do Mar', 'cristal pocao'),
  M('mare-1', 'Escama da Noite', 'pao erva'),
  M('astral-0', 'Escama Astral', 'erva carne pocao'),
  M('astral-1', 'Escama de Choque', 'ferro cristal pao'),
  M('pedra-0', 'Escama de Pedra', 'pao erva pao'),
  M('presente-0', 'Escama de Casca', 'erva'),
  M('presente-1', 'Escama Fria', 'cristal'),
];
/** Escamas do solo (pág. 18): as que faltam entram por conquista. */
export const MELHORIAS_SOLO = ['fundo-0', 'fundo-1', 'derretida-0', 'derretida-1', 'pedra-0'];
export const melhoria = (id: string) => MELHORIAS.find((m) => m.id === id)!;
