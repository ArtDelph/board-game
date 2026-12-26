// Cartas do Lobisomem (textos próprios), sugestões de composição e validação da sala.
export type Time = 'vila' | 'lobos' | 'ambiguo' | 'solitario';
export type Expansao = 'base' | 'personagens' | 'aldeia' | 'luaNova';
export interface Papel { id: string; nome: string; descricao: string; time: Time; expansao: Expansao }

const p = (id: string, nome: string, time: Time, expansao: Expansao, descricao: string): Papel => ({ id, nome, time, expansao, descricao });

export const PAPEIS = [
  p('aldeao', 'Aldeão', 'vila', 'base', 'Sem poder especial: só a conversa e o voto.'),
  p('aldeaoHonesto', 'Aldeão de Confiança', 'vila', 'personagens', 'Todos sabem desde o começo que é um aldeão comum.'),
  p('lobisomem', 'Lobisomem', 'lobos', 'base', 'À noite escolhe a vítima junto com a alcateia.'),
  p('loboMau', 'Lobo Mau Grande', 'lobos', 'personagens', 'Enquanto nenhum lobo, criança selvagem ou cão-lobo morrer, devora uma segunda vítima.'),
  p('paiInfecto', 'Pai Infecto dos Lobos', 'lobos', 'personagens', 'Uma vez no jogo transforma a vítima da alcateia em lobisomem.'),
  p('loboBranco', 'Lobo Branco', 'solitario', 'personagens', 'Caça com os lobos e, em noites alternadas, pode matar um deles. Vence sozinho.'),
  p('vidente', 'Vidente', 'vila', 'base', 'Toda noite vê a carta de um jogador.'),
  p('bruxa', 'Bruxa', 'vila', 'base', 'Uma poção para salvar a vítima dos lobos e uma para envenenar alguém.'),
  p('cacador', 'Caçador', 'vila', 'base', 'Ao ser devorado, executado ou morrer de amor, atira em alguém.'),
  p('cupido', 'Cupido', 'vila', 'base', 'Na primeira noite une dois apaixonados: se um morre, o outro morre junto.'),
  p('menina', 'Menina Curiosa', 'vila', 'base', 'Pode espiar os lobos, com o risco de ser apanhada e virar a vítima.'),
  p('ladrao', 'Ladrão', 'ambiguo', 'base', 'Na primeira noite pode trocar sua carta por uma das duas que sobraram.'),
  p('bobo', 'Bobo da Vila', 'vila', 'personagens', 'Se a vila o condenar, é perdoado, mas perde o voto.'),
  p('anciao', 'Ancião', 'vila', 'personagens', 'Resiste ao primeiro ataque dos lobos. Se a vila o matar, ela perde os poderes.'),
  p('bode', 'Bode Expiatório', 'vila', 'personagens', 'Morre no lugar em caso de empate e escolhe quem vota no dia seguinte.'),
  p('protetor', 'Protetor', 'vila', 'personagens', 'Toda noite protege alguém dos lobos (nunca o mesmo duas noites seguidas).'),
  p('flautista', 'Flautista', 'solitario', 'personagens', 'Encanta duas pessoas por noite. Vence quando todos os outros vivos estiverem encantados.'),
  p('irmas', 'Duas Irmãs', 'vila', 'personagens', 'Duas cartas: elas se reconhecem.'),
  p('irmaos', 'Três Irmãos', 'vila', 'personagens', 'Três cartas: eles se reconhecem.'),
  p('crianca', 'Criança Selvagem', 'ambiguo', 'personagens', 'Escolhe um modelo. Se ele morrer, vira lobisomem.'),
  p('caoLobo', 'Cão-Lobo', 'ambiguo', 'personagens', 'Na primeira noite decide ser aldeão ou lobisomem.'),
  p('urso', 'Domador de Urso', 'vila', 'personagens', 'De manhã o urso rosna se houver um lobo ao lado dele.'),
  p('serva', 'Serva Devotada', 'ambiguo', 'personagens', 'Pode assumir a carta de quem a vila condenou.'),
  p('ator', 'Ator', 'ambiguo', 'personagens', 'Três cartas na mesa: a cada noite usa o poder de uma, uma vez cada.'),
  p('cavaleiro', 'Cavaleiro da Espada Enferrujada', 'vila', 'personagens', 'Se devorado, o primeiro lobo à sua esquerda morre de infecção na noite seguinte.'),
  p('raposa', 'Raposa', 'vila', 'personagens', 'Fareja três vizinhos; se não houver lobo entre eles, perde o faro.'),
  p('juiz', 'Juiz Gago', 'vila', 'personagens', 'Uma vez no jogo provoca em segredo uma segunda votação.'),
  p('anjo', 'Anjo', 'solitario', 'personagens', 'Vence se morrer na primeira votação ou na primeira noite; senão vira aldeão.'),
  p('sectario', 'Sectário Abominável', 'solitario', 'personagens', 'A mesa é dividida em dois grupos: vence quando o outro grupo estiver todo morto.'),
  p('incendiario', 'Incendiário', 'vila', 'aldeia', 'Uma vez incendeia uma casa; se for a da vítima, ela escapa e um lobo se queima.'),
  p('corvo', 'Fofoqueiro', 'vila', 'aldeia', 'Toda noite pode acusar alguém, que começa a votação com 2 votos.'),
  p('cigana', 'Cigana', 'vila', 'luaNova', 'Faz o primeiro morto responder sim ou não a uma pergunta (até 5 vezes).'),
] as const;
export type Id = (typeof PAPEIS)[number]['id'];
export const PAPEL = Object.fromEntries(PAPEIS.map((x) => [x.id, x])) as Record<Id, Papel>;

