// Catalogo do Unstable Unicorns (jogo original). Regras: docs/manuais/estabulo-selvagem.md (§n).
// Lista de cartas e textos: §8 (base) e §9 (pacotes). Efeitos sao primitivas declarativas executadas por game.ts.

/** Tipos internos (§5): bebe=Filhote, basico=Criatura Comum, magico=Criatura Magica, magia=Magia,
 *  upgrade=Melhoria, downgrade=Maldicao, instant=Instantanea. */
export type Tipo = 'bebe' | 'basico' | 'magico' | 'magia' | 'upgrade' | 'downgrade' | 'instant';
/** Que cartas uma acao aceita. 'upgdown' = Melhoria ou Maldicao; 'dragao' = Criatura com a palavra "Dragão" no nome (§9.2). */
export type Filtro = 'carta' | 'criatura' | 'basico' | 'bebe' | 'magia' | 'instant' | 'upgrade' | 'downgrade' | 'upgdown' | 'dragao';

export type Acao =
  | { f: 'confirmar' } // "pode" (§6.6): pergunta antes do resto do efeito
  | { f: 'comprar'; n: number }
  | { f: 'descartar'; n: number; quem?: 'eu' | 'alvo' | 'cada'; filtro?: Filtro }
  | { f: 'escolherJogador'; outro?: boolean } // §6.9
  | { f: 'destruir'; filtro: Filtro; de?: 'alvo'; cada?: boolean } // §6.3; cada = uma em cada estabulo alheio
  | { f: 'sacrificar'; filtro: Filtro; quem?: 'eu' | 'cada'; todos?: boolean } // §6.3
  | { f: 'sacrificarOuDestruir'; filtro: Filtro }
  | { f: 'sacrificarEsta' }
  | { f: 'roubar'; filtro: Filtro; vinculo?: 'sair' | 'fim' } // §6.4; vinculo = devolve depois
  | { f: 'devolver'; filtro: Filtro; de: 'qualquer' | 'cada' | 'alvo' } // §6.5
  | { f: 'buscar'; de: 'baralho' | 'descarte'; filtro: Filtro; para: 'mao' | 'estabulo'; topo?: number; nome?: string } // §6.11/§6.12
  | { f: 'baixarDaMao'; filtro: Filtro }
  | { f: 'trocarMaos' }
  | { f: 'puxar'; ver?: boolean } // carta da mao do alvo (ver = escolhe olhando)
  | { f: 'bebe' } // Filhote do Bercario para o proprio estabulo
  | { f: 'embaralharDescarte' }
  | { f: 'sacudir' } // mao + descarte no baralho, compra 5
  | { f: 'turnoExtra' }
  | { f: 'acaoExtra' }
  | { f: 'encerrarTurno' }
  | { f: 'mover'; filtro: Filtro }
  | { f: 'trocarCriatura' } // da 1 Criatura sua e rouba 1 do mesmo jogador
  | { f: 'encolher' } // Criaturas do alvo vao ao descarte e viram Filhotes
  | { f: 'cavaleiro'; vitima: string; bk: string }; // interno: guardiao (§6.10)

/** entrar/inicio/fim/sair: cartas no estabulo (§5.3, §4); jogar: Magia (§5.4). sair = sacrificada/destruida. */
export type Gatilho = 'entrar' | 'inicio' | 'fim' | 'sair' | 'jogar';
/** entao: "se fizer"/"depois" (§6.7) -- se um passo falhar, o resto do efeito nao acontece. */
export interface Efeito { quando: Gatilho; opcional?: boolean; entao?: boolean; acoes: Acao[] }

/** Efeitos continuos (lidos por game.ts, §6.10). */
export type Passivo =
  | 'valeDois' // conta como 2 Criaturas (§3)
  | 'semInstant' // dono nao joga Instantaneas
  | 'protegido' // cartas que o dono joga nao recebem resposta (§7.5)
  | 'aura' // Criaturas do dono nao podem ser destruidas
  | 'indestrutivel' | 'antiMagia'
  | 'intocavel' | 'errante'
  | 'maoAberta'
  | 'semUpgrade' // dono nao joga Melhorias
  | 'cego' // efeitos das Criaturas do dono nao disparam (§6.1)
  | 'rainha' // Criaturas Comuns nao entram nos outros estabulos
  | 'arame' // Criatura entra/sai do estabulo: dono descarta 1
  | 'voltaMao' // se sacrificada/destruida, volta a mao
  | 'fenix' // se sacrificada/destruida e o dono tiver carta na mao, fica no estabulo
  | 'cavaleiro' // pode ser sacrificada no lugar de outra Criatura destruida
  | 'precisaBasico' // so entra em estabulo com Criatura Comum
  | 'duasAcoes'
  | 'irrevogavel' // Instantanea que nao pode ser respondida (§7.4)
  | 'limite2' | 'limite3' // limite de mao de todos / do dono (§4.4)
  | 'limiteMais2' | 'limiteMais3' // limite de mao do dono aumenta
  | 'semBasico'; // Criaturas Comuns nao entram no estabulo do dono

export type Pacote = 'eclipse' | 'dragoes' | 'oficios' | 'festa-proibida';
/** §9: pacotes opcionais da sala (setupData.pacotes). Todos desligados por padrão. */
export const PACOTES: { id: Pacote; nome: string; sub: string }[] = [
  { id: 'eclipse', nome: 'Eclipse', sub: 'Catástrofes e os Cavaleiros do Fim' },
  { id: 'dragoes', nome: 'Dragões', sub: 'Criaturas Dragão e filhotes extras no Berçário' },
  { id: 'oficios', nome: 'Ofícios', sub: 'Profissões do bosque medieval' },
  { id: 'festa-proibida', nome: 'Festa Proibida', sub: 'Humor adulto de bar: ressaca, fofoca e más decisões' },
];
/** Valida setupData.pacotes (Lobby e setup, §9). Lança erro se vier algo desconhecido. */
export function validarPacotes(x: unknown): Pacote[] {
  if (x === undefined || x === null) return [];
  if (!Array.isArray(x)) throw new Error('pacotes deve ser uma lista');
  const ok: string[] = PACOTES.map((p) => p.id);
  for (const p of x) if (typeof p !== 'string' || !ok.includes(p)) throw new Error(`Pacote desconhecido: ${String(p)}`);
  return PACOTES.map((p) => p.id).filter((id) => x.includes(id));
}

