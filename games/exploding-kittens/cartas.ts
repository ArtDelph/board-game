// Exploding Kittens: catalogo de cartas e baralhos. Fonte: docs/manuais/exploding-kittens.md.
// Nome (EN) e arte NAO mudam; so `textoPt` (funcao) e traduzido. `arte` = arquivo em assets/exploding-kittens/cartas/<arte>.webp.
export type BaralhoId = 'original' | 'nsfw' | 'cat-burglar' | 'party' | 'recipes' | 'good-vs-evil' | 'zombie' | '2-player';
export type ExpId = 'imploding' | 'streaking' | 'barking';
export type Tipo = 'acao' | 'gato' | 'reativa' | 'defuse' | 'kitten' | 'especial';

export interface CartaDef {
  id: string; nome: string; tipo: Tipo; efeito: string; textoPt: string; arte: string;
  qtd: Partial<Record<BaralhoId | ExpId, number>>;
  n?: number;            // quantas cartas (See/Alter/Share/Reveal)
  gato?: string;         // nome do gato ('*' = Feral Cat)
  qualquer?: boolean;    // pode ser jogada a qualquer momento (fora da vez)
  morto?: boolean;       // mortos tambem podem jogar
  semNope?: boolean;     // nao pode levar Nope
  alvo?: 'vivo' | 'vivoComMao' | 'morto'; // alvo escolhido ao jogar
  fora?: boolean;        // nunca entra no baralho (playmat / mesa)
}

export interface BaralhoInfo { id: BaralhoId; nome: string; sub: string; jog: [number, number] }
export interface ExpInfo { id: ExpId; nome: string; sub: string }
export const BARALHOS: BaralhoInfo[] = [
  { id: 'original', nome: 'Original', sub: '56 cartas', jog: [2, 5] },
  { id: 'nsfw', nome: 'NSFW', sub: 'Humor adulto, 56 cartas', jog: [2, 5] },
  { id: 'cat-burglar', nome: 'Cat Burglar', sub: 'Igual ao Original', jog: [2, 5] },
  { id: 'party', nome: 'Party Pack', sub: '120 cartas, até 10', jog: [2, 10] },
  { id: 'recipes', nome: 'Recipes for Disaster', sub: '121 cartas', jog: [2, 5] },
  { id: 'good-vs-evil', nome: 'Good vs Evil', sub: '55 cartas, com playmat', jog: [2, 5] },
  { id: 'zombie', nome: 'Zombie Kittens', sub: '61 cartas, mortos voltam', jog: [2, 5] },
  { id: '2-player', nome: '2-Player', sub: '32 cartas, só 2', jog: [2, 2] },
];
export const EXPANSOES: ExpInfo[] = [
  { id: 'imploding', nome: 'Imploding Kittens', sub: '+20 cartas' },
  { id: 'streaking', nome: 'Streaking Kittens', sub: '+15 cartas' },
  { id: 'barking', nome: 'Barking Kittens', sub: '+20 cartas, com Tower of Power' },
];

const C = (id: string, nome: string, tipo: Tipo, efeito: string, textoPt: string, qtd: CartaDef['qtd'], x: Partial<CartaDef> = {}): CartaDef =>
  ({ id, nome, tipo, efeito, textoPt, qtd, arte: id, ...x });
const gato = (id: string, nome: string, qtd: CartaDef['qtd']) =>
  C(id, nome, 'gato', 'gato', 'Sem efeito sozinha. Par de gatos iguais: rouba uma carta aleatória de um jogador. Trinca: nomeie uma carta e pegue-a se o alvo tiver.', qtd, { gato: id });