/** Cartas que sempre são lobo. */
export const LOBOS: readonly string[] = ['lobisomem', 'loboMau', 'paiInfecto', 'loboBranco'];
/** Poderes que o Ator pode pegar emprestado. */
export const DO_ATOR: readonly Id[] = ['vidente', 'protetor', 'raposa', 'corvo', 'bruxa', 'cacador'];

export type Composicao = Partial<Record<Id, number>>;

/** null = composição aceita. Faltando cartas, o `completar` enche de aldeões; sobrando, o `sortear` escolhe quais entram. */
export function validar(n: number, c: Composicao): string | null {
  if (n < 6 || n > 18) return 'De 6 a 18 jogadores.';
  let total = 0, lobos = 0;
  for (const [id, q] of Object.entries(c)) {
    if (!Object.hasOwn(PAPEL, id)) return 'Papel desconhecido.';
    if (!Number.isInteger(q) || q! < 0 || q! > 18) return 'Quantidade inválida.';
    if (!q) continue;
    const nome = PAPEL[id as Id].nome;
    if (id === 'irmas' && q !== 2) return 'As irmãs são duas cartas.';
    if (id === 'irmaos' && q !== 3) return 'Os irmãos são três cartas.';
    if (!['aldeao', 'lobisomem', 'irmas', 'irmaos'].includes(id) && q > 1) return `Só cabe uma carta de ${nome}.`;
    total += q;
    if (LOBOS.includes(id)) lobos += q;
  }
  if (!lobos) return 'Coloque pelo menos um lobisomem.';
  // Sobrando cartas, o sorteio é que limita os lobos.
  if (total <= n && lobos * 2 >= n) return 'Os lobos precisam ser menos da metade.';
  return null;
}

export function completar(n: number, c: Composicao): Composicao {
  const total = (Object.values(c) as number[]).reduce((s, q) => s + q, 0);
  return total < n ? { ...c, aldeao: (c.aldeao ?? 0) + n - total } : { ...c };
}

/**
 * As `n` cartas da partida. Com mais cartas na sala do que jogadores, sorteia: os lobos na quantidade
 * da combinação sugerida (ou menos, se houver menos), depois os demais; irmãs e irmãos entram juntos.
 */