export interface CartaDef {
  /** slug do nome */
  id: string;
  nome: string;
  tipo: Tipo;
  qtd: number;
  /** texto da carta (PT-BR) */
  texto: string;
  efeitos?: Efeito[];
  passivos?: Passivo[];
  /** ausente = jogo base */
  pacote?: Pacote;
}

export const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

type Extra = Partial<Pick<CartaDef, 'efeitos' | 'passivos'>>;
const fab = (pacote?: Pacote) => (nome: string, tipo: Tipo, qtd: number, texto: string, x: Extra = {}): CartaDef =>
  ({ id: slug(nome), nome, tipo, qtd, texto, ...x, ...(pacote ? { pacote } : {}) });

const FILHOTE = 'Se esta carta fosse sacrificada, destruída ou devolvida à mão, ela volta ao Berçário.';
const VOLTA: Passivo[] = ['voltaMao'];
const VOLTA_TXT = ' Se esta carta for sacrificada ou destruída, volta para a sua mão.';
const CONTRA = 'Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Pode ser respondida por outra Instantânea.';
const ent = (acoes: Acao[], opcional = false, entao = false): Efeito => ({ quando: 'entrar', acoes, opcional, entao });
const ini = (acoes: Acao[], opcional = true, entao = false): Efeito => ({ quando: 'inicio', acoes, opcional, entao });
const jog = (acoes: Acao[], entao = false): Efeito => ({ quando: 'jogar', acoes, entao });

