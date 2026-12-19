// Conteudo do Coup base: so ids e regras de cada personagem (nomes/arte em themes/).
// Manual: "Componentes" e "Acoes de personagem" / "Bloqueios".

export type CartaId = 'duque' | 'assassino' | 'capitao' | 'embaixador' | 'condessa' | 'inquisidor';

export type AcaoId =
  | 'renda'
  | 'ajudaExterna'
  | 'golpe'
  | 'taxar'
  | 'assassinar'
  | 'extorquir'
  | 'trocar'
  | 'trocarInq'
  | 'examinar';

export interface DefCarta {
  /** Acao de personagem que a carta permite declarar (null = so bloqueia). */
  acao: AcaoId | null;
  /** Acoes que a carta pode bloquear. */
  bloqueia: AcaoId[];
}

// Manual "Acoes de personagem" + "Bloqueios".
export const CARTAS: Record<CartaId, DefCarta> = {
  duque: { acao: 'taxar', bloqueia: ['ajudaExterna'] },
  assassino: { acao: 'assassinar', bloqueia: [] },
  capitao: { acao: 'extorquir', bloqueia: ['extorquir'] },
  embaixador: { acao: 'trocar', bloqueia: ['extorquir'] },
  condessa: { acao: null, bloqueia: ['assassinar'] },
  // Variante: o Inquisidor substitui o Embaixador (Trocar compra 1; Examinar uma carta do alvo).
  inquisidor: { acao: 'examinar', bloqueia: ['extorquir'] },
};

// Manual "Componentes": 15 cartas, 3 de cada.
export const COPIAS_POR_CARTA = 3;

export interface DefAcao {
  custo: number;
  temAlvo: boolean;
}

// Manual "Acoes gerais" e "Acoes de personagem".
export const ACOES: Record<AcaoId, DefAcao> = {
  renda: { custo: 0, temAlvo: false },
  ajudaExterna: { custo: 0, temAlvo: false },
  golpe: { custo: 7, temAlvo: true },
  taxar: { custo: 0, temAlvo: false },
  assassinar: { custo: 3, temAlvo: true },
  extorquir: { custo: 0, temAlvo: true },
  trocar: { custo: 0, temAlvo: false },
  trocarInq: { custo: 0, temAlvo: false },
  examinar: { custo: 0, temAlvo: true },
};

export const IDS_CARTAS = Object.keys(CARTAS) as CartaId[];

/** Cartas usadas na partida: base (com Embaixador) ou variante (Inquisidor no lugar dele). */
export const cartasDoJogo = (inquisidor: boolean): CartaId[] => IDS_CARTAS.filter((c) => c !== (inquisidor ? 'embaixador' : 'inquisidor'));

const PERSONAGEM: Partial<Record<AcaoId, CartaId>> = {
  taxar: 'duque', assassinar: 'assassino', extorquir: 'capitao', trocar: 'embaixador', trocarInq: 'inquisidor', examinar: 'inquisidor',
};

/** Personagem declarado pela acao (null = acao geral, nao contestavel). */
export function personagemDaAcao(acao: AcaoId): CartaId | null {
  return PERSONAGEM[acao] ?? null;
}

export function bloqueadoresDe(acao: AcaoId, inquisidor = false): CartaId[] {
  return cartasDoJogo(inquisidor).filter((c) => CARTAS[c].bloqueia.includes(acao));
}