export function sortear(n: number, c: Composicao, embaralhar: <T>(l: T[]) => T[]): Id[] {
  const cartas = (Object.entries(c) as [Id, number][]).flatMap(([id, q]) => Array<Id>(q).fill(id));
  if (cartas.length <= n) return [...cartas, ...Array<Id>(n - cartas.length).fill('aldeao')];
  const m = embaralhar(cartas.filter((id) => LOBOS.includes(id))).slice(0, sugestao(n).lobisomem);
  const grupos = new Set<Id>(['irmas', 'irmaos']);
  const blocos = [
    ...cartas.filter((id) => !LOBOS.includes(id) && !grupos.has(id)).map((id) => [id]),
    ...[...grupos].filter((id) => c[id]).map((id) => Array<Id>(c[id]!).fill(id)),
  ];
  for (const b of embaralhar(blocos)) if (m.length + b.length <= n) m.push(...b);
  while (m.length < n) m.push('aldeao');
  return m;
}

/** Combinação equilibrada para n jogadores. */
export function sugestao(n: number): Composicao {
  const lobos = n >= 18 ? 4 : n >= 12 ? 3 : n >= 7 ? 2 : 1;
  const c: Composicao = { lobisomem: lobos };
  const extras: [number, Id][] = [[6, 'vidente'], [6, 'bruxa'], [8, 'cacador'], [9, 'cupido'], [10, 'protetor'], [11, 'anciao'], [13, 'menina'], [14, 'bobo'], [15, 'corvo'], [16, 'raposa'], [17, 'urso']];
  for (const [min, id] of extras) if (n >= min) c[id] = 1;
  return completar(n, c);
}

/** Outras combinações prontas para a sala (mínimo de jogadores). */
export const PRONTAS: { nome: string; min: number; max: number; papeis: (n: number) => Composicao }[] = [
  { nome: 'Sugerida', min: 6, max: 18, papeis: sugestao },
  { nome: 'Só o essencial', min: 6, max: 12, papeis: (n) => completar(n, { lobisomem: n >= 9 ? 2 : 1, vidente: 1 }) },
  { nome: 'Alcateia estranha', min: 10, max: 18, papeis: (n) => completar(n, { lobisomem: n >= 15 ? 2 : 1, paiInfecto: 1, loboMau: 1, vidente: 1, bruxa: 1, protetor: 1, caoLobo: 1, crianca: 1 }) },
  { nome: 'Cada um por si', min: 12, max: 18, papeis: (n) => completar(n, { lobisomem: 2, loboBranco: 1, flautista: 1, anjo: 1, sectario: 1, vidente: 1, bruxa: 1, cacador: 1, cupido: 1 }) },
  { nome: 'Vila cheia', min: 13, max: 18, papeis: (n) => completar(n, { lobisomem: 3, irmas: 2, irmaos: 3, raposa: 1, urso: 1, cavaleiro: 1, juiz: 1, bode: 1 }) },
];

export const PERGUNTAS = [
  'Há um lobisomem entre os meus dois vizinhos?',
  'A alcateia tem mais de dois lobos vivos?',
  'Quem nos acusou mais alto ontem é inocente?',
  'O xerife é da vila?',
  'Fui eu que votei certo da última vez?',
  'Você morreu por engano da vila?',
  'Há algum solitário ainda vivo?',
  'Devo confiar em quem me defendeu?',
];

export const EVENTOS: Record<string, { nome: string; texto: string }> = {
  sonambulismo: { nome: 'Sonambulismo', texto: 'Daqui em diante, o que a vidente enxergar é anunciado (sem dizer de quem).' },
  caraCoroa: { nome: 'Cara ou Coroa', texto: 'Hoje o condenado ainda tem uma moeda: pode escapar.' },
  entusiasmo: { nome: 'Entusiasmo', texto: 'Se a vila condenar um lobo hoje, há uma segunda votação.' },
  milagre: { nome: 'Milagre', texto: 'Ninguém morreu nesta noite.' },
};