function base(): CartaDef[] {
  const c = fab();
  const filhote = (e: string) => c(`Filhote de ${e}`, 'bebe', 1, FILHOTE);
  return [
    // §8.1 Filhotes (Berçário, 13)
    ...['Raposa-lunar', 'Texugo-musgo', 'Corça-de-orvalho', 'Ouriço-faísca', 'Lontra-de-junco', 'Coruja-cinza', 'Lebre-de-geada',
      'Esquilo-castanho', 'Sapo-sino', 'Mariposa-lume', 'Cervo-de-casca', 'Javali-de-pedra', 'Toupeira-veludo'].map(filhote),

    // §8.2 Criaturas Comuns (22)
    c('Texugo-musgo', 'basico', 3, 'Dorme de dia, cava de noite e nunca devolve a pá emprestada.'),
    c('Corça-de-orvalho', 'basico', 3, 'Pisa tão leve que as gotas nem caem da grama.'),
    c('Lontra-de-junco', 'basico', 3, 'Coleciona pedrinhas lisas. Todas têm nome.'),
    c('Lebre-de-geada', 'basico', 3, 'Chega antes do inverno e vai embora depois do degelo.'),
    c('Coruja-cinza', 'basico', 3, 'Sabe a resposta. Só não quer contar.'),
    c('Sapo-sino', 'basico', 3, 'Canta uma nota só, mas canta muito bem.'),
    c('Esquilo-castanho', 'basico', 3, 'Enterrou mil nozes. Lembra de onze.'),
    c('Toupeira Sonolenta', 'basico', 1, 'Não tem poder nenhum, mas a toca dela é a mais aconchegante do bosque.'),

    // §8.3 Criaturas Mágicas (30)
    c('Raposa Ladina', 'magico', 1, 'Ao entrar no seu estábulo, você pode ROUBAR uma Melhoria.',
      { efeitos: [ent([{ f: 'roubar', filtro: 'upgrade' }], true)] }),
    c('Gralha Batedora', 'magico', 1, 'Ao entrar no seu estábulo, escolha outro jogador e pegue uma carta aleatória da mão dele.',
      { efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'puxar' }])] }),
    c('Cervo Ancião', 'magico', 1, 'No início do seu turno, você pode SACRIFICAR esta carta. Se fizer, traga uma Criatura do descarte direto para o seu estábulo.',
      { efeitos: [ini([{ f: 'sacrificarEsta' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }], true, true)] }),
    c('Morcego Fujão', 'magico', 1, 'Ao entrar no seu estábulo, você pode escolher um jogador: ele DESCARTA uma carta.' + VOLTA_TXT,
      { passivos: VOLTA, efeitos: [ent([{ f: 'escolherJogador' }, { f: 'descartar', n: 1, quem: 'alvo' }], true)] }),
    c('Urso Guardião', 'magico', 1, 'Se outra Criatura sua fosse destruída, você pode SACRIFICAR esta carta no lugar dela.', { passivos: ['cavaleiro'] }),
    c('Castor Serrador', 'magico', 1, 'Ao entrar no seu estábulo, você pode SACRIFICAR ou DESTRUIR uma Melhoria ou Maldição.',
      { efeitos: [ent([{ f: 'sacrificarOuDestruir', filtro: 'upgdown' }], true)] }),
    c('Pavão Vaidoso', 'magico', 1, 'Ao entrar no seu estábulo, você pode procurar uma Melhoria no baralho e pô-la na mão. Embaralhe o baralho.',
      { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'upgrade', para: 'mao' }], true)] }),
    c('Javali Furioso', 'magico', 1, 'Ao entrar no seu estábulo, cada jogador (você também) SACRIFICA uma Criatura.',
      { efeitos: [ent([{ f: 'sacrificar', filtro: 'criatura', quem: 'cada' }])] }),
    c('Coelha Prolífica', 'magico', 1, 'No início do seu turno, você pode DESCARTAR uma carta. Se fizer, traga um Filhote do Berçário para o seu estábulo.',
      { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'bebe' }], true, true)] }),
    c('Alce Colossal', 'magico', 1, 'Esta carta conta como 2 Criaturas. Você não pode jogar Instantâneas.', { passivos: ['valeDois', 'semInstant'] }),
    c('Pardal Curioso', 'magico', 1, 'Ao entrar no seu estábulo, COMPRE uma carta.' + VOLTA_TXT,
      { passivos: VOLTA, efeitos: [ent([{ f: 'comprar', n: 1 }])] }),
    c('Lesma Remexedora', 'magico', 1, 'Ao entrar no seu estábulo, cada jogador DESCARTA uma carta. Depois embaralhe o descarte no baralho.',
      { efeitos: [ent([{ f: 'descartar', n: 1, quem: 'cada' }, { f: 'embaralharDescarte' }])] }),
    c('Coruja Arquivista', 'magico', 1, 'Ao entrar no seu estábulo, você pode pegar uma Magia do descarte para a mão.' + VOLTA_TXT,
      { passivos: VOLTA, efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'magia', para: 'mao' }], true)] }),
    c('Tartaruga Casco-de-Pedra', 'magico', 1, 'Esta carta não pode ser destruída nem afetada por Magias.', { passivos: ['indestrutivel', 'antiMagia'] }),
    c('Garça Saudosa', 'magico', 1, 'Ao entrar no seu estábulo, você pode pegar uma Criatura do descarte para a mão.' + VOLTA_TXT,
      { passivos: VOLTA, efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'mao' }], true)] }),
    c('Lontra Brincalhona', 'magico', 1, 'Ao entrar no seu estábulo, você pode devolver uma carta de qualquer estábulo à mão do dono.',
      { efeitos: [ent([{ f: 'devolver', filtro: 'carta', de: 'qualquer' }], true)] }),
    c('Formiga Faxineira', 'magico', 1, 'Ao entrar no seu estábulo, SACRIFIQUE todas as Maldições do seu estábulo.',
      { efeitos: [ent([{ f: 'sacrificar', filtro: 'downgrade', todos: true }])] }),
    c('Gato-do-mato Errante', 'magico', 1, 'No início do turno de cada jogador, esta carta vai para o estábulo dele. Não pode ser sacrificada nem destruída.',
      { passivos: ['errante', 'intocavel'] }),
    c('Abelha Soberana', 'magico', 1, 'Criaturas Comuns não podem entrar no estábulo dos outros jogadores.', { passivos: ['rainha'] }),
    c('Ouriço Chamador', 'magico', 1, 'Ao entrar no seu estábulo, você pode baixar uma Criatura Comum da sua mão direto no estábulo.',
      { efeitos: [ent([{ f: 'baixarDaMao', filtro: 'basico' }], true)] }),
    c('Cabra Teimosa', 'magico', 1, 'No início do seu turno, você pode DESTRUIR uma Criatura. Se fizer, seu turno termina na hora.',
      { efeitos: [ini([{ f: 'destruir', filtro: 'criatura' }, { f: 'encerrarTurno' }], true, true)] }),
    c('Serpente Hipnótica', 'magico', 1, 'Ao entrar no seu estábulo, ROUBE uma Criatura. Se esta carta sair do seu estábulo, a Criatura volta para onde estava.',
      { efeitos: [ent([{ f: 'roubar', filtro: 'criatura', vinculo: 'sair' }])] }),
    c('Lobo Faminto', 'magico', 1, 'Ao entrar no seu estábulo, você pode SACRIFICAR esta carta. Se fizer, DESTRUA uma Criatura.',
      { efeitos: [ent([{ f: 'sacrificarEsta' }, { f: 'destruir', filtro: 'criatura' }], true, true)] }),
    c('Vespa Vingativa', 'magico', 1, 'Se esta carta for sacrificada ou destruída, você pode DESTRUIR uma Criatura.',
      { efeitos: [{ quando: 'sair', opcional: true, acoes: [{ f: 'destruir', filtro: 'criatura' }] }] }),
    c('Andorinha Veloz', 'magico', 1, 'Ao entrar no seu estábulo, você pode pegar uma Instantânea do descarte para a mão.' + VOLTA_TXT,
      { passivos: VOLTA, efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'instant', para: 'mao' }], true)] }),
    c('Esquilo Acumulador', 'magico', 1, 'Ao entrar no seu estábulo, COMPRE 2 cartas e DESCARTE 1.',
      { efeitos: [ent([{ f: 'comprar', n: 2 }, { f: 'descartar', n: 1 }])] }),
    c('Salamandra Renascida', 'magico', 1, 'Ao entrar no seu estábulo, DESCARTE uma carta. Se esta carta for sacrificada ou destruída e você tiver ao menos 1 carta na mão, ela fica no seu estábulo.',
      { passivos: ['fenix'], efeitos: [ent([{ f: 'descartar', n: 1 }])] }),
    c('Pata Cuidadora', 'magico', 1, 'Ao entrar no seu estábulo, traga um Filhote do Berçário para o seu estábulo.', { efeitos: [ent([{ f: 'bebe' }])] }),
    c('Mocho Vidente', 'magico', 1, 'Ao entrar no seu estábulo, olhe as 3 cartas do topo do baralho e ponha 1 delas na mão.',
      { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'carta', para: 'mao', topo: 3 }])] }),
    c('Corvo Sombrio', 'magico', 1, 'Ao entrar no seu estábulo, você pode SACRIFICAR uma Criatura. Se fizer, traga uma Criatura do descarte para o seu estábulo.',
      { efeitos: [ent([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }], true, true)] }),

    // §8.4 Magias (18)
    c('Rajada de Vento', 'magia', 2, 'Devolva uma carta de qualquer estábulo à mão do dono. Depois, esse jogador DESCARTA uma carta.',
      { efeitos: [jog([{ f: 'devolver', filtro: 'carta', de: 'qualquer' }, { f: 'descartar', n: 1, quem: 'alvo' }], true)] }),
    c('Espiar a Toca', 'magia', 1, 'Escolha outro jogador, olhe a mão dele e pegue uma carta para você.',
      { efeitos: [jog([{ f: 'escolherJogador', outro: true }, { f: 'puxar', ver: true }])] }),
    c('Lua Cheia', 'magia', 1, 'COMPRE 2 cartas e DESCARTE 3. Depois jogue mais um turno.',
      { efeitos: [jog([{ f: 'comprar', n: 2 }, { f: 'descartar', n: 3 }, { f: 'turnoExtra' }])] }),
    c('Redemoinho de Folhas', 'magia', 1, 'Devolva uma carta do estábulo de cada jogador à mão do dono.',
      { efeitos: [jog([{ f: 'devolver', filtro: 'carta', de: 'cada' }])] }),
    c('Colheita', 'magia', 1, 'COMPRE 3 cartas e DESCARTE 1.', { efeitos: [jog([{ f: 'comprar', n: 3 }, { f: 'descartar', n: 1 }])] }),
    c('Neblina', 'magia', 1, 'Cada jogador DESCARTA uma carta. Depois embaralhe o descarte no baralho.',
      { efeitos: [jog([{ f: 'descartar', n: 1, quem: 'cada' }, { f: 'embaralharDescarte' }])] }),
    c('Mudança de Ventos', 'magia', 1, 'Mova uma Melhoria ou Maldição de um estábulo para o de outro jogador.',
      { efeitos: [jog([{ f: 'mover', filtro: 'upgdown' }])] }),
    c('Queimada Controlada', 'magia', 1, 'Cada jogador SACRIFICA todas as Melhorias e Maldições do seu estábulo. Depois embaralhe o descarte no baralho.',
      { efeitos: [jog([{ f: 'sacrificar', filtro: 'upgdown', quem: 'cada', todos: true }, { f: 'embaralharDescarte' }])] }),
    c('Recomeço', 'magia', 1, 'Embaralhe esta carta, sua mão e o descarte no baralho. COMPRE 5 cartas.', { efeitos: [jog([{ f: 'sacudir' }])] }),
    c('Poda', 'magia', 1, 'SACRIFIQUE ou DESTRUA uma Melhoria ou Maldição.', { efeitos: [jog([{ f: 'sacrificarOuDestruir', filtro: 'upgdown' }])] }),
    c('Escambo', 'magia', 1, 'Troque de mão com outro jogador.', { efeitos: [jog([{ f: 'escolherJogador', outro: true }, { f: 'trocarMaos' }])] }),
    c('Armadilha de Caçador', 'magia', 3, 'DESTRUA uma Criatura.', { efeitos: [jog([{ f: 'destruir', filtro: 'criatura' }])] }),
    c('Permuta', 'magia', 1, 'Dê uma Criatura sua a outro jogador. Depois ROUBE uma Criatura do estábulo dele.',
      { efeitos: [jog([{ f: 'trocarCriatura' }])] }),
    c('Chamado da Mata', 'magia', 1, 'Traga uma Criatura do descarte direto para o seu estábulo.',
      { efeitos: [jog([{ f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }])] }),
    c('Garimpo', 'magia', 1, 'Pegue qualquer carta do descarte para a mão.', { efeitos: [jog([{ f: 'buscar', de: 'descarte', filtro: 'carta', para: 'mao' }])] }),

    // §8.5 Melhorias (9)
    c('Ninho Duplo', 'upgrade', 1, 'Na sua fase de ação, você pode jogar 2 cartas.', { passivos: ['duasAcoes'] }),
    c('Espinheiro', 'upgrade', 1, 'No início do seu turno, você pode SACRIFICAR uma carta. Se fizer, DESTRUA uma carta.',
      { efeitos: [ini([{ f: 'sacrificar', filtro: 'carta' }, { f: 'destruir', filtro: 'carta' }], true, true)] }),
    c('Círculo de Cogumelos', 'upgrade', 1, 'Suas Criaturas não podem ser destruídas.', { passivos: ['aura'] }),
    c('Seiva Energética', 'upgrade', 1, 'No início do seu turno, você pode SACRIFICAR esta carta. Se fizer, ganhe 1 ação extra neste turno.',
      { efeitos: [ini([{ f: 'sacrificarEsta' }, { f: 'acaoExtra' }], true, true)] }),
    c('Torre de Vigia', 'upgrade', 1, 'No início do seu turno, você pode DESCARTAR 2 cartas. Se fizer, DESTRUA uma Criatura.',
      { efeitos: [ini([{ f: 'descartar', n: 2 }, { f: 'destruir', filtro: 'criatura' }], true, true)] }),
    c('Laço de Cipó', 'upgrade', 1, 'No início do seu turno, você pode ROUBAR uma Criatura. No fim do turno, ela volta para onde estava.',
      { efeitos: [ini([{ f: 'roubar', filtro: 'criatura', vinculo: 'fim' }])] }),
    c('Escudo de Folhas', 'upgrade', 2, 'Ninguém pode responder com Instantâneas às cartas que você joga.', { passivos: ['protegido'] }),
    c('Bolsa de Avelãs', 'upgrade', 1, 'No início do seu turno, você pode COMPRAR uma carta.', { efeitos: [ini([{ f: 'comprar', n: 1 }])] }),

    // §8.6 Maldições (6)
    c('Cerca de Espinhos', 'downgrade', 1, 'Toda vez que uma Criatura entrar ou sair do seu estábulo, DESCARTE uma carta.', { passivos: ['arame'] }),
    c('Névoa Cegante', 'downgrade', 1, 'Os efeitos das suas Criaturas não disparam.', { passivos: ['cego'] }),
    c('Porteira Quebrada', 'downgrade', 1, 'Você não pode jogar Melhorias.', { passivos: ['semUpgrade'] }),
    c('Toca Exposta', 'downgrade', 1, 'Sua mão fica visível para todos.', { passivos: ['maoAberta'] }),
    c('Fome do Inverno', 'downgrade', 1, 'No início do seu turno, SACRIFIQUE uma Criatura e depois COMPRE uma carta.',
      { efeitos: [ini([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'comprar', n: 1 }], false, true)] }),
    c('Lama Pegajosa', 'downgrade', 1, 'Você não pode jogar Instantâneas.', { passivos: ['semInstant'] }),

    // §8.7 Instantâneas (15)
    c('Contravento', 'instant', 14, CONTRA),
    c('Tempestade', 'instant', 1, 'Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Esta carta não pode ser respondida.',
      { passivos: ['irrevogavel'] }),
  ];
}

