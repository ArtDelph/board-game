// Conteudo do Monumentos (jogo proprio): cartas das tres eras e cidades.

/** Madeira, Pedra, Barro, Ferro (basicos); Seda e Tinta (finos). */
export type Rec = 'M' | 'P' | 'B' | 'F' | 'S' | 'T';
export const BASICOS: Rec[] = ['M', 'P', 'B', 'F'];
export const FINOS: Rec[] = ['S', 'T'];
export const NOME_REC: Record<Rec, string> = { M: 'madeira', P: 'pedra', B: 'barro', F: 'ferro', S: 'seda', T: 'tinta' };

export type Tipo = 'materia' | 'cultura' | 'comercio' | 'guarda' | 'saber' | 'festa';
export const NOME_TIPO: Record<Tipo, string> = { materia: 'Matéria', cultura: 'Cultura', comercio: 'Comércio', guarda: 'Guarda', saber: 'Saber', festa: 'Festa' };
export type Ramo = 'astros' | 'ervas' | 'maquinas';
export const RAMOS: Ramo[] = ['astros', 'ervas', 'maquinas'];
export const NOME_RAMO: Record<Ramo | '*', string> = { astros: 'astros', ervas: 'ervas', maquinas: 'máquinas', '*': 'ramo à escolha' };

export interface Efeito {
  /** Cada item e uma unidade; com mais de uma letra, escolhe-se uma por turno. */
  prod?: string[];
  /** false = os vizinhos nao podem comprar esta producao. */
  vende?: false;
  pts?: number;
  esc?: number;
  moedas?: number;
  saber?: Ramo | '*';
  /** Compra por 1 moeda (em vez de 2). */
  barato?: { recs: 'basicos' | 'finos'; lado: 'esq' | 'dir' | 'ambos' };
  /** Por carta do tipo (ou etapa de monumento) em `de`: moedas na hora, pontos no fim. */
  por?: { o: Tipo | 'etapa'; de: 'eu' | 'viz' | 'todos'; pts?: number; moedas?: number };
  /** Uma construcao gratis por era. */
  graca?: true;
}
export interface Carta { id: string; nome: string; era: 1 | 2 | 3; tipo: Tipo; custo: string; moedas: number; ef: Efeito; /** De graca para quem ja tem esta carta. */ gratis?: string }

const c = (era: 1 | 2 | 3, tipo: Tipo, id: string, nome: string, custo: string, ef: Efeito, gratis?: string): Carta =>
  ({ id, nome, era, tipo, custo: custo.replace(/\d/g, ''), moedas: Number(custo.replace(/\D/g, '') || 0), ef, gratis });

