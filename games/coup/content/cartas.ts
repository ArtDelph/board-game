// Conteudo do Coup: so ids e regras de cada personagem (nomes/arte em themes/).
// Manual: "Componentes" e "Acoes de personagem" / "Bloqueios".
// Promos oficiais (Bufao, Burocrata, Burgues, Benfeitor): docs/expansoes-coup.md.

export type CartaId =
  | 'duque'
  | 'assassino'
  | 'capitao'
  | 'embaixador'
  | 'condessa'
  | 'inquisidor'
  | 'bufao'
  | 'burocrata'
  | 'burgues'
  | 'benfeitor';

export type AcaoId =
  | 'renda'
  | 'ajudaExterna'
  | 'golpe'
  | 'taxar'
  | 'assassinar'
  | 'extorquir'
  | 'trocar'
  | 'trocarInq'
  | 'examinar'
  | 'desordem'
  | 'cooperacao'
  | 'redistribuicao'
  | 'dividendos'
  // Reforma / Inquisicao (regras em docs/duvidas.md §Reforma e Inquisicao).
  | 'conversao'
  | 'corrupcao'
  | 'subverter';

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
  // expansoes-coup.md §Acoes de personagem / §Acoes contrarias.
  bufao: { acao: 'desordem', bloqueia: ['extorquir', 'desordem'] },
  burocrata: { acao: 'cooperacao', bloqueia: ['ajudaExterna'] },
  burgues: { acao: 'dividendos', bloqueia: [] },
  benfeitor: { acao: 'redistribuicao', bloqueia: ['redistribuicao'] },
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
  desordem: { custo: 0, temAlvo: true },
  cooperacao: { custo: 0, temAlvo: true }, // alvo = adversario que recebe 1 moeda
  redistribuicao: { custo: 0, temAlvo: false }, // doador/receptor ficam em Pendente.redistribuicao
  dividendos: { custo: 0, temAlvo: false },
  // Reforma §Conversao: 1 (a propria religiao) ou 2 (de outro jogador); alvo opcional, tratado no move.
  conversao: { custo: 1, temAlvo: false },
  // Reforma §Corrupcao: sem custo; pega o Asilo.
  corrupcao: { custo: 0, temAlvo: false },
  // Inquisicao §Subverter: 1 moeda ao Tesouro, vira o marcador.
  subverter: { custo: 1, temAlvo: false },
};

export const IDS_CARTAS = Object.keys(CARTAS) as CartaId[];

/** Opcoes de cartas da partida (setupData). */
export interface OpcoesCoup {
  inquisidor?: boolean;
  embaixador?: CartaId;
  duque?: CartaId;
  /** Variante A Reforma: religioes, Asilo, Conversao e Corrupcao. */
  reforma?: boolean;
  /** Variante A Inquisicao: forca Inquisidor e Duque originais; marcador + Subverter. */
  inquisicao?: boolean;
  /** Marcador da Inquisicao (ausente = 'inquisidor', estado inicial). */
  marcador?: 'duque' | 'inquisidor';
  /** Variante Desordem Ineficaz (Bufao). */
  desordemIneficaz?: boolean;
}

// expansoes-coup.md §Substituicao: quem pode ocupar cada vaga.
export const VAGA_EMBAIXADOR: CartaId[] = ['embaixador', 'inquisidor', 'bufao', 'benfeitor'];
export const VAGA_DUQUE: CartaId[] = ['duque', 'burocrata', 'burgues'];

const normalizar = (opts: OpcoesCoup | boolean | undefined): OpcoesCoup =>
  typeof opts === 'boolean' ? { inquisidor: opts } : (opts ?? {});

function vagas(opts: OpcoesCoup | boolean | undefined): { duque: CartaId; embaixador: CartaId } {
  const o = normalizar(opts);
  // Inquisicao: regra sobre o Duque original + Inquisidor; ignora promos das duas vagas.
  if (o.inquisicao) return { duque: 'duque', embaixador: 'inquisidor' };
  // Promo na vaga do Embaixador vence o Inquisidor.
  const emb = o.embaixador && VAGA_EMBAIXADOR.includes(o.embaixador) ? o.embaixador : o.inquisidor ? 'inquisidor' : 'embaixador';
  const duq = o.duque && VAGA_DUQUE.includes(o.duque) ? o.duque : 'duque';
  return { duque: duq, embaixador: emb };
}

/** Os 5 personagens da partida (3 copias de cada no baralho). Aceita `boolean` (= inquisidor) por compatibilidade. */
export function cartasDoJogo(opts: OpcoesCoup | boolean = {}): CartaId[] {
  const v = vagas(opts);
  return [v.duque, 'assassino', 'capitao', v.embaixador, 'condessa'];
}

const PERSONAGEM: Partial<Record<AcaoId, CartaId>> = {
  taxar: 'duque', assassinar: 'assassino', extorquir: 'capitao', trocar: 'embaixador', trocarInq: 'inquisidor', examinar: 'inquisidor',
  desordem: 'bufao', cooperacao: 'burocrata', redistribuicao: 'benfeitor', dividendos: 'burgues',
};

/** Personagem declarado pela acao (null = acao geral, nao contestavel). */
export function personagemDaAcao(acao: AcaoId): CartaId | null {
  return PERSONAGEM[acao] ?? null;
}

/** Cartas da partida que bloqueiam a acao (a carta substituida perde seus bloqueios). */
export function bloqueadoresDe(acao: AcaoId, opts: OpcoesCoup | boolean = {}): CartaId[] {
  const o = normalizar(opts);
  // Inquisicao: com o marcador no Inquisidor, alegar o Inquisidor "bloqueia" Taxar (paga 1 ao alegante).
  const inqTaxa = acao === 'taxar' && !!o.inquisicao && (o.marcador ?? 'inquisidor') === 'inquisidor';
  return cartasDoJogo(opts).filter((c) => CARTAS[c].bloqueia.includes(acao) || (inqTaxa && c === 'inquisidor'));
}

/** Reforma §Corrupcao: a carta da vaga do Duque (Duque/Burocrata/Burgues) que o ator alega NAO ter. */
export function CARTA_CORRUPCAO(opts: OpcoesCoup | boolean = {}): CartaId {
  return vagas(opts).duque;
}

/** Acoes que o jogador da vez pode declarar nesta partida. */
export function acoesDisponiveis(opts: OpcoesCoup | boolean = {}): AcaoId[] {
  const v = vagas(opts);
  const base: AcaoId[] = ['renda', 'ajudaExterna', 'golpe', 'assassinar', 'extorquir'];
  const doDuque = CARTAS[v.duque].acao!; // taxar | cooperacao | dividendos
  // Inquisidor: Trocar (compra 1) + Examinar.
  const doEmb: AcaoId[] = v.embaixador === 'inquisidor' ? ['trocarInq', 'examinar'] : [CARTAS[v.embaixador].acao!];
  const o = normalizar(opts);
  const extras: AcaoId[] = [
    ...(o.reforma ? (['conversao', 'corrupcao'] as AcaoId[]) : []),
    ...(o.inquisicao ? (['subverter'] as AcaoId[]) : []),
  ];
  return [...base, doDuque, ...doEmb, ...extras];
}