/** §9.1 Eclipse (22 cartas): catástrofes e os Cavaleiros do Fim. */
function eclipse(): CartaDef[] {
  const c = fab('eclipse');
  return [
    c('Cavaleiro da Guerra', 'magico', 1, 'Ao entrar no seu estábulo, DESTRUA uma Criatura.', { efeitos: [ent([{ f: 'destruir', filtro: 'criatura' }])] }),
    c('Cavaleiro da Fome', 'magico', 1, 'Ao entrar no seu estábulo, escolha outro jogador: ele DESCARTA 2 cartas.',
      { efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'descartar', n: 2, quem: 'alvo' }])] }),
    c('Cavaleiro da Peste', 'magico', 1, 'Ao entrar no seu estábulo, cada jogador (você também) SACRIFICA uma Melhoria, se tiver.',
      { efeitos: [ent([{ f: 'sacrificar', filtro: 'upgrade', quem: 'cada' }])] }),
    c('Cavaleiro do Fim', 'magico', 1, 'Ao entrar no seu estábulo, você pode DESTRUIR uma Melhoria ou Maldição no estábulo de cada outro jogador.',
      { efeitos: [ent([{ f: 'destruir', filtro: 'upgdown', cada: true }], true)] }),
    c('Arauto do Eclipse', 'magico', 1, 'No início do seu turno, você pode DESCARTAR uma carta. Se fizer, DESTRUA uma carta.',
      { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'destruir', filtro: 'carta' }], true, true)] }),
    c('Corvo do Crepúsculo', 'magico', 1, 'Ao entrar no seu estábulo, você pode DESTRUIR uma Melhoria.' + VOLTA_TXT,
      { passivos: VOLTA, efeitos: [ent([{ f: 'destruir', filtro: 'upgrade' }], true)] }),
    c('Mariposa Negra', 'magico', 1, 'Ao entrar no seu estábulo, você pode procurar uma Maldição no baralho e pô-la na mão. Embaralhe o baralho.',
      { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'downgrade', para: 'mao' }], true)] }),
    c('Terremoto', 'magia', 1, 'Cada jogador (você também) SACRIFICA uma Criatura.', { efeitos: [jog([{ f: 'sacrificar', filtro: 'criatura', quem: 'cada' }])] }),
    c('Chuva de Cinzas', 'magia', 2, 'Cada jogador DESCARTA uma carta. Depois embaralhe o descarte no baralho.',
      { efeitos: [jog([{ f: 'descartar', n: 1, quem: 'cada' }, { f: 'embaralharDescarte' }])] }),
    c('Eclipse Total', 'magia', 1, 'Escolha um jogador. Todas as Criaturas dele vão ao descarte sem disparar efeitos; depois ele recebe o mesmo número de Filhotes do Berçário.',
      { efeitos: [jog([{ f: 'escolherJogador' }, { f: 'encolher' }])] }),
    c('Enchente', 'magia', 1, 'Devolva uma carta do estábulo de cada jogador à mão do dono.', { efeitos: [jog([{ f: 'devolver', filtro: 'carta', de: 'cada' }])] }),
    c('Meteoro', 'magia', 2, 'DESTRUA uma carta.', { efeitos: [jog([{ f: 'destruir', filtro: 'carta' }])] }),
    c('Praga de Gafanhotos', 'magia', 1, 'SACRIFIQUE uma carta. Se fizer, DESTRUA 2 cartas.',
      { efeitos: [jog([{ f: 'sacrificar', filtro: 'carta' }, { f: 'destruir', filtro: 'carta' }, { f: 'destruir', filtro: 'carta' }], true)] }),
    c('Abrigo Subterrâneo', 'upgrade', 1, 'Suas Criaturas não podem ser destruídas.', { passivos: ['aura'] }),
    c('Relógio do Fim', 'upgrade', 1, 'No início do seu turno, você pode SACRIFICAR esta carta. Se fizer, jogue mais um turno depois deste.',
      { efeitos: [ini([{ f: 'sacrificarEsta' }, { f: 'turnoExtra' }], true, true)] }),
    c('Céu Escuro', 'downgrade', 1, 'Os efeitos das suas Criaturas não disparam.', { passivos: ['cego'] }),
    c('Solo Rachado', 'downgrade', 1, 'Toda vez que uma Criatura entrar ou sair do seu estábulo, DESCARTE uma carta.', { passivos: ['arame'] }),
    c('Mau Presságio', 'downgrade', 1, 'No início do seu turno, DESCARTE uma carta.', { efeitos: [ini([{ f: 'descartar', n: 1 }], false)] }),
    c('Racionamento', 'downgrade', 1, 'Seu limite de mão passa a ser 3 cartas.', { passivos: ['limite3'] }),
    c('Grito do Eclipse', 'instant', 1, CONTRA),
  ];
}