/** 21 cartas diferentes por era. */
export const CARTAS: Carta[] = [
  c(1, 'materia', 'lenha', 'Roçado de Lenha', '', { prod: ['M'] }),
  c(1, 'materia', 'corte', 'Corte de Pedra', '', { prod: ['P'] }),
  c(1, 'materia', 'barranco', 'Barranco', '', { prod: ['B'] }),
  c(1, 'materia', 'veio', 'Veio de Ferro', '', { prod: ['F'] }),
  c(1, 'materia', 'brejo', 'Beira do Brejo', '1', { prod: ['MB'] }),
  c(1, 'materia', 'encosta', 'Encosta', '1', { prod: ['PF'] }),
  c(1, 'materia', 'casulos', 'Viveiro de Casulos', '', { prod: ['S'] }),
  c(1, 'materia', 'tinteiro', 'Casa do Tinteiro', '', { prod: ['T'] }),
  c(1, 'cultura', 'fonte', 'Fonte da Praça', '', { pts: 2 }),
  c(1, 'cultura', 'coreto', 'Coreto', 'M', { pts: 3 }),
  c(1, 'cultura', 'mosaico', 'Mosaico', 'T', { pts: 3 }),
  c(1, 'cultura', 'escadaria', 'Escadaria', 'P', { pts: 3 }),
  c(1, 'comercio', 'caisesq', 'Cais da Esquerda', '', { barato: { recs: 'basicos', lado: 'esq' } }),
  c(1, 'comercio', 'caisdir', 'Cais da Direita', '', { barato: { recs: 'basicos', lado: 'dir' } }),
  c(1, 'comercio', 'feira', 'Dia de Feira', '', { moedas: 5 }),
  c(1, 'guarda', 'estacas', 'Cerca de Estacas', 'M', { esc: 1 }),
  c(1, 'guarda', 'ronda', 'Casa da Ronda', 'F', { esc: 1 }),
  c(1, 'guarda', 'fosso', 'Fosso', 'B', { esc: 1 }),
  c(1, 'saber', 'canteiro', 'Canteiro de Ervas', 'S', { saber: 'ervas' }),
  c(1, 'saber', 'gnomon', 'Relógio de Sombra', 'T', { saber: 'astros' }),
  c(1, 'saber', 'bancada', 'Bancada de Consertos', 'P', { saber: 'maquinas' }),

  c(2, 'materia', 'toras', 'Pátio de Toras', '1', { prod: ['M', 'M'] }),
  c(2, 'materia', 'lajes', 'Pátio de Lajes', '1', { prod: ['P', 'P'] }),
  c(2, 'materia', 'fornos', 'Fornos de Barro', '1', { prod: ['B', 'B'] }),
  c(2, 'materia', 'fole', 'Fole Grande', '1', { prod: ['F', 'F'] }),
  c(2, 'materia', 'tinturaria', 'Tinturaria', '2', { prod: ['ST'] }),
  c(2, 'cultura', 'chafariz', 'Chafariz Dançante', 'PBS', { pts: 4 }, 'fonte'),
  c(2, 'cultura', 'palco', 'Palco de Rua', 'MMT', { pts: 4 }, 'coreto'),
  c(2, 'cultura', 'ponte', 'Ponte Coberta', 'PPPF', { pts: 5 }),
  c(2, 'cultura', 'mirante', 'Mirante', 'BBM', { pts: 4 }, 'escadaria'),
  c(2, 'comercio', 'galeria', 'Galeria dos Mercadores', 'B', { barato: { recs: 'finos', lado: 'ambos' } }),
  c(2, 'comercio', 'tropa', 'Pouso de Tropeiros', 'MS', { prod: ['MPBF'], vende: false }),
  c(2, 'comercio', 'balanca', 'Casa da Balança', 'F', { por: { o: 'materia', de: 'todos', moedas: 1 } }),
  c(2, 'comercio', 'leilao', 'Casa de Leilões', 'T', { moedas: 3, pts: 2 }, 'feira'),
  c(2, 'guarda', 'paliteiro', 'Torre de Estacas', 'MMP', { esc: 2 }, 'estacas'),
  c(2, 'guarda', 'alojamento', 'Alojamento', 'FFM', { esc: 2 }, 'ronda'),
  c(2, 'guarda', 'comportas', 'Comportas', 'BBB', { esc: 2 }, 'fosso'),
  c(2, 'guarda', 'pombal', 'Pombal de Recados', 'PFS', { esc: 2 }),
  c(2, 'saber', 'botica', 'Botica', 'FFT', { saber: 'ervas' }, 'canteiro'),
  c(2, 'saber', 'luneta', 'Sala da Luneta', 'MPS', { saber: 'astros' }, 'gnomon'),
  c(2, 'saber', 'moinho', 'Moinho', 'BBM', { saber: 'maquinas' }, 'bancada'),
  c(2, 'saber', 'mapas', 'Casa dos Mapas', 'MT', { saber: 'astros' }),

  c(3, 'cultura', 'aguas', 'Palácio das Águas', 'PPBST', { pts: 7 }, 'chafariz'),
  c(3, 'cultura', 'opera', 'Casa de Ópera', 'MMBBT', { pts: 6 }, 'palco'),
  c(3, 'cultura', 'estufa', 'Grande Estufa', 'FFMS', { pts: 6 }),
  c(3, 'cultura', 'carrilhao', 'Carrilhão', 'PFFT', { pts: 6 }, 'mosaico'),
  c(3, 'cultura', 'praca', 'Praça dos Povos', 'MPBFST', { pts: 8 }),
  c(3, 'comercio', 'entreposto', 'Entreposto', 'MMFS', { por: { o: 'materia', de: 'eu', pts: 1, moedas: 1 } }),
  c(3, 'comercio', 'bolsa', 'Bolsa de Trocas', 'PPT', { por: { o: 'comercio', de: 'eu', pts: 2, moedas: 1 } }, 'balanca'),
  c(3, 'comercio', 'moeda', 'Casa da Moeda', 'BF', { moedas: 6, pts: 2 }),
  c(3, 'guarda', 'cidadela', 'Cidadela', 'PPPF', { esc: 3 }, 'comportas'),
  c(3, 'guarda', 'cavalos', 'Pátio dos Cavalos', 'FMMS', { esc: 3 }, 'alojamento'),
  c(3, 'guarda', 'polvora', 'Paiol', 'MMFT', { esc: 3 }),
  c(3, 'guarda', 'baluarte', 'Baluarte', 'BBBM', { esc: 3 }, 'paliteiro'),
  c(3, 'saber', 'curas', 'Casa das Curas', 'BBST', { saber: 'ervas' }, 'botica'),
  c(3, 'saber', 'cupula', 'Cúpula das Estrelas', 'PPFS', { saber: 'astros' }, 'luneta'),
  c(3, 'saber', 'engrenagens', 'Salão das Engrenagens', 'FFMT', { saber: 'maquinas' }, 'moinho'),
  c(3, 'saber', 'conselho', 'Conselho dos Sábios', 'MPPST', { saber: '*' }),
  c(3, 'festa', 'fcolheita', 'Festa da Colheita', 'MBS', { por: { o: 'materia', de: 'viz', pts: 1 } }),
  c(3, 'festa', 'flanternas', 'Festa das Lanternas', 'PPS', { por: { o: 'cultura', de: 'viz', pts: 1 } }),
  c(3, 'festa', 'ftambores', 'Festa dos Tambores', 'FFB', { por: { o: 'guarda', de: 'viz', pts: 1 } }),
  c(3, 'festa', 'fenigmas', 'Noite dos Enigmas', 'MTT', { por: { o: 'saber', de: 'viz', pts: 1 } }),
  c(3, 'festa', 'fpedreiros', 'Festa dos Pedreiros', 'PBF', { por: { o: 'etapa', de: 'todos', pts: 1 } }),
];
const PORID = new Map(CARTAS.map((x) => [x.id, x]));
export const carta = (id: string): Carta => PORID.get(id)!;

