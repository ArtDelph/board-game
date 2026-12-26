export type CorCabelo = 'preto' | 'castanho' | 'loiro' | 'ruivo' | 'branco';
export type TipoCabelo = 'curto' | 'longo' | 'cacheado' | 'chuquinha';
export const ACESSORIOS = ['oculos', 'chapeu', 'barba', 'bigode', 'brinco', 'cachecol', 'sardas'] as const;
export type Acessorio = (typeof ACESSORIOS)[number];
export interface Personagem { nome: string; cor: CorCabelo; tipo: TipoCabelo; tem: Acessorio[] }

const p = (nome: string, cor: CorCabelo, tipo: TipoCabelo, ...tem: Acessorio[]): Personagem => ({ nome, cor, tipo, tem });

export const PERSONAGENS: Personagem[] = [
  p('Anselmo', 'branco', 'curto', 'oculos', 'bigode'),
  p('Bia', 'ruivo', 'chuquinha', 'sardas', 'brinco'),
  p('Cida', 'preto', 'cacheado', 'brinco', 'cachecol'),
  p('Dirceu', 'castanho', 'curto', 'barba', 'chapeu'),
  p('Elisa', 'loiro', 'longo', 'oculos', 'brinco'),
  p('Firmino', 'preto', 'curto', 'bigode', 'chapeu', 'cachecol'),
  p('Graça', 'branco', 'cacheado', 'oculos', 'brinco'),
  p('Heitor', 'ruivo', 'curto', 'barba', 'bigode'),
  p('Iara', 'preto', 'longo', 'sardas', 'chapeu'),
  p('Juraci', 'loiro', 'curto', 'oculos', 'cachecol'),
  p('Kátia', 'castanho', 'chuquinha', 'oculos', 'chapeu'),
  p('Lauro', 'loiro', 'cacheado', 'barba', 'oculos'),
  p('Mirela', 'ruivo', 'longo', 'chapeu', 'brinco', 'cachecol'),
  p('Nando', 'castanho', 'cacheado', 'sardas', 'bigode'),
  p('Odete', 'branco', 'chuquinha', 'cachecol'),
  p('Tainá', 'preto', 'chuquinha', 'brinco', 'chapeu'),
  p('Quitéria', 'castanho', 'longo', 'cachecol', 'sardas'),
  p('Rivaldo', 'branco', 'curto', 'barba', 'chapeu', 'brinco'),
  p('Sônia', 'loiro', 'chuquinha', 'sardas', 'chapeu'),
  p('Tião', 'preto', 'cacheado', 'barba', 'bigode', 'oculos'),
  p('Ubiratan', 'castanho', 'longo', 'barba', 'brinco'),
  p('Valéria', 'ruivo', 'cacheado', 'oculos', 'sardas', 'chapeu'),
  p('Zeca', 'loiro', 'curto', 'bigode', 'sardas'),
  p('Moacir', 'branco', 'longo', 'bigode', 'oculos', 'cachecol'),
];

export interface Pergunta { id: string; grupo: string; rotulo: string; texto: string; teste: (x: Personagem) => boolean }

const cor = (c: CorCabelo): Pergunta => ({ id: `cor-${c}`, grupo: 'Cor do cabelo', rotulo: c[0].toUpperCase() + c.slice(1), texto: `O cabelo é ${c}?`, teste: (x) => x.cor === c });
const tipo = (t: TipoCabelo, rotulo: string, texto: string): Pergunta => ({ id: `tipo-${t}`, grupo: 'Penteado', rotulo, texto, teste: (x) => x.tipo === t });
const tem = (a: Acessorio, rotulo: string, texto: string): Pergunta => ({ id: a, grupo: 'No rosto e na roupa', rotulo, texto, teste: (x) => x.tem.includes(a) });

export const PERGUNTAS: Pergunta[] = [
  ...(['preto', 'castanho', 'loiro', 'ruivo', 'branco'] as const).map(cor),
  tipo('curto', 'Curto', 'O cabelo é curto?'),
  tipo('longo', 'Longo', 'O cabelo é longo?'),
  tipo('cacheado', 'Cacheado', 'O cabelo é cacheado?'),
  tipo('chuquinha', 'Chuquinhas', 'O cabelo está em chuquinhas?'),
  tem('oculos', 'Óculos', 'Usa óculos?'),
  tem('chapeu', 'Chapéu', 'Usa chapéu?'),
  tem('barba', 'Barba', 'Tem barba?'),
  tem('bigode', 'Bigode', 'Tem bigode?'),
  tem('brinco', 'Brinco', 'Usa brinco?'),
  tem('cachecol', 'Cachecol', 'Usa cachecol?'),
  tem('sardas', 'Sardas', 'Tem sardas?'),
];
export const pergunta = (id: unknown) => PERGUNTAS.find((q) => q.id === id);
