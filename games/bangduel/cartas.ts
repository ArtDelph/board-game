// Dados lidos das cartas oficiais (docs/bang-duel.md). Símbolo de sorteio: b barril, s cobra, d dinamite, h ferradura.
export type Lado = 'l' | 'o';
export type Simbolo = 'b' | 's' | 'd' | 'h';
export interface Carta { id: string; t: string; s: Simbolo; l: Lado }

export const SIMBOLOS: Record<Simbolo, string> = { b: 'barril', s: 'cobra', d: 'dinamite', h: 'ferradura' };

interface Tipo {
  nome: string;
  cor: 'bang' | 'acao' | 'equip';
  /** Cópias: baralho + símbolo. */
  copias: string;
  /** Tem o símbolo de acerto no centro. */
  acerto?: boolean;
  recarrega?: boolean;
  /** Vale também na retaguarda. */
  sempre?: boolean;
  texto: string;
}

export const TIPOS: Record<string, Tipo> = {
  colt: { nome: 'Colt', cor: 'bang', acerto: true, copias: 'ld od od od od od', texto: 'Um acerto.' },
  carabina: { nome: 'Carabina', cor: 'bang', acerto: true, copias: 'lh lh ob', texto: 'Se for evitado, você pode descartar 1 equipamento de um personagem ativo.' },
  peacemaker: { nome: 'Peacemaker', cor: 'bang', acerto: true, copias: 'lh lh', texto: 'Se for evitado, o adversário descarta 1 carta da mão, à escolha dele.' },
  raffica: { nome: 'Fanning', cor: 'bang', acerto: true, copias: 'lb lh', texto: 'Um acerto para cada equipamento que o alvo tem.' },
  remington: { nome: 'Remington', cor: 'bang', acerto: true, copias: 'os ob', texto: 'Se for evitado, compre 1 carta.' },
  schofield: { nome: 'Schofield', cor: 'bang', acerto: true, copias: 'ob ob', texto: 'Se for evitado, seu ativo recupera 1 de vida.' },
  shotgun: { nome: 'Shotgun', cor: 'bang', acerto: true, copias: 'ld ld oh oh', texto: 'Se for evitado, você pode trocar um ativo (o seu ou o dele) com a retaguarda.' },
  winchester: { nome: 'Winchester', cor: 'bang', acerto: true, copias: 'lh lh', texto: 'Pode acertar a retaguarda do adversário.' },
  derringer: { nome: 'Derringer', cor: 'acao', acerto: true, copias: 'ls lh lh lh', texto: 'Acerto. O adversário pode usar qualquer carta da mão para evitar.' },
  pugnale: { nome: 'Punhal', cor: 'acao', acerto: true, copias: 'os oh oh', texto: 'Um acerto (não conta como BANG!).' },
  gatling: { nome: 'Gatling', cor: 'acao', acerto: true, copias: 'lb', texto: 'Um acerto em todos os personagens, menos no seu ativo.' },
  mancato: { nome: 'Mancato!', cor: 'acao', copias: 'lb ls ls ls ls os os os os os ob oh', texto: 'Evita um acerto.' },
  risposta_al_fuoco: { nome: 'Revide', cor: 'acao', copias: 'lh', texto: 'Evita um acerto e acerta o ativo adversário.' },
  acqua: { nome: 'Água', cor: 'acao', recarrega: true, copias: 'ls ls ls lb ob', texto: 'Troque um ativo (o seu ou o dele) com a retaguarda.' },
  birra: { nome: 'Cerveja', cor: 'acao', copias: 'ob', texto: 'Seus dois personagens recuperam 1 de vida.' },
  birra_forte: { nome: 'Cerveja Forte', cor: 'acao', copias: 'lb', texto: 'Um ativo ou sua retaguarda fica com 3 de vida.' },
  carro: { nome: 'Carroça', cor: 'acao', copias: 'lb lb ob', texto: 'Compre 3 cartas, fique com 2.' },
  duello: { nome: 'Duelo', cor: 'acao', copias: 'ld oh', texto: 'Alternando, descartem cartas de acerto. Quem não descartar perde 1 de vida.' },
  emporio: { nome: 'Empório', cor: 'acao', copias: 'ls oh', texto: 'Revele 4 cartas; vocês escolhem alternando, começando por você.' },
  furto: { nome: 'Roubo', cor: 'acao', copias: 'ob oh oh oh', texto: 'Compre 1 carta ao acaso da mão dele ou descarte 1 carta em jogo.' },
  indiani: { nome: 'Índios!', cor: 'acao', copias: 'lh oh', texto: 'Cada personagem, menos o seu ativo: o dono descarta uma carta de acerto ou perde 1 de vida.' },
  maestrina: { nome: 'Professora', cor: 'acao', copias: 'lb lh', texto: 'Pegue 1 carta em jogo (menos da retaguarda adversária).' },
  banca: { nome: 'Banco', cor: 'equip', copias: 'lb', texto: 'Compre 1 carta a mais na sua compra.' },
  barile: { nome: 'Barril', cor: 'equip', copias: 'ls os', texto: 'Ao ser alvo, sorteie: barril evita o acerto.' },
  cappello: { nome: 'Chapéu', cor: 'equip', copias: 'lh oh', texto: 'Descarte da mesa para evitar um acerto.' },
  cinturone: { nome: 'Cinturão', cor: 'equip', copias: 'ld os', texto: 'Quantos BANG! quiser no seu turno.' },
  dinamite: { nome: 'Dinamite', cor: 'equip', sempre: true, copias: 'ob', texto: 'Na sua retaguarda. No início do turno, sorteie: dinamite tira 3 de vida; senão passa ao adversário.' },
  mandria_di_bisonti: { nome: 'Estouro da boiada', cor: 'equip', sempre: true, recarrega: true, copias: 'lb', texto: 'No início do turno, este personagem troca de posição.' },
  mirino: { nome: 'Mira', cor: 'equip', recarrega: true, copias: 'lh oh', texto: 'Seus acertos alcançam a retaguarda adversária.' },
  orologio: { nome: 'Relógio', cor: 'equip', recarrega: true, copias: 'oh oh', texto: 'Quando o adversário troca de ativo, compre 1 carta.' },
  serpente_a_sonagli: { nome: 'Cascavel', cor: 'equip', sempre: true, copias: 'os', texto: 'No início do turno, sorteie: cobra tira 1 de vida.' },
};