export interface Etapa { custo: string; ef: Efeito }
export interface Cidade { nome: string; monumento: string; rec: Rec; cor: string; etapas: Etapa[] }

export const CIDADES: Cidade[] = [
  { nome: 'Porto Âmbar', monumento: 'O Farol de Âmbar', rec: 'T', cor: '#f2b632', etapas: [{ custo: 'MM', ef: { pts: 3 } }, { custo: 'PPP', ef: { moedas: 9 } }, { custo: 'FFFS', ef: { pts: 8 } }] },
  { nome: 'Serra do Sino', monumento: 'O Sino da Montanha', rec: 'F', cor: '#d8432a', etapas: [{ custo: 'BB', ef: { pts: 3 } }, { custo: 'MMM', ef: { esc: 2 } }, { custo: 'PPPT', ef: { pts: 7 } }] },
  { nome: 'Vila das Marés', monumento: 'A Roda das Marés', rec: 'M', cor: '#3b8f94', etapas: [{ custo: 'PP', ef: { moedas: 5, pts: 1 } }, { custo: 'BBT', ef: { prod: ['MPBF'], vende: false } }, { custo: 'MMMM', ef: { pts: 7 } }] },
  { nome: 'Campo dos Ventos', monumento: 'A Harpa do Vento', rec: 'S', cor: '#c9b8e0', etapas: [{ custo: 'BB', ef: { pts: 3 } }, { custo: 'MMF', ef: { graca: true } }, { custo: 'PPPS', ef: { pts: 7 } }] },
  { nome: 'Fornalha', monumento: 'O Dragão de Barro', rec: 'B', cor: '#b8613f', etapas: [{ custo: 'MM', ef: { esc: 1, pts: 1 } }, { custo: 'BBB', ef: { pts: 5 } }, { custo: 'FFFM', ef: { esc: 2, pts: 4 } }] },
  { nome: 'Lagoa Clara', monumento: 'O Jardim dos Espelhos', rec: 'P', cor: '#4f8f72', etapas: [{ custo: 'PP', ef: { pts: 3 } }, { custo: 'MMB', ef: { saber: '*' } }, { custo: 'PPPP', ef: { pts: 7 } }] },
  { nome: 'Alto das Estrelas', monumento: 'A Escada do Céu', rec: 'F', cor: '#4a74b4', etapas: [{ custo: 'PP', ef: { pts: 2, moedas: 3 } }, { custo: 'FFT', ef: { barato: { recs: 'basicos', lado: 'ambos' }, pts: 2 } }, { custo: 'BBBS', ef: { pts: 8 } }] },
];