export const CARTAS: CartaDef[] = [
  // Gatos
  gato('beard-cat', 'Beard Cat', { original: 4, 'cat-burglar': 4, party: 7, recipes: 4, '2-player': 4 }),
  gato('cattermelon', 'Cattermelon', { original: 4, 'cat-burglar': 4, party: 7 }),
  gato('hairy-potato-cat', 'Hairy Potato Cat', { original: 4, 'cat-burglar': 4, party: 7 }),
  gato('rainbow-ralphing-cat', 'Rainbow-Ralphing Cat', { original: 4, 'cat-burglar': 4, party: 7, recipes: 4, '2-player': 4 }),
  gato('tacocat', 'Tacocat', { original: 4, 'cat-burglar': 4, party: 7, recipes: 4, '2-player': 4 }),
  gato('bikini-cat', 'Bikini Cat', { nsfw: 4 }),
  gato('cat-s-schrodinger', "Cat's Schrödinger", { nsfw: 4 }),
  gato('momma-cat', 'Momma Cat', { nsfw: 4 }),
  gato('shy-bladder-cat', 'Shy Bladder Cat', { nsfw: 4 }),
  gato('zombie-cat', 'Zombie Cat', { nsfw: 4, recipes: 4 }),
  gato('horse-cat', 'Horse Cat', { 'good-vs-evil': 4 }),
  gato('knight-cat', 'Knight Cat', { 'good-vs-evil': 4 }),
  gato('mercat', 'Mercat', { 'good-vs-evil': 4 }),
  gato('troll-cat', 'Troll Cat', { 'good-vs-evil': 4 }),
  gato('cat-o-lantern', 'Cat-O-Lantern', { zombie: 4 }),
  gato('de-cat-ipated', 'De-Cat-Ipated', { zombie: 4 }),
  gato('electrocat', 'Electrocat', { zombie: 4 }),
  gato('vampire-cat', 'Vampire Cat', { zombie: 4 }),
  C('feral-cat', 'Feral Cat', 'gato', 'feral', 'Vale como qualquer gato em pares e trincas (não substitui carta que não seja gato).', { party: 6, recipes: 6, 'good-vs-evil': 4, imploding: 4 }, { gato: '*' }),
  // Essenciais
  C('exploding-kitten', 'Exploding Kitten', 'kitten', 'exploding', 'Mostre ao comprar. Sem Defuse você explode e está fora.', { original: 4, nsfw: 4, 'cat-burglar': 4, party: 9, recipes: 6, 'good-vs-evil': 4, zombie: 4, '2-player': 1, streaking: 1 }),
  C('defuse', 'Defuse', 'defuse', 'defuse', 'Em vez de explodir, descarte e recoloque o Exploding Kitten, em segredo, em qualquer posição do baralho.', { original: 6, nsfw: 6, 'cat-burglar': 6, party: 10, recipes: 8, 'good-vs-evil': 6, '2-player': 3 }),
  C('nope', 'Nope', 'reativa', 'nope', 'Cancele a ação de outro jogador, a qualquer momento (outro Nope anula este). Não vale contra Exploding Kitten/Defuse.', { original: 5, nsfw: 5, 'cat-burglar': 5, party: 9, recipes: 8, 'good-vs-evil': 5, zombie: 5, '2-player': 3 }, { qualquer: true, morto: true }),
  // Ataque e turno
  C('attack-2x', 'Attack', 'acao', 'attack', 'Termine o turno sem comprar; o próximo jogador faz 2 turnos seguidos (acumula).', { original: 4, nsfw: 4, 'cat-burglar': 4, party: 5, recipes: 6, 'good-vs-evil': 2, zombie: 2, '2-player': 2 }),
  C('targeted-attack-2x', 'Targeted Attack', 'acao', 'targeted', 'Não compre; escolha qualquer outro jogador para fazer 2 turnos seguidos.', { party: 5, recipes: 4, 'good-vs-evil': 2, imploding: 3 }, { alvo: 'vivo' }),
  C('personal-attack-3x', 'Personal Attack', 'acao', 'personal', 'Termine o turno sem comprar e faça 3 turnos seguidos.', { recipes: 4, barking: 4 }),
  C('attack-of-the-dead', 'Attack of the Dead', 'acao', 'attackdead', 'Não compre; o próximo jogador faz 3 turnos por jogador morto (precisa de ao menos um morto).', { zombie: 3 }),
  C('skip', 'Skip', 'acao', 'skip', 'Termine 1 turno sem comprar.', { original: 4, nsfw: 4, 'cat-burglar': 4, party: 10, recipes: 5, zombie: 3, '2-player': 3 }),
  C('super-skip', 'Super Skip', 'acao', 'superskip', 'Termine todos os seus turnos pendentes sem comprar.', { recipes: 2, zombie: 2, streaking: 1, barking: 1 }),
  C('reverse', 'Reverse', 'acao', 'reverse', 'Inverta a ordem de jogo e termine o turno sem comprar (com 2 jogadores vale como Skip).', { recipes: 5, imploding: 4 }),
  C('draw-from-the-bottom', 'Draw From the Bottom', 'acao', 'drawbottom', 'Termine o turno comprando a carta de baixo do baralho.', { party: 7, recipes: 3, imploding: 4 }),
  C('raising-heck', 'Raising Heck', 'acao', 'heck', 'Compre a carta de baixo; fique com ela ou ponha-a no topo. Termina o turno.', { 'good-vs-evil': 2 }),
  // Interação
  C('favor', 'Favor', 'acao', 'favor', 'Um jogador à sua escolha lhe dá uma carta que ele escolher.', { original: 4, nsfw: 4, 'cat-burglar': 4, party: 6, 'good-vs-evil': 4, zombie: 3, '2-player': 3 }, { alvo: 'vivoComMao' }),
  C('mark', 'Mark', 'acao', 'mark', 'Escolha um jogador: uma carta aleatória da mão dele fica marcada (visível a todos) até ser jogada ou roubada.', { recipes: 4, streaking: 3 }, { alvo: 'vivoComMao' }),
  C('i-ll-take-that', "I'll Take That", 'acao', 'illtake', 'Coloque diante de outro jogador: você rouba a próxima carta que ele comprar.', { recipes: 4, barking: 4 }, { alvo: 'vivo' }),
  C('curse-of-the-cat-butt', 'Curse of the Cat Butt', 'acao', 'curse', 'Um jogador fica Blind: a mão dele é embaralhada e escondida até ele comprar uma carta.', { streaking: 2 }, { alvo: 'vivoComMao' }),
  // Baralho
  C('see-the-future-3x', 'See the Future 3x', 'acao', 'ver', 'Veja em segredo as 3 cartas do topo.', { original: 5, nsfw: 5, 'cat-burglar': 5, party: 6, recipes: 6, zombie: 4, '2-player': 3 }, { n: 3 }),
  C('see-the-future-5x', 'See the Future 5x', 'acao', 'ver', 'Veja em segredo as 5 cartas do topo.', { recipes: 3, streaking: 1 }, { n: 5 }),
  C('alter-the-future-3x', 'Alter the Future 3x', 'acao', 'alterar', 'Veja e reordene as 3 cartas do topo.', { party: 6, recipes: 3, imploding: 4 }, { n: 3 }),
  C('alter-the-future-5x', 'Alter the Future 5x', 'acao', 'alterar', 'Veja e reordene as 5 cartas do topo.', { streaking: 1 }, { n: 5 }),
  C('alter-the-future-3x-now', 'Alter the Future 3x NOW', 'acao', 'alterar', 'Veja e reordene as 3 cartas do topo. Pode ser jogada a qualquer momento.', { recipes: 2, barking: 2 }, { n: 3, qualquer: true }),
  C('share-the-future-3x', 'Share the Future 3x', 'acao', 'share', 'Veja e reordene as 3 do topo e mostre-as ao próximo jogador.', { recipes: 4, barking: 2 }, { n: 3 }),
  C('reveal-the-future-3x', 'Reveal the Future 3x', 'acao', 'reveal', 'Mostre a todos as 3 cartas do topo.', { 'good-vs-evil': 3 }, { n: 3 }),
  C('shuffle', 'Shuffle', 'acao', 'shuffle', 'Embaralhe o baralho de compra.', { original: 4, nsfw: 4, 'cat-burglar': 4, party: 6, recipes: 5, 'good-vs-evil': 2, '2-player': 2 }),
  C('shuffle-now', 'Shuffle NOW', 'acao', 'shuffle', 'Embaralhe o baralho, a qualquer momento.', { zombie: 2 }, { qualquer: true, morto: true }),
  C('swap-top-and-bottom', 'Swap Top and Bottom', 'acao', 'swap', 'Troque a carta do topo com a de baixo do baralho.', { recipes: 3, streaking: 3 }),
  C('catomic-bomb', 'Catomic Bomb', 'acao', 'catomic', 'Tire os Exploding Kittens do baralho, embaralhe o resto e ponha os Kittens no topo. Termina o turno.', { recipes: 1, streaking: 1 }),
  C('bury', 'Bury', 'acao', 'bury', 'Compre a carta do topo e recoloque-a em segredo no baralho, em qualquer posição. Termina o turno.', { recipes: 4, barking: 2 }),
  C('dig-deeper', 'Dig Deeper', 'acao', 'dig', 'Compre 1 carta e olhe: fique com ela ou compre a próxima (que fica) e ponha a primeira no topo, virada para baixo.', { zombie: 4 }),
  C('garbage-collection', 'Garbage Collection', 'acao', 'garbage', 'Cada jogador escolhe 1 carta da mão e a embaralha no baralho.', { recipes: 2, streaking: 1 }),
  C('potluck', 'Potluck', 'acao', 'potluck', 'A partir de você, cada jogador põe 1 carta da mão no topo do baralho.', { barking: 2 }),
  // Kittens especiais
  C('imploding-kitten', 'Imploding Kitten', 'kitten', 'implodingk', 'Comprada virada para baixo: volta virada para cima ao baralho (sem Defuse). Comprada virada para cima: você explode, sem Defuse e sem Nope.', { recipes: 4, imploding: 1 }),
  C('streaking-kitten', 'Streaking Kitten', 'especial', 'streaking', 'Fique com ela na mão: permite segurar 1 Exploding Kitten sem explodir. Se ela sair da sua mão, você explode.', { recipes: 1, streaking: 1 }),
  C('barking-kitten', 'Barking Kitten', 'acao', 'barking', 'Jogue virada para cima: quem tiver a outra Barking Kitten explode (ou usa Defuse). Não pode levar Nope.', { recipes: 2, barking: 2 }, { semNope: true }),
  // Zombie
  C('zombie-kitten', 'Zombie Kitten', 'especial', 'zombie', 'Em vez de explodir, recoloque em segredo o Kitten no baralho e reviva um jogador morto.', { zombie: 5 }),
  C('clairvoyance', 'Clairvoyance', 'acao', 'clairvoyance', 'Logo depois que alguém usar Zombie Kitten, veja onde ele pôs o Kitten.', { zombie: 2 }, { qualquer: true, morto: true, semNope: true }),
  C('clone', 'Clone', 'acao', 'clone', 'Copia o efeito da última carta de ação jogada (que não seja outro Clone).', { zombie: 3 }),
  C('feed-the-dead', 'Feed The Dead', 'acao', 'feed', 'Escolha um jogador morto: todos os vivos (exceto você) dão a ele 1 carta. A qualquer momento.', { zombie: 2 }, { qualquer: true, morto: true, alvo: 'morto' }),
  C('grave-robber', 'Grave Robber', 'acao', 'graverobber', 'Cada morto que tiver cartas embaralha 1 delas no baralho.', { zombie: 1 }),
  // Good vs Evil e Barking: Godcat/Devilcat ficam no playmat; a Tower of Power e a pilha de 6 cartas sob a coroa
  C('tower-of-power', 'Tower of Power', 'especial', 'torre', 'Começa a partida: 6 cartas ficam na mesa sob a coroa; quem roubar do dono da coroa tira às cegas dessa pilha.', { barking: 1 }, { fora: true }),
  C('armageddon', 'Armageddon', 'acao', 'armageddon', 'Escolha um jogador: Godcat e Devilcat saem do playmat e vão, em segredo, um para cada; ele pode manter ou trocar. Termina o turno. Só com ambos no playmat.', { 'good-vs-evil': 3 }, { alvo: 'vivo' }),
  C('godcat', 'Godcat', 'especial', 'godcat', 'Joga-se como qualquer carta exceto Nope (também vale como Defuse); depois volta ao playmat.', { 'good-vs-evil': 1 }, { fora: true }),
  C('devilcat', 'Devilcat', 'especial', 'devilcat', 'Explode quem o receber no Armageddon, salvo Defuse ou Zombie Kitten (sem recolocar Kitten); sempre volta ao playmat.', { 'good-vs-evil': 1 }, { fora: true }),
];