/** §9.2 Dragões (26 cartas). Palavra-chave: "Dragão" no nome (filtro 'dragao'); Filhotes vão ao Berçário. */
function dragoes(): CartaDef[] {
  const c = fab('dragoes');
  const filhote = (e: string) => c(`Filhote de ${e}`, 'bebe', 1, FILHOTE);
  return [
    filhote('Dragão Verde'), filhote('Dragão Rubro'), filhote('Dragão Dourado'),
    c('Dragão do Pântano', 'basico', 3, 'Cochila na lama morna e ronca bolhas.'),
    c('Dragão das Nuvens', 'basico', 2, 'Ninguém sabe onde ele pousa. Talvez nunca pouse.'),
    c('Dragão Ancestral', 'magico', 1, 'Esta carta conta como 2 Criaturas. Você não pode jogar Melhorias.', { passivos: ['valeDois', 'semUpgrade'] }),
    c('Dragão Ladrão', 'magico', 1, 'Ao entrar no seu estábulo, você pode ROUBAR uma Criatura Dragão.', { efeitos: [ent([{ f: 'roubar', filtro: 'dragao' }], true)] }),
    c('Dragão de Brasa', 'magico', 1, 'Ao entrar no seu estábulo, você pode DESCARTAR uma carta. Se fizer, DESTRUA uma Criatura.',
      { efeitos: [ent([{ f: 'descartar', n: 1 }, { f: 'destruir', filtro: 'criatura' }], true, true)] }),
    c('Dragão Chocador', 'magico', 1, 'Ao entrar no seu estábulo, traga um Filhote do Berçário para o seu estábulo.', { efeitos: [ent([{ f: 'bebe' }])] }),
    c('Dragão Sábio', 'magico', 1, 'Ao entrar no seu estábulo, você pode procurar uma Criatura Dragão no baralho e pô-la na mão. Embaralhe o baralho.',
      { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'dragao', para: 'mao' }], true)] }),
    c('Dragão de Escamas', 'magico', 1, 'Esta carta não pode ser destruída.', { passivos: ['indestrutivel'] }),
    c('Dragão das Cinzas', 'magico', 1, 'Se esta carta for sacrificada ou destruída e você tiver ao menos 1 carta na mão, ela fica no seu estábulo.', { passivos: ['fenix'] }),
    c('Caçador de Dragões', 'magico', 1, 'Ao entrar no seu estábulo, você pode DESTRUIR uma Criatura Dragão.', { efeitos: [ent([{ f: 'destruir', filtro: 'dragao' }], true)] }),
    c('Domadora de Dragões', 'magico', 1, 'Ao entrar no seu estábulo, você pode trazer uma Criatura Dragão do descarte para o seu estábulo.',
      { efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'dragao', para: 'estabulo' }], true)] }),
    c('Chamado do Covil', 'magia', 1, 'Procure uma Criatura Dragão no baralho e traga-a direto para o seu estábulo. Embaralhe o baralho.',
      { efeitos: [jog([{ f: 'buscar', de: 'baralho', filtro: 'dragao', para: 'estabulo' }])] }),
    c('Ovo Rachado', 'magia', 1, 'Traga um Filhote do Berçário para o seu estábulo.', { efeitos: [jog([{ f: 'bebe' }])] }),
    c('Tesouro do Covil', 'magia', 1, 'COMPRE 2 cartas.', { efeitos: [jog([{ f: 'comprar', n: 2 }])] }),
    c('Lança Matadragão', 'magia', 2, 'DESTRUA uma Criatura Dragão.', { efeitos: [jog([{ f: 'destruir', filtro: 'dragao' }])] }),
    c('Ninho de Brasas', 'upgrade', 1, 'No início do seu turno, você pode DESCARTAR uma carta. Se fizer, pegue uma Criatura Dragão do descarte para a mão.',
      { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'buscar', de: 'descarte', filtro: 'dragao', para: 'mao' }], true, true)] }),
    c('Sela de Montaria', 'upgrade', 1, 'Na sua fase de ação, você pode jogar 2 cartas.', { passivos: ['duasAcoes'] }),
    c('Fumaça Sufocante', 'downgrade', 1, 'Você não pode jogar Instantâneas.', { passivos: ['semInstant'] }),
    c('Rugido', 'instant', 1, CONTRA),
  ];
}

