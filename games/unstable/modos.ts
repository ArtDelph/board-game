// Modos de jogo do Unstable Unicorns (jogo original). Regras: docs/manuais/estabulo-selvagem.md §10.

export type Modo = 'classico' | 'controle' | 'caos';

/** §10: modos da sala (setupData.modo). Padrao: classico. */
export const MODOS: { id: Modo; nome: string; sub: string }[] = [
  { id: 'classico', nome: 'Clássico', sub: 'Regras normais do manual' },
  { id: 'controle', nome: 'Controle', sub: 'Mão de 7, limite 6, mais Contraventos e meta +1' },
  { id: 'caos', nome: 'Caos', sub: 'Compra 2, 2 ações por turno, meta -1 e Eventos do Bosque a cada rodada' },
];

/** Valida setupData.modo (Lobby e setup, §10). Ausente = classico; desconhecido lanca erro. */
export function validarModo(x: unknown): Modo {
  if (x === undefined || x === null) return 'classico';
  const m = MODOS.find((d) => d.id === x);
  if (!m) throw new Error(`Modo desconhecido: ${String(x)}`);
  return m.id;
}

/** §10.1 Controle: Contraventos extras misturados ao baralho. */
export const CONTRAVENTOS_EXTRA = 6;

export type EventoId =
  | 'neblina' | 'estacao-farta' | 'debandada' | 'chuva-de-sementes' | 'geada' | 'lua-cheia'
  | 'trilha-estreita' | 'ninho-aberto' | 'folhas-secas' | 'espinheiro' | 'redemoinho' | 'ventania';

/** §10.3 Baralho de Eventos do Bosque (originais). Valem do inicio da rodada ate o inicio da proxima. */
export const EVENTOS: { id: EventoId; nome: string; texto: string }[] = [
  { id: 'neblina', nome: 'Neblina', texto: 'Ninguém pode jogar Instantâneas nesta rodada.' },
  { id: 'estacao-farta', nome: 'Estação Farta', texto: 'Sempre que uma Criatura entrar num estábulo, o dono compra 1 carta.' },
  { id: 'debandada', nome: 'Debandada', texto: 'Ao virar: quem tem mais Criaturas sacrifica 1 Criatura (empate: todos os empatados).' },
  { id: 'chuva-de-sementes', nome: 'Chuva de Sementes', texto: 'Ao virar: cada jogador compra 1 carta.' },
  { id: 'geada', nome: 'Geada', texto: 'O limite de mão de todos é no máximo 4 nesta rodada.' },
  { id: 'lua-cheia', nome: 'Lua Cheia', texto: 'Cada turno desta rodada tem 1 ação a mais.' },
  { id: 'trilha-estreita', nome: 'Trilha Estreita', texto: 'Cada turno desta rodada tem só 1 ação.' },
  { id: 'ninho-aberto', nome: 'Ninho Aberto', texto: 'Ao virar: quem tem menos Criaturas pega 1 Filhote do Berçário (empate: todos os empatados).' },
  { id: 'folhas-secas', nome: 'Folhas Secas', texto: 'Ninguém pode jogar Magias nesta rodada.' },
  { id: 'espinheiro', nome: 'Espinheiro', texto: 'Nenhuma carta pode ser destruída nesta rodada.' },
  { id: 'redemoinho', nome: 'Redemoinho', texto: 'Ao virar: cada jogador passa a mão inteira para o próximo jogador da ordem.' },
  { id: 'ventania', nome: 'Ventania', texto: 'Ao virar: cada jogador descarta 1 carta.' },
];
export const evento = (id: string) => EVENTOS.find((e) => e.id === id)!;