export const FORA = CARTAS.filter((c) => c.fora).map((c) => c.id);
const MAPA = new Map(CARTAS.map((c) => [c.id, c]));
/** Definicao de uma carta pelo id da definicao ou da instancia (`id#n`). */
export const def = (id: string): CartaDef => MAPA.get(id.split('#')[0])!;

/** Party Pack: [COM pata, SEM pata] por carta (explodi.ng/decks/exploding-kittens-party-pack-edition). Exploding Kitten fica fora (9 no total). */
export const PATA: Record<string, [number, number]> = {
  'beard-cat': [3, 4], cattermelon: [3, 4], 'hairy-potato-cat': [3, 4], 'rainbow-ralphing-cat': [3, 4], tacocat: [3, 4], 'feral-cat': [2, 4],
  defuse: [3, 7], nope: [4, 5], 'attack-2x': [2, 3], 'targeted-attack-2x': [2, 3], skip: [4, 6], favor: [2, 4],
  'see-the-future-3x': [3, 3], 'alter-the-future-3x': [2, 4], shuffle: [2, 4], 'draw-from-the-bottom': [3, 4],
};

/** Zombie Kittens: [COM pata, SEM pata] por carta (soma 24/33 incl. Zombie Kitten; Exploding fora). SUPOSICAO: so os totais 24/33 sao oficiais, a divisao por carta e nossa. */
export const PATA_ZOMBIE: Record<string, [number, number]> = {
  'attack-2x': [1, 1], 'attack-of-the-dead': [1, 2], 'cat-o-lantern': [2, 2], 'de-cat-ipated': [2, 2], electrocat: [2, 2], 'vampire-cat': [2, 2],
  clairvoyance: [1, 1], clone: [1, 2], 'dig-deeper': [1, 3], favor: [1, 2], 'feed-the-dead': [1, 1], 'grave-robber': [0, 1], nope: [2, 3],
  'see-the-future-3x': [2, 2], 'shuffle-now': [1, 1], skip: [1, 2], 'super-skip': [1, 1], 'zombie-kitten': [2, 3],
};

