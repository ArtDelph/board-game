// Tabuleiro da Imobiliária Brasil: 40 casas, da Partida em sentido horario.
export type Grupo = 'norte' | 'praias' | 'nordeste' | 'centro' | 'minas' | 'sul' | 'saopaulo' | 'rio';
export const GRUPOS: Record<Grupo, { nome: string; cor: string; obra: number }> = {
  norte: { nome: 'Norte', cor: '#8a5a3c', obra: 50 },
  praias: { nome: 'Praias do Nordeste', cor: '#8fcbe6', obra: 50 },
  nordeste: { nome: 'Nordeste histórico', cor: '#d977a8', obra: 100 },
  centro: { nome: 'Centro-Oeste', cor: '#ee8a3a', obra: 100 },
  minas: { nome: 'Minas Gerais', cor: '#d8432a', obra: 150 },
  sul: { nome: 'Sul', cor: '#f2d13c', obra: 150 },
  saopaulo: { nome: 'São Paulo', cor: '#3f8f5f', obra: 200 },
  rio: { nome: 'Rio de Janeiro', cor: '#3450a8', obra: 200 },
};

export type Casa =
  | { tipo: 'lugar'; nome: string; uf: string; grupo: Grupo; preco: number; /** Terreno, 1 a 4 casas, hotel. */ aluguel: number[] }
  | { tipo: 'transporte' | 'empresa'; nome: string; uf: string; preco: number }
  | { tipo: 'taxa'; nome: string; valor: number }
  | { tipo: 'partida' | 'sorte' | 'visita' | 'parada' | 'vaPreso'; nome: string };

const l = (nome: string, uf: string, grupo: Grupo, preco: number, ...aluguel: number[]): Casa => ({ tipo: 'lugar', nome, uf, grupo, preco, aluguel });
const t = (nome: string, uf: string): Casa => ({ tipo: 'transporte', nome, uf, preco: 200 });
const e = (nome: string, uf: string): Casa => ({ tipo: 'empresa', nome, uf, preco: 150 });
const sorte: Casa = { tipo: 'sorte', nome: 'Sorte ou Azar' };

export const CASAS: Casa[] = [
  { tipo: 'partida', nome: 'Partida' },
  l('Ver-o-Peso', 'PA', 'norte', 60, 5, 15, 40, 100, 170, 250),
  sorte,
  l('Teatro Amazonas', 'AM', 'norte', 70, 5, 20, 60, 180, 310, 440),
  { tipo: 'taxa', nome: 'Imposto de Renda', valor: 200 },
  t('Trem da Serra do Mar', 'PR'),
  l('Genipabu', 'RN', 'praias', 100, 6, 30, 90, 270, 400, 550),
  sorte,
  l('Jericoacoara', 'CE', 'praias', 100, 6, 30, 90, 270, 400, 550),
  l('Lençóis Maranhenses', 'MA', 'praias', 120, 8, 40, 100, 300, 450, 600),
  { tipo: 'visita', nome: 'Detenção' },
  l('Olinda', 'PE', 'nordeste', 140, 10, 50, 150, 450, 620, 750),
  e('Usina de Itaipu', 'PR'),
  l('Pelourinho', 'BA', 'nordeste', 140, 10, 50, 150, 450, 620, 750),
  l('Fernando de Noronha', 'PE', 'nordeste', 160, 12, 60, 180, 500, 700, 900),
  t('Elevador Lacerda', 'BA'),
  l('Pantanal', 'MT', 'centro', 180, 14, 70, 200, 550, 750, 950),
  sorte,
  l('Bonito', 'MS', 'centro', 180, 14, 70, 200, 550, 750, 950),
  l('Chapada dos Veadeiros', 'GO', 'centro', 200, 16, 80, 220, 600, 800, 1000),
  { tipo: 'parada', nome: 'Parada na Praia' },
  l('Ouro Preto', 'MG', 'minas', 220, 18, 90, 250, 700, 880, 1050),
  sorte,
  l('Pampulha', 'MG', 'minas', 220, 18, 90, 250, 700, 880, 1050),
  l('Inhotim', 'MG', 'minas', 240, 20, 100, 300, 750, 920, 1100),
  t('Maria-Fumaça de Tiradentes', 'MG'),
  l('Ilha do Mel', 'PR', 'sul', 260, 22, 110, 330, 800, 980, 1150),
  l('Gramado', 'RS', 'sul', 260, 22, 110, 330, 800, 980, 1150),
  e('Águas do São Francisco', 'BA'),
  l('Cataratas do Iguaçu', 'PR', 'sul', 280, 24, 120, 360, 850, 1020, 1200),
  { tipo: 'vaPreso', nome: 'Vá para a Detenção' },
  l('Ilhabela', 'SP', 'saopaulo', 300, 26, 130, 390, 900, 1100, 1280),
  l('Parque Ibirapuera', 'SP', 'saopaulo', 300, 26, 130, 390, 900, 1100, 1280),
  sorte,
  l('Avenida Paulista', 'SP', 'saopaulo', 320, 28, 150, 450, 1000, 1200, 1400),
  t('Bondinho do Pão de Açúcar', 'RJ'),
  sorte,
  l('Copacabana', 'RJ', 'rio', 350, 35, 175, 500, 1100, 1300, 1500),
  { tipo: 'taxa', nome: 'IPVA', valor: 100 },
  l('Cristo Redentor', 'RJ', 'rio', 400, 50, 200, 600, 1400, 1700, 2000),
];

