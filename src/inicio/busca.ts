import { SOBRE } from './dados';

export const semAcento = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Apelidos e nomes parecidos que as pessoas digitam. */
const TERMOS: Record<string, string> = {
  aceiro: 'pandemic queimada fogo brigada cooperativo equipe mapa brasil',
  abissal: 'lost cities expedicao mergulho fundo do mar dupla 2 jogadores',
  barracao: 'dominion carnaval samba construcao de baralho mercado',
  encantados: 'dados monstros criaturas folclore saci curupira iara king of tokyo',
  quitutes: 'sushi go festa junina comida escolher e passar draft',
  arraial: 'catan hexagonos recursos troca dados construir povoado vila trilha',
  viacao: 'ticket to ride onibus rotas trem mapa brasil',
  igarape: 'cooperativo vazas missoes amazonia the crew',
  coup: 'golpe blefe', skull: 'caveira', loveletter: 'carta de amor', saboteur: 'sabotador anao ouro',
  dixit: 'imagem com acao', impostor: 'spyfall infiltrado quem e o espiao', duvido: 'perudo dudo dados mentiroso',
  fileira: 'sequence sequencia', passo: 'no thanks nao obrigado', meio: 'bohnanza feijao', ultima: 'uno mau mau',
  quintal: 'sea salt paper', quatro: 'lig 4 quatro em linha connect four', balaio: 'dados can\'t stop',
  quemsera: 'cara a cara quem sou eu adivinha quem', grampo: 'codigo secreto decrypto', pavio: 'bomba palavra bomb party',
  cruzamento: 'crosswords codinomes', varal: 'hanabi cooperativo deducao bandeirinhas', xepa: 'splendor feira fichas gemas', beirario: 'carcassonne pecas mapa rio', dizai: 'tapple categorias', stop: 'adedonha adedanha', pistaunica: 'just one pistas cooperativo', elo: 'codinomes codenames',
  rabisco: 'desenhar desenho adivinhar gartic pictionary', 'exploding-kittens': 'gatos explosivos', unstable: 'unicornio', 'unstable-oficial': 'unicornio',
  'unstable-solo': 'unicornio sozinho', vitrine: 'scout', viravira: 'uno flip', buraco: 'canastra', poquer: 'poker holdem',
  blackjack: '21 vinte e um', maumau: 'uno mau mau', escopa: 'escova 15', fodinha: 'oh hell vaza', detetive: 'clue cluedo misterio',
  xadrez: 'chess', dama: 'damas checkers', monumentos: '7 wonders maravilhas', imobiliaria: 'banco imobiliario monopoly',
  mochilao: 'banco imobiliario viagem monopoly',
};

/** O termo (já sem acento) aparece no nome, nos apelidos ou na frase do jogo. */
export const casaBusca = (m: { id: string; nome: string }, termo: string) =>
  semAcento(`${m.nome} ${TERMOS[m.id] ?? ''} ${SOBRE[m.id]?.[1] ?? ''}`).includes(termo);
