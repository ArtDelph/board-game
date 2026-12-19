import type { AcaoId, CartaId } from '../content/cartas';

// Tema padrao: nomes exibidos. Skins/DLC criam outro arquivo com o mesmo formato.
export interface TemaCoup {
  id: string;
  cartas: Record<CartaId, { nome: string; arte?: string }>;
  acoes: Record<AcaoId, string>;
}

export const temaClassico: TemaCoup = {
  id: 'classico',
  cartas: {
    duque: { nome: 'Duque' },
    assassino: { nome: 'Assassino' },
    capitao: { nome: 'Capitão' },
    embaixador: { nome: 'Embaixador' },
    condessa: { nome: 'Condessa' },
    inquisidor: { nome: 'Inquisidor' },
    bufao: { nome: 'Bufão' },
    burocrata: { nome: 'Burocrata' },
    burgues: { nome: 'Burguês' },
    benfeitor: { nome: 'Benfeitor' },
  },
  acoes: {
    renda: 'Renda',
    ajudaExterna: 'Ajuda Externa',
    golpe: 'Golpe',
    taxar: 'Taxar',
    assassinar: 'Assassinar',
    extorquir: 'Extorquir',
    trocar: 'Trocar',
    trocarInq: 'Trocar',
    examinar: 'Examinar',
    desordem: 'Desordem',
    cooperacao: 'Cooperação',
    redistribuicao: 'Redistribuição',
    dividendos: 'Dividendos',
    conversao: 'Conversão',
    corrupcao: 'Corrupção',
    subverter: 'Subverter',
  },
};