export const DETENCAO = 10;
export const SALARIO = 200;
export const FIANCA = 50;
export const HOTEL = 5;

/** Casas do mesmo conjunto (cor, transportes ou empresas). */
export const conjunto = (i: number): number[] => {
  const c = CASAS[i];
  if (c.tipo === 'lugar') return CASAS.flatMap((x, k) => (x.tipo === 'lugar' && x.grupo === c.grupo ? [k] : []));
  return CASAS.flatMap((x, k) => (x.tipo === c.tipo ? [k] : []));
};
/** Preco de compra (0 = nao esta a venda). */
export const precoDe = (i: number) => { const c = CASAS[i]; return c && 'preco' in c ? c.preco : 0; };
export const hipotecaDe = (i: number) => precoDe(i) / 2;
export const resgateDe = (i: number) => Math.ceil(precoDe(i) * 0.55);
export const obraDe = (i: number) => { const c = CASAS[i]; return c?.tipo === 'lugar' ? GRUPOS[c.grupo].obra : 0; };

export type Efeito =
  | { t: 'ganha' | 'paga' | 'cada'; n: number }
  | { t: 'vai'; casa: number }
  | { t: 'volta'; n: number }
  | { t: 'preso' } | { t: 'livre' }
  | { t: 'transporte' }
  | { t: 'reforma'; casa: number; hotel: number };

export const CARTAS: { txt: string; ef: Efeito }[] = [
  { txt: 'Seu bloco arrastou a cidade inteira. Receba R$ 100.', ef: { t: 'ganha', n: 100 } },
  { txt: 'Restituição do imposto caiu na conta. Receba R$ 150.', ef: { t: 'ganha', n: 150 } },
  { txt: 'Sua barraca de pastel bombou na feira. Receba R$ 50.', ef: { t: 'ganha', n: 50 } },
  { txt: 'Décimo terceiro! Receba R$ 200.', ef: { t: 'ganha', n: 200 } },
  { txt: 'Venceu o concurso de quadrilha junina. Receba R$ 80.', ef: { t: 'ganha', n: 80 } },
  { txt: 'Achou dinheiro no bolso da calça. Receba R$ 20.', ef: { t: 'ganha', n: 20 } },
  { txt: 'É seu aniversário! Cada jogador lhe dá R$ 30.', ef: { t: 'cada', n: 30 } },
  { txt: 'O churrasco foi por sua conta. Pague R$ 60.', ef: { t: 'paga', n: 60 } },
  { txt: 'Multa por excesso de velocidade. Pague R$ 90.', ef: { t: 'paga', n: 90 } },
  { txt: 'O celular caiu no mar. Pague R$ 120.', ef: { t: 'paga', n: 120 } },
  { txt: 'Material escolar em janeiro. Pague R$ 50.', ef: { t: 'paga', n: 50 } },
  { txt: 'Chuva de verão: pague R$ 25 por casa e R$ 100 por hotel seus.', ef: { t: 'reforma', casa: 25, hotel: 100 } },
  { txt: 'Pegou a estrada certa: avance até a Partida.', ef: { t: 'vai', casa: 0 } },
  { txt: 'Réveillon em Copacabana! Avance até lá.', ef: { t: 'vai', casa: 37 } },
  { txt: 'Excursão da escola: avance até Ouro Preto.', ef: { t: 'vai', casa: 21 } },
  { txt: 'Carnaval em Olinda! Avance até lá.', ef: { t: 'vai', casa: 11 } },
  { txt: 'Passagem em promoção: avance até o próximo transporte.', ef: { t: 'transporte' } },
  { txt: 'Esqueceu a carteira: volte 3 casas.', ef: { t: 'volta', n: 3 } },
  { txt: 'Caiu na blitz. Vá para a Detenção, sem passar pela Partida.', ef: { t: 'preso' } },
  { txt: 'Habeas corpus: guarde para sair da Detenção de graça.', ef: { t: 'livre' } },
  { txt: 'Seu advogado é bom: guarde para sair da Detenção de graça.', ef: { t: 'livre' } },
];