/** Quantas copias de `c` entram com baralho + expansoes (cartas fora do baralho = 0). Party Pack com `jogadores`: 2-3 so COM pata, 4-7 so SEM, 8-10 todas. */
export function qtdTotal(c: CartaDef, baralho: BaralhoId, exps: ExpId[], jogadores?: number): number {
  if (c.fora) return 0;
  let base = c.qtd[baralho] ?? 0;
  const p = PATA[c.id];
  if (baralho === 'party' && p && jogadores !== undefined) base = jogadores <= 3 ? p[0] : jogadores <= 7 ? p[1] : p[0] + p[1];
  const z = PATA_ZOMBIE[c.id];
  if (baralho === 'zombie' && z && jogadores !== undefined && jogadores <= 3) base = jogadores === 2 ? z[0] : z[1];
  return base + exps.reduce((s, e) => s + (c.qtd[e] ?? 0), 0);
}

/** Limite de jogadores: Imploding sobe baralhos de 2-5 para ate 6; Streaking/Barking sozinhos: limite do baralho base. SUPOSICAO: combinacoes sem limite oficial usam 5 (6 com Imploding). */
export function limiteJog(baralho: BaralhoId, exps: string[]): [number, number] {
  const info = BARALHOS.find((b) => b.id === baralho)!;
  return [info.jog[0], info.jog[1] === 5 && exps.includes('imploding') ? 6 : info.jog[1]];
}