export interface Personagem { nome: string; lado: Lado; vida: number; sempre?: boolean; texto: string }

export const PERSONAGENS: Record<string, Personagem> = {
  alan_pinkertoon: { nome: 'Alan Pinkertoon', lado: 'l', vida: 4, texto: 'Cada vida perdida dispara um acerto no ativo adversário.' },
  annie_oakey: { nome: 'Annie Oakey', lado: 'l', vida: 4, texto: 'Usa cartas de acerto para evitar, e Mancato! como Colt.' },
  bart_masterson: { nome: 'Bart Masterson', lado: 'l', vida: 4, sempre: true, texto: 'Todo sorteio revela 2 cartas e você escolhe.' },
  bill_tightman: { nome: 'Bill Tightman', lado: 'l', vida: 5, texto: 'Quando outro personagem cai, compre 2.' },
  buffalo_bell: { nome: 'Buffalo Bell', lado: 'l', vida: 4, sempre: true, texto: 'Pode perder vida no lugar do seu outro personagem (menos a última).' },
  dalon_ranger: { nome: 'Dalon Ranger', lado: 'l', vida: 5, texto: 'Cada vida que o adversário tira dele: compre 1.' },
  jango: { nome: 'Jango', lado: 'l', vida: 3, texto: 'Quando o adversário troca de ativo, compre 1.' },
  pat_garret: { nome: 'Pat Garret', lado: 'l', vida: 5, texto: 'Se a 2ª carta comprada tem ferradura, compre 1 do baralho adversário.' },
  tex_killer: { nome: 'Tex Killer', lado: 'l', vida: 4, texto: 'Evitar um BANG! dele exige 1 carta a mais.' },
  the_stranger: { nome: 'The Stranger', lado: 'l', vida: 4, sempre: true, texto: '1 BANG! a mais por turno.' },
  wild_bill: { nome: 'Wild Bill', lado: 'l', vida: 5, texto: 'Se o adversário tira uma carta sua, o ativo dele leva um acerto.' },
  wyatt_earp: { nome: 'Wyatt Earp', lado: 'l', vida: 4, texto: 'Cada acerto seu evitado: compre 1.' },
  babe_leroy: { nome: 'Babe Leroy', lado: 'o', vida: 4, texto: '1x por turno, sem cartas na mão: compre 2.' },
  bull_anderson: { nome: 'Bull Anderson', lado: 'o', vida: 5, texto: 'Quando um personagem cai, pegue até 2 cartas dele (equipamento ou mão do dono).' },
  cattle_katie: { nome: 'Cattle Katie', lado: 'o', vida: 4, texto: '1x por turno: descarte um equipamento dela e compre 2.' },
  dalton_bros: { nome: 'Dalton Bros', lado: 'o', vida: 3, texto: 'Compra 3 em vez de 2.' },
  jack_ransome: { nome: 'Jack Ransome', lado: 'o', vida: 4, texto: 'Pode jogar cartas em qualquer personagem.' },
  pearl_hat: { nome: 'Pearl Hat', lado: 'o', vida: 3, texto: '1x por turno: descarte 1 carta para repetir a ação do topo do descarte.' },
  sid_curry: { nome: 'Sid Curry', lado: 'o', vida: 4, texto: 'Alvo de acerto: sorteie do baralho adversário; barril evita e revida.' },
  slim_poet: { nome: 'Slim Poet', lado: 'o', vida: 4, texto: 'Cada vida que o adversário tira dele: ele descarta 1 carta ao acaso.' },
  sundance_kid: { nome: 'Sundance Kid', lado: 'o', vida: 4, sempre: true, texto: '1x por turno: descarte 1, veja 1 de cada baralho e fique com uma.' },
  toco_ramirez: { nome: 'Toco Ramirez', lado: 'o', vida: 4, texto: 'Qualquer carta da mão vale como Colt.' },
  tom_thorn: { nome: 'Tom Thorn', lado: 'o', vida: 4, texto: 'Ao virar ativo, acerta a retaguarda adversária.' },
  west_harding: { nome: 'West Harding', lado: 'o', vida: 4, texto: 'Quantos BANG! quiser.' },
};

export function baralho(lado: Lado): Carta[] {
  let n = 0;
  return Object.entries(TIPOS).flatMap(([t, c]) =>
    c.copias.split(' ').filter((x) => x[0] === lado).map((x) => ({ id: `${lado}${n++}`, t, s: x[1] as Simbolo, l: lado })));
}