/** Descricao curta de um efeito, para a ficha e leitores de tela. */
export function descrever(e: Efeito): string {
  const r: string[] = [];
  const nomes = (u: string) => [...u].map((x) => NOME_REC[x as Rec]).join(' ou ');
  if (e.prod) r.push(e.prod.length === 2 && e.prod[0] === e.prod[1] ? `Produz 2 de ${nomes(e.prod[0])}` : `Produz ${e.prod.map(nomes).join(' e ')}${e.vende === false ? ' (só para você)' : ''}`);
  if (e.pts) r.push(`${e.pts} ponto${e.pts > 1 ? 's' : ''}`);
  if (e.esc) r.push(`${e.esc} escudo${e.esc > 1 ? 's' : ''}`);
  if (e.moedas) r.push(`+${e.moedas} moedas`);
  if (e.saber) r.push(`Saber: ${NOME_RAMO[e.saber]}`);
  if (e.barato) r.push(`Compra ${e.barato.recs === 'basicos' ? 'madeira, pedra, barro e ferro' : 'seda e tinta'} por 1 moeda ${e.barato.lado === 'ambos' ? 'dos dois vizinhos' : e.barato.lado === 'esq' ? 'do vizinho da esquerda' : 'do vizinho da direita'}`);
  if (e.por) {
    const g = [e.por.pts && `${e.por.pts} ponto${e.por.pts > 1 ? 's' : ''} no fim`, e.por.moedas && `${e.por.moedas} moeda agora`].filter(Boolean).join(' e ');
    r.push(`${g} por ${e.por.o === 'etapa' ? 'etapa de monumento' : `carta de ${NOME_TIPO[e.por.o]}`} ${e.por.de === 'eu' ? 'sua' : e.por.de === 'viz' ? 'dos vizinhos' : 'sua e dos vizinhos'}`);
  }
  if (e.graca) r.push('Uma construção de graça por era');
  return r.join('. ');
}

/** Versao visual "Maravilhas": so nome e arte da cidade; recursos e etapas continuam os da cidade sorteada. */
export const MARAVILHAS: { id: string; nome: string; monumento: string }[] = [
  { id: 'gizah', nome: 'Gizé', monumento: 'A Grande Pirâmide' },
  { id: 'halikarnassos', nome: 'Halicarnasso', monumento: 'O Mausoléu' },
  { id: 'olympia', nome: 'Olímpia', monumento: 'A Estátua de Zeus' },
  { id: 'ephesos', nome: 'Éfeso', monumento: 'O Templo de Ártemis' },
  { id: 'babylon', nome: 'Babilônia', monumento: 'Os Jardins Suspensos' },
  { id: 'byzantium', nome: 'Bizâncio', monumento: 'Santa Sofia' },
  { id: 'petra', nome: 'Petra', monumento: 'O Tesouro' },
  { id: 'siracusa', nome: 'Siracusa', monumento: 'O Templo de Atena' },
  { id: 'rhodos', nome: 'Rodes', monumento: 'O Colosso' },
  { id: 'alexandria', nome: 'Alexandria', monumento: 'O Farol' },
  { id: 'ur', nome: 'Ur', monumento: 'O Zigurate' },
  { id: 'manneken', nome: 'Bruxelas', monumento: 'Manneken Pis' },
  { id: 'roma', nome: 'Roma', monumento: 'O Coliseu' },
  { id: 'abusimbel', nome: 'Abu Simbel', monumento: 'Os Templos de Abu Simbel' },
  { id: 'carthage', nome: 'Cartago', monumento: 'O Porto de Cartago' },
  { id: 'pequim', nome: 'Pequim', monumento: 'A Grande Muralha' },
];
/** Nome e monumento de quem joga, conforme a versao da sala. */
export const cidadeDe = (j: { cidade: number; arte?: number }) => (j.arte === undefined ? CIDADES[j.cidade] : { ...CIDADES[j.cidade], ...MARAVILHAS[j.arte] });