/** §9.3 Ofícios (33 cartas): profissões do bosque medieval. */
function oficios(): CartaDef[] {
  const c = fab('oficios');
  return [
    c('Lebre Mensageira', 'basico', 3, 'Entrega cartas no bosque inteiro antes do almoço.'),
    c('Rato Escudeiro', 'basico', 2, 'Carrega o escudo do cavaleiro. O escudo é uma tampa de panela.'),
    c('Ferreira Toupeira', 'magico', 1, 'Ao entrar no seu estábulo, você pode pegar uma Melhoria do descarte para a mão.',
      { efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'upgrade', para: 'mao' }], true)] }),
    c('Alquimista Sapo', 'magico', 1, 'Ao entrar no seu estábulo, COMPRE 2 cartas e DESCARTE 2.',
      { efeitos: [ent([{ f: 'comprar', n: 2 }, { f: 'descartar', n: 2 }])] }),
    c('Bardo Grilo', 'magico', 1, 'Ao entrar no seu estábulo, você pode escolher outro jogador e pegar uma carta aleatória da mão dele.',
      { efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'puxar' }], true)] }),
    c('Curandeira Corça', 'magico', 1, 'Ao entrar no seu estábulo, você pode pegar uma Criatura do descarte para a mão.',
      { efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'mao' }], true)] }),
    c('Mercador Guaxinim', 'magico', 1, 'Ao entrar no seu estábulo, você pode trocar de mão com outro jogador.',
      { efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'trocarMaos' }], true)] }),
    c('Ladino Furão', 'magico', 1, 'Ao entrar no seu estábulo, você pode ROUBAR uma Melhoria ou Maldição.', { efeitos: [ent([{ f: 'roubar', filtro: 'upgdown' }], true)] }),
    c('Cavaleira Texugo', 'magico', 1, 'Se outra Criatura sua fosse destruída, você pode SACRIFICAR esta carta no lugar dela.', { passivos: ['cavaleiro'] }),
    c('Arqueiro Esquilo', 'magico', 1, 'Ao entrar no seu estábulo, você pode DESTRUIR uma Melhoria ou Maldição de outro jogador.',
      { efeitos: [ent([{ f: 'destruir', filtro: 'upgdown' }], true)] }),
    c('Mago Coruja', 'magico', 1, 'Ao entrar no seu estábulo, você pode procurar uma Magia no baralho e pô-la na mão. Embaralhe o baralho.',
      { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'magia', para: 'mao' }], true)] }),
    c('Sentinela Javali', 'magico', 1, 'Esta carta não pode ser afetada por Magias.', { passivos: ['antiMagia'] }),
    c('Ermitão Caracol', 'magico', 1, 'Esta carta não pode ser sacrificada nem destruída.', { passivos: ['intocavel'] }),
    c('Cozinheiro Urso', 'magico', 1, 'No início do seu turno, você pode DESCARTAR uma carta. Se fizer, COMPRE 2 cartas.',
      { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'comprar', n: 2 }], true, true)] }),
    c('Pastora Ovelha', 'magico', 1, 'No início do seu turno, você pode DESCARTAR 2 cartas. Se fizer, traga um Filhote do Berçário para o seu estábulo.',
      { efeitos: [ini([{ f: 'descartar', n: 2 }, { f: 'bebe' }], true, true)] }),
    c('Reunião da Guilda', 'magia', 1, 'Baixe uma Criatura Comum da sua mão direto no seu estábulo. Se fizer, COMPRE uma carta.',
      { efeitos: [jog([{ f: 'baixarDaMao', filtro: 'basico' }, { f: 'comprar', n: 1 }], true)] }),
    c('Imposto do Rei', 'magia', 2, 'Cada jogador (você também) DESCARTA uma carta.', { efeitos: [jog([{ f: 'descartar', n: 1, quem: 'cada' }])] }),
    c('Encomenda', 'magia', 1, 'Olhe as 3 cartas do topo do baralho e ponha 1 delas na mão.',
      { efeitos: [jog([{ f: 'buscar', de: 'baralho', filtro: 'carta', para: 'mao', topo: 3 }])] }),
    c('Feira Livre', 'magia', 1, 'COMPRE uma carta e ganhe 1 ação extra neste turno.', { efeitos: [jog([{ f: 'comprar', n: 1 }, { f: 'acaoExtra' }])] }),
    c('Duelo', 'magia', 1, 'SACRIFIQUE uma Criatura. Se fizer, DESTRUA uma Criatura.',
      { efeitos: [jog([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'destruir', filtro: 'criatura' }], true)] }),
    c('Forja', 'magia', 1, 'Procure uma Melhoria no baralho e traga-a direto para o seu estábulo. Embaralhe o baralho.',
      { efeitos: [jog([{ f: 'buscar', de: 'baralho', filtro: 'upgrade', para: 'estabulo' }])] }),
    c('Oficina', 'upgrade', 1, 'No início do seu turno, você pode COMPRAR uma carta.', { efeitos: [ini([{ f: 'comprar', n: 1 }])] }),
    c('Brasão da Guilda', 'upgrade', 1, 'Ninguém pode responder com Instantâneas às cartas que você joga.', { passivos: ['protegido'] }),
    c('Estandarte', 'upgrade', 1, 'Suas Criaturas não podem ser destruídas.', { passivos: ['aura'] }),
    c('Carroça', 'upgrade', 1, 'Na sua fase de ação, você pode jogar 2 cartas.', { passivos: ['duasAcoes'] }),
    c('Mochila de Viagem', 'upgrade', 1, 'Seu limite de mão aumenta em 2.', { passivos: ['limiteMais2'] }),
    c('Greve', 'downgrade', 1, 'Você não pode jogar Melhorias.', { passivos: ['semUpgrade'] }),
    c('Pedágio', 'downgrade', 1, 'Toda vez que uma Criatura entrar ou sair do seu estábulo, DESCARTE uma carta.', { passivos: ['arame'] }),
    c('Veto da Guilda', 'instant', 1, CONTRA),
  ];
}

