import { SOBRE } from './dados';

export const semAcento = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Apelidos e nomes parecidos que as pessoas digitam. */
const TERMOS: Record<string, string> = {
  'bang': "poeira chumbo bang faroeste xerife fora da lei renegado tiro papeis ocultos",
  'catan': "sesmaria catan colonos ilha recursos troca estrada vila cidade dados hexagono",
  'wingspan': "revoada wingspan aves passaros ninho ovos floresta campo alagado solo cartas motor",
  'flamecraft': "brasa e oficio flamecraft dragao dragoes artesaos lojas vila encantamentos solo",
  'bombbusters': "fio a fio bomb busters bomba fios cortar deducao cooperativo parque eletricista",
  'root': "root floresta marquesa aguias alianca malandro corvos guerra animais tabuleiro",
  'flamecraftduals': "vila fornalha flamecraft duals dragao dragoes feira hexagono duelo solo",
  duelo: 'monumentos duelo 7 wonders seven dois maravilhas cidade',
  novecaudas: 'kitsu nove caudas raposa vaza equipes duplas japao',
  ladrilheiro: 'ladrilheiro azul azulejo mosaico ladrilho',
  azulduelo: 'azul duelo duel dois azulejo mosaico domo ladrilho',
  dracula: 'dracula drácula van helsing vampiro duelo cartas vila',
  jaipur: 'jaipur mercador camelo troca vender rupias duelo india',
  bangduel: 'bang the duel duelo faroeste dois 2 xerife fora da lei tiro',
  cripta: 'cripta shock vaza trunfo veneno gemas bau masmorra choque shock cartas',
  skyteam: 'sky team aviao pouso piloto copiloto dados cooperativo montreal dupla',
  harmonies: 'harmonies harmonia paisagem animais hexagono arvore montanha rio natureza solo',
  aceiro: 'aceiro pandemic queimada fogo brigada cooperativo equipe mapa brasil',
  abissal: 'abissal lost cities expedicao mergulho fundo do mar dupla 2 jogadores',
  barracao: 'barracão dominion carnaval samba construcao de baralho mercado',
  encantados: 'encantados dados monstros criaturas folclore saci curupira iara king of tokyo',
  quitutes: 'quitutes sushi go festa junina comida escolher e passar draft',
  arraial: 'arraial catan hexagonos recursos troca dados construir povoado vila trilha',
  viacao: 'viação ticket to ride onibus rotas trem mapa brasil',
  lobisomem: 'lobisomem werewolf lobos vila noite mafia cidade dorme miller',
  igarape: 'igarapé cooperativo vazas missoes amazonia the crew',
  resistance: 'a resistencia resistance espioes espiao missao avalon papel oculto',
  coup: 'golpe blefe', skull: 'caveira', loveletter: 'carta de amor', saboteur: 'sabotador anao ouro',
  dixit: 'imagem com acao', impostor: 'spyfall infiltrado quem e o espiao', duvido: 'duvido perudo dudo dados mentiroso',
  fileira: 'fileira sequence sequencia', passo: 'passo no thanks nao obrigado', meio: 'meio a meio bohnanza feijao', ultima: 'última uno mau mau',
  quintal: 'quintal sea salt paper', quatro: 'quatro em linha lig 4 quatro em linha connect four', nimmt: '6 nimmt take 6 pega em 6 bufalo boi cabeca de boi carroca cheia numeros', flip7: 'flip 7 flip sete cartas sorte the op', balaio: 'balaio dados can\'t stop',
  quemsera: 'quem será cara a cara quem sou eu adivinha quem', grampo: 'grampo codigo secreto decrypto', pavio: 'pavio curto bomba palavra bomb party',
  tierup: 'tier up tier list ranking niveis cooperativo', cruzamento: 'cruzamento entre linhas cross clues crosswords codinomes', varal: 'varal do arraial hanabi cooperativo deducao bandeirinhas', xepa: 'xepa splendor feira fichas gemas', beirario: 'beira-rio carcassonne pecas mapa rio', dizai: 'diz aí cada coisa que existe everything ever tapple categorias', stop: 'adedonha adedanha', masmorra: '5 minute dungeon masmorra cooperativo tempo real', pistaunica: 'pista única just one pistas cooperativo', elo: 'elo codinomes codenames codigo secreto',
  rabisco: 'rabisco desenhar desenho adivinhar gartic pictionary', 'exploding-kittens': 'gatos explosivos', unstable: 'unicornio', 'unstable-oficial': 'unicornio',
  'unstable-solo': 'unicornio sozinho', vitrine: 'vitrine scout', viravira: 'dnup vira-vira', buraco: 'canastra', poquer: 'poker holdem',
  coroasal: 'coroa de sal livro jogo rpg solo fighting fantasy',
  wildventure: 'wild adventures venture aventura corvo sapo coelho cartas',
  blackjack: '21 vinte e um', maumau: 'uno mau mau', escopa: 'escova 15', fodinha: 'oh hell vaza', detetive: 'clue cluedo misterio',
  xadrez: 'chess', dama: 'damas checkers', monumentos: 'monumentos 7 wonders maravilhas', imobiliaria: 'imobiliária brasil banco imobiliario monopoly',
  mochilao: 'mochilão banco imobiliario viagem monopoly',
  ziquizira: 'ziquizira',
  termometro: 'termômetro',
  letreiro: 'letreiro palavras cruzadas pecas letras dicionario scrabble',
  namedida: 'na medida tamanho comparar animais objetos size',
};

/** O termo (já sem acento) aparece no nome, nos apelidos ou na frase do jogo. */
export const casaBusca = (m: { id: string; nome: string }, termo: string) =>
  semAcento(`${m.nome} ${TERMOS[m.id] ?? ''} ${SOBRE[m.id]?.[1] ?? ''}`).includes(termo);
