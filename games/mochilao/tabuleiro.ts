export type Regiao = 'norte' | 'centro' | 'sul' | 'nordeste' | 'sudeste';
export const REGIOES: Record<Regiao, { nome: string; cor: string }> = {
  norte: { nome: 'Norte', cor: '#2f8f5b' },
  centro: { nome: 'Centro-Oeste', cor: '#e08a1e' },
  sul: { nome: 'Sul', cor: '#2f74c0' },
  nordeste: { nome: 'Nordeste', cor: '#d8432a' },
  sudeste: { nome: 'Sudeste', cor: '#7d4fa8' },
};
export type Casa =
  | { tipo: 'destino'; nome: string; uf: string; regiao: Regiao; preco: number }
  | { tipo: 'transporte'; nome: string; preco: number }
  | { tipo: 'partida' | 'postal' | 'engarrafado' | 'festa' | 'carona'; nome: string };

const d = (regiao: Regiao, nome: string, uf: string, preco: number): Casa => ({ tipo: 'destino', nome, uf, regiao, preco });
const t = (nome: string): Casa => ({ tipo: 'transporte', nome, preco: 120 });
const postal: Casa = { tipo: 'postal', nome: 'Cartão-postal' };

/** 32 casas em volta da mesa, no sentido horário; cada canto é uma casa especial. */
export const CASAS: Casa[] = [
  { tipo: 'partida', nome: 'Rodoviária' },
  d('norte', 'Alter do Chão', 'PA', 60), d('norte', 'Ver-o-Peso', 'PA', 60), postal, d('norte', 'Teatro Amazonas', 'AM', 70),
  t('Barco de rio'), d('norte', 'Jalapão', 'TO', 80), d('centro', 'Bonito', 'MS', 90),
  { tipo: 'engarrafado', nome: 'Engarrafamento' },
  d('centro', 'Pantanal', 'MT', 100), d('centro', 'Chapada dos Veadeiros', 'GO', 100), postal, d('centro', 'Brasília', 'DF', 120),
  t('Trem da serra'), d('sul', 'Cataratas do Iguaçu', 'PR', 130), d('sul', 'Gramado', 'RS', 130),
  { tipo: 'festa', nome: 'Festa junina' },
  d('sul', 'Florianópolis', 'SC', 140), d('sul', 'Jardim Botânico', 'PR', 150), postal, d('nordeste', 'Pelourinho', 'BA', 160),
  t('Jangada'), d('nordeste', 'Lençóis Maranhenses', 'MA', 160), d('nordeste', 'Porto de Galinhas', 'PE', 170),
  { tipo: 'carona', nome: 'Carona' },
  d('nordeste', 'Fernando de Noronha', 'PE', 190), d('sudeste', 'Ouro Preto', 'MG', 200), postal, d('sudeste', 'Avenida Paulista', 'SP', 210),
  t('Balão'), d('sudeste', 'Paraty', 'RJ', 220), d('sudeste', 'Cristo Redentor', 'RJ', 250),
];
export const TOTAL = CASAS.length;
export const INICIAL = 900;
export const DIARIA = 120;
export const PREMIO_FESTA = 80;
export const NIVEIS = ['Sem hospedagem', 'Camping', 'Pousada', 'Resort'];
const FATOR_NIVEL = [1, 3, 6, 10];
const FATOR_ROTEIRO = [1, 1.25, 1.5, 2];

export const preco = (i: number) => { const c = CASAS[i]; return c && 'preco' in c ? c.preco : 0; };
export const custoObra = (i: number) => preco(i) / 2;
/** O que o banco paga por tudo que está na casa (metade do investido). */
export const valorVenda = (i: number, nivel: number) => Math.floor((preco(i) + nivel * custoObra(i)) / 2);
const mesmoGrupo = (a: Casa, b: Casa) => a.tipo === b.tipo && (a.tipo !== 'destino' || (b.tipo === 'destino' && a.regiao === b.regiao));
/** Quantas casas do mesmo grupo (região ou transportes) `p` tem. */
export const noGrupo = (dono: (string | null)[], i: number, p: string) => CASAS.filter((c, k) => dono[k] === p && mesmoGrupo(c, CASAS[i])).length;
/** Diária cobrada na casa `i` quando o dono tem `n` do grupo. */
export function diaria(i: number, nivel: number, n: number) {
  if (CASAS[i].tipo === 'transporte') return [25, 50, 90, 140][n - 1] ?? 0;
  return Math.round((preco(i) * 0.15 * FATOR_NIVEL[nivel] * (FATOR_ROTEIRO[n - 1] ?? 1)) / 5) * 5;
}

/** `ganha`: dinheiro (negativo = paga). `anda`: casas para a frente ou para trás. `perde`: fica sem a próxima vez. */
export type Postal = { t: string; ganha?: number; anda?: number; perde?: true; porNivel?: number; porRegiao?: number; todos?: number };
export const POSTAIS: Postal[] = [
  { t: 'Sua foto do pôr do sol venceu um concurso.', ganha: 100 },
  { t: 'Vendeu brigadeiro na praia e acabou tudo.', ganha: 60 },
  { t: 'Achou uma nota esquecida no bolso da bermuda.', ganha: 40 },
  { t: 'A mochila rasgou: hora de comprar outra.', ganha: -50 },
  { t: 'Exagerou nas lembrancinhas para a família.', ganha: -80 },
  { t: 'O chinelo arrebentou no meio da trilha.', ganha: -30 },
  { t: 'Atalho de terra batida: ande 3 casas.', anda: 3 },
  { t: 'Vento a favor: ande 5 casas.', anda: 5 },
  { t: 'Esqueceu o carregador: volte 2 casas.', anda: -2 },
  { t: 'Dormiu na rede e perdeu o ônibus.', perde: true },
  { t: 'Temporal: conserte os telhados, 25 por nível de hospedagem.', porNivel: -25 },
  { t: 'Feriadão! Receba 30 por nível de hospedagem.', porNivel: 30 },
  { t: 'Carimbos no caderno: receba 35 por região em que você tem destino.', porRegiao: 35 },
  { t: 'Rodada de açaí por sua conta: 20 para cada viajante.', todos: 20 },
];