/** §9.4 Festa Proibida (38 cartas): humor adulto de bar, sem conteúdo explícito. Só primitivas existentes. */
function festa(): CartaDef[] {
  const c = fab('festa-proibida');
  const filhote = (e: string) => c(`Filhote de ${e}`, 'bebe', 1, FILHOTE);
  return [
    filhote('Gambá-de-balada'), filhote('Coruja-boêmia'),
    c('Gambá Boêmio', 'basico', 3, 'Chega às dez, jura que sai à meia-noite e ajuda a fechar o bar.'),
    c('Coruja da Madrugada', 'basico', 2, 'Só aparece depois das duas. Ninguém pergunta de onde veio.'),
    c('Raposa Fofoqueira', 'magico', 1, 'Ao entrar no seu estábulo, escolha outro jogador, olhe a mão dele e pegue uma carta. Ninguém conta, mas todo mundo fica sabendo.',
      { efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'puxar', ver: true }])] }),
    c('Hiena da Saideira', 'magico', 1, 'Ao entrar no seu estábulo, COMPRE 2 cartas e DESCARTE 1. "Só mais uma", disse ela, três vezes.',
      { efeitos: [ent([{ f: 'comprar', n: 2 }, { f: 'descartar', n: 1 }])] }),
    c('Lontra Ciumenta', 'magico', 1, 'Ao entrar no seu estábulo, você pode DESTRUIR uma Criatura Comum. Viu você conversando com ela.',
      { efeitos: [ent([{ f: 'destruir', filtro: 'basico' }], true)] }),
    c('Gato Ex-Namorado', 'magico', 1, 'No início do turno de cada jogador, esta carta vai para o estábulo dele. Não pode ser sacrificada nem destruída. Sempre volta.',
      { passivos: ['errante', 'intocavel'] }),
    c('Bode Ressaqueado', 'magico', 1, 'Esta carta conta como 2 Criaturas. Você não pode jogar Instantâneas: a cabeça não aguenta barulho.',
      { passivos: ['valeDois', 'semInstant'] }),
    c('Cisne Sedutor', 'magico', 1, 'Ao entrar no seu estábulo, você pode dar uma Criatura sua a outro jogador e ROUBAR uma Criatura dele. Chama a sua pra dançar e volta com a dos outros.',
      { efeitos: [ent([{ f: 'trocarCriatura' }], true)] }),
    c('Morcego Baladeiro', 'magico', 1, 'No início do seu turno, você pode DESCARTAR uma carta. Se fizer, ganhe 1 ação extra neste turno. Dorme de dia por motivos óbvios.',
      { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'acaoExtra' }], true, true)] }),
    c('Sapo do Karaokê', 'magico', 1, 'Ao entrar no seu estábulo, cada jogador DESCARTA uma carta. Ninguém pediu; ele cantou mesmo assim.',
      { efeitos: [ent([{ f: 'descartar', n: 1, quem: 'cada' }])] }),
    c('Galo Que Não Dormiu', 'magico', 1, 'No início do seu turno, você pode SACRIFICAR esta carta. Se fizer, jogue mais um turno depois deste. Cantou às cinco; ainda não tinha ido pra casa.',
      { efeitos: [ini([{ f: 'sacrificarEsta' }, { f: 'turnoExtra' }], true, true)] }),
    c('Flamingo Equilibrista', 'magico', 1, 'Se esta carta for sacrificada ou destruída e você tiver ao menos 1 carta na mão, ela fica no seu estábulo. Uma perna, três drinques, nunca cai.',
      { passivos: ['fenix'] }),
    c('Rodada por Minha Conta', 'magia', 1, 'COMPRE 2 cartas. Amanhã você descobre quanto custou.', { efeitos: [jog([{ f: 'comprar', n: 2 }])] }),
    c('Ressaca Coletiva', 'magia', 2, 'Cada jogador (você também) DESCARTA uma carta.', { efeitos: [jog([{ f: 'descartar', n: 1, quem: 'cada' }])] }),
    c('Fofoca no Banheiro', 'magia', 1, 'Escolha outro jogador e pegue uma carta aleatória da mão dele.',
      { efeitos: [jog([{ f: 'escolherJogador', outro: true }, { f: 'puxar' }])] }),
    c('Troca de Celulares', 'magia', 1, 'Troque de mão com outro jogador. Agora ele lê as suas mensagens e você as dele.',
      { efeitos: [jog([{ f: 'escolherJogador', outro: true }, { f: 'trocarMaos' }])] }),
    c('Mensagem às 3 da Manhã', 'magia', 1, 'Devolva uma carta de qualquer estábulo à mão do dono. Depois, esse jogador DESCARTA uma carta. "Tá acordado?"',
      { efeitos: [jog([{ f: 'devolver', filtro: 'carta', de: 'qualquer' }, { f: 'descartar', n: 1, quem: 'alvo' }], true)] }),
    c('Briga de Bar', 'magia', 2, 'DESTRUA uma Criatura.', { efeitos: [jog([{ f: 'destruir', filtro: 'criatura' }])] }),
    c('Flashback Constrangedor', 'magia', 1, 'Pegue qualquer carta do descarte para a mão. Você lembrou. Infelizmente.',
      { efeitos: [jog([{ f: 'buscar', de: 'descarte', filtro: 'carta', para: 'mao' }])] }),
    c('Fim de Noite', 'magia', 1, 'Cada jogador SACRIFICA todas as Melhorias e Maldições do seu estábulo. Depois embaralhe o descarte no baralho. Acenderam a luz e todo mundo viu tudo.',
      { efeitos: [jog([{ f: 'sacrificar', filtro: 'upgdown', quem: 'cada', todos: true }, { f: 'embaralharDescarte' }])] }),
    c('Pulseira VIP', 'upgrade', 1, 'Ninguém pode responder com Instantâneas às cartas que você joga. Quem está na lista não é barrado.', { passivos: ['protegido'] }),
    c('Open Bar', 'upgrade', 1, 'No início do seu turno, você pode COMPRAR uma carta.', { efeitos: [ini([{ f: 'comprar', n: 1 }])] }),
    c('Copo Sem Fundo', 'upgrade', 1, 'Seu limite de mão aumenta em 2.', { passivos: ['limiteMais2'] }),
    c('Dose Dupla', 'upgrade', 1, 'Na sua fase de ação, você pode jogar 2 cartas. Já estava ruim; ficou pior.', { passivos: ['duasAcoes'] }),
    c('Ressaca Moral', 'downgrade', 1, 'No início do seu turno, DESCARTE uma carta. Você lembra de tudo, e esse é o problema.',
      { efeitos: [ini([{ f: 'descartar', n: 1 }], false)] }),
    c('Ex no Mesmo Bar', 'downgrade', 1, 'Você não pode jogar Melhorias. Impossível se arrumar com ela olhando.', { passivos: ['semUpgrade'] }),
    c('Print Vazado', 'downgrade', 1, 'Sua mão fica visível para todos. Alguém tirou print.', { passivos: ['maoAberta'] }),
    c('Conta Dividida', 'downgrade', 1, 'Toda vez que uma Criatura entrar ou sair do seu estábulo, DESCARTE uma carta. Alguém sempre pede a porção mais cara.',
      { passivos: ['arame'] }),
    c('Hoje Não', 'instant', 2, CONTRA),
    c('Segurança da Balada', 'instant', 1, 'Jogue quando outro jogador tentar jogar uma carta: ela é cancelada e vai ao descarte. Esta carta não pode ser respondida.',
      { passivos: ['irrevogavel'] }),
  ];
}