/** Par/trinca valido: gatos iguais (Feral/Godcat curingas entre gatos) ou cartas com o MESMO titulo (nao-gato). */
export function comboValido(ids: string[]): boolean {
  const ds = ids.map(def);
  if (ds.some((d) => !d)) return false;
  const gat = (d: CartaDef) => d.tipo === 'gato' || d.efeito === 'godcat';
  if (ds.every(gat)) return new Set(ds.map((d) => (d.efeito === 'godcat' ? '*' : d.gato!)).filter((g) => g !== '*')).size <= 1;
  return ds.every((d) => d.id === ds[0].id && !d.fora && d.tipo !== 'kitten');
}

export interface Config { baralho: BaralhoId; expansoes: ExpId[] }
/** Valida setupData `{baralho, expansoes}`; lanca erro se invalido. */
export function validarSetup(x: unknown, jogadores?: number): Config {
  const d = (x ?? {}) as { baralho?: unknown; expansoes?: unknown };
  const baralho = (d.baralho ?? 'original') as BaralhoId;
  const info = BARALHOS.find((b) => b.id === baralho);
  if (typeof baralho !== 'string' || !info) throw new Error(`Baralho desconhecido: ${String(d.baralho)}`);
  if (d.expansoes !== undefined && !Array.isArray(d.expansoes)) throw new Error('expansoes deve ser uma lista');
  const lista = (d.expansoes ?? []) as unknown[];
  for (const e of lista) if (typeof e !== 'string' || !EXPANSOES.some((p) => p.id === e)) throw new Error(`Expansão desconhecida: ${String(e)}`);
  const expansoes = EXPANSOES.map((p) => p.id).filter((id) => lista.includes(id));
  const [mn, mx] = limiteJog(baralho, expansoes);
  if (jogadores !== undefined && (jogadores < mn || jogadores > mx)) throw new Error(`${info.nome} aceita ${mn} a ${mx} jogadores`);
  return { baralho, expansoes };
}