export const CARTAS: CartaDef[] = [...base(), ...eclipse(), ...dragoes(), ...oficios(), ...festa()];

export const POR_ID: Record<string, CartaDef> = Object.fromEntries(CARTAS.map((d) => [d.id, d]));
/** Instancias no estado sao "slug#n". */
export const slugDe = (inst: string) => inst.split('#')[0];
export const def = (inst: string): CartaDef => POR_ID[slugDe(inst)];
export const ehCriatura = (t: Tipo) => t === 'bebe' || t === 'basico' || t === 'magico';
/** §9.2: palavra-chave Dragão = Criatura com a palavra "Dragão" no nome. */
export const ehDragao = (d: CartaDef) => ehCriatura(d.tipo) && d.nome.split(/[\s-]+/).includes('Dragão');

/** §2.5: removidas com 2 jogadores (alem de todas as Criaturas Comuns). */
export const REMOVIDAS_2J = ['abelha-soberana', 'serpente-hipnotica', 'ouriço-chamador', 'toca-exposta', 'fome-do-inverno', 'lama-pegajosa',
  'escudo-de-folhas', 'pata-cuidadora', 'corvo-sombrio'].map(slug);
/** §2.5: Instantanea dada a cada jogador na partida de 2. */
export const INSTANT_2J = 'contravento';
