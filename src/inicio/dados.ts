import capaCoup from '../../assets/originais/coup/capa.jpg';
import capaDixit from '../../assets/dixit/01.jpeg';
import capaSkull from '../../assets/skull/capa.svg';
import capaResistance from '../../assets/resistance/codex/capa.webp';
import capaDetetive from '../../assets/detetive/capa.svg';
import capaVitrine from '../../assets/vitrine/capa.webp';
import capaViraVira from '../../assets/viravira/capa.webp';
import capaLoveLetter from '../../assets/loveletter/princesa.jpg';
import capaIto from '../../assets/ito/capa.jpg';
import capaSaboteur from '../../assets/saboteur/capa.jpg';
import capaUnstable from '../../assets/unstable/capa.webp';
import capaEk from '../../assets/exploding-kittens/capa.webp';
import { CAPAS_NOVAS } from '../../assets/capas';
import capa_masmorra from '../../assets/masmorra/capa.webp';
import capa_azulduelo from '../../assets/azulduelo/capa.svg';
import capa_bang from '../../assets/bang/capa.webp';
import capa_olimpiada from '../../assets/olimpiada/capa.webp';
import capa_bangduel from '../../assets/bangduel/capa.webp';
import capa_catan from '../../assets/catan/capa.webp';
import capa_wingspan from '../../assets/wingspan/capa.webp';
import capa_flamecraft from '../../assets/flamecraft/capa.webp';
import capa_bombbusters from '../../assets/bombbusters/capa.webp';
import capa_root from '../../assets/root/capa.webp';
import capa_flamecraftduals from '../../assets/flamecraftduals/capa.webp';

export const CAPAS: Record<string, string> = {
  'azulduelo': capa_azulduelo,
  'olimpiada': capa_olimpiada,
  'masmorra': capa_masmorra,
  'bang': capa_bang,
  'bangduel': capa_bangduel,
  'catan': capa_catan,
  'wingspan': capa_wingspan,
  'flamecraft': capa_flamecraft,
  'bombbusters': capa_bombbusters,
  'root': capa_root,
  'flamecraftduals': capa_flamecraftduals,
  coup: capaCoup, dixit: capaDixit,
  resistance: capaResistance, skull: capaSkull, loveletter: capaLoveLetter, detetive: capaDetetive, vitrine: capaVitrine, viravira: capaViraVira,
  saboteur: capaSaboteur, unstable: capaUnstable, 'unstable-solo': capaUnstable, 'unstable-oficial': capaUnstable,
  'exploding-kittens': capaEk, ito: capaIto, ...CAPAS_NOVAS,
};

export type Tipo = 'festa' | 'blefe' | 'caos' | 'baralho' | 'tabuleiro';
export const TIPOS: { id: Tipo; nome: string }[] = [
  { id: 'festa', nome: 'Festa' }, { id: 'blefe', nome: 'Blefe e dedução' }, { id: 'caos', nome: 'Cartas malucas' }, { id: 'baralho', nome: 'Baralho' }, { id: 'tabuleiro', nome: 'Tabuleiro' },
];

/** Tipo e uma frase que diz como é jogar. */
export const SOBRE: Record<string, [Tipo, string]> = {
  'masmorra': ["caos", "Cooperativo em tempo real: atravessem a masmorra em 5 minutos, sem turnos."],
  'bang': ["blefe", "Faroeste com papéis secretos: descubra quem é quem antes do tiroteio."],
  'catan': ["tabuleiro", "Povoe a sesmaria: colha, troque e construa antes dos vizinhos."],
  'wingspan': ["tabuleiro", "Atraia aves para floresta, campo e alagado e monte combinações."],
  'flamecraft': ["tabuleiro", "Dragõezinhos artesãos: visite lojas, junte bens, lance encantamentos e ganhe fama na vila."],
  'bombbusters': ["tabuleiro", "Cooperativo de 2 a 5: a turma corta os fios do parque deduzindo o que cada um tem."],
  'root': ["tabuleiro", "Guerra na floresta: cada facção com regras próprias disputa 30 pontos."],
  'flamecraftduals': ["tabuleiro", "Duelo de dragõezinhos: empilhe, empurre e troque fichas para abrir suas lojas."],
  coup: ['blefe', 'Minta sobre suas cartas e derrube a corte.'],
  skull: ['blefe', 'Aposte quantas flores vira sem achar a caveira.'],
  resistance: ['blefe', 'Há espiões na equipe. Descubram antes que sabotem três missões.'],
  loveletter: ['blefe', 'Uma carta na mão, uma jogada e muita dedução.'],
  saboteur: ['blefe', 'Cavem até o ouro. Alguém está sabotando.'],
  dixit: ['festa', 'Dê uma pista que só parte da mesa entenda.'],
  ito: ['festa', 'Ponham números secretos em ordem só conversando.'],
  impostor: ['festa', 'Todos sabem a palavra, menos um. Quem está fingindo?'],
  duvido: ['festa', 'Palpites que só sobem, até alguém duvidar.'],
  fileira: ['baralho', 'Jogue a carta, ponha a ficha e faça cinco em linha.'],
  passo: ['baralho', 'Feira de abacaxis: pague uma ficha para passar ou fique com o problema.'],
  ziquizira: ['baralho', 'Livre-se das cartas e fique com poucos pontos; no fim, jogue às cegas.'],
  meio: ['baralho', 'Cada canteiro é dividido com o vizinho: plante e cumpra os pedidos.'],
  ultima: ['baralho', 'Livre-se das cartas e avise quando sobrar uma. Tem o modo Sem dó.'],
  quintal: ['baralho', 'Duplas e coleções de quintal: pare agora ou arrisque uma última chance.'],
  quatro: ['festa', 'Solte as bolinhas e alinhe quatro antes do adversário.'],
  nimmt: ['baralho', 'Escolha uma carta e fuja da sexta posição: quem junta menos bois vence.'],
  flip7: ['festa', 'Peça cartas sem repetir números: pare na hora certa ou estoure.'],
  balaio: ['festa', 'Dados de colheita: guarde as frutas ou arrisque mais uma.'],
  quemsera: ['tabuleiro', 'Descubra o personagem do outro com perguntas de sim ou não.'],
  grampo: ['festa', 'Duas equipes, códigos secretos e interceptação.'],
  termometro: ['festa', 'Uma dica, um ponto secreto entre dois opostos: quão perto vocês chegam?'],
  letreiro: ['tabuleiro', 'Forme palavras cruzadas com suas 7 peças e aproveite as casas de bônus.'],
  namedida: ['festa', 'Estique bichos e objetos até o tamanho certo, em equipe ou em duelo.'],
  duelo: ['tabuleiro', 'Duelo de cidades: pegue cartas da pirâmide, erga maravilhas e vença pela guerra, pela ciência ou nos pontos.'],
  novecaudas: ['baralho', 'Duelo de raposas: cada vaza puxa a trilha do seu clã, e você também joga as cartas do rival.'],
  ladrilheiro: ['tabuleiro', 'Pegue ladrilhos por cor e monte o mosaico mais bonito sem deixar sobra no chão.'],
  azulduelo: ['tabuleiro', 'Para dois: monte o domo com placas e ladrilhos do sol e da lua.'],
  dracula: ['blefe', 'Duelo de dois: o vampiro quer a vila, o caçador quer o coração dele.'],
  jaipur: ['tabuleiro', 'Duelo de mercadores: troque, junte camelos e venda na hora certa.'],
  olimpiada: ['caos', 'Corrida de dado com 72 corredores que quebram as regras.'],
  bangduel: ['caos', 'Faroeste para 2: Lei contra Foras da Lei, dois pistoleiros de cada lado.'],
  cripta: ['blefe', 'Vazas na masmorra: junte gemas e saia antes do veneno.'],
  skyteam: ['tabuleiro', 'Cooperativo para 2: piloto e copiloto pousam o avião só com dados, em silêncio.'],
  harmonies: ['tabuleiro', 'Monte paisagens com peças empilhadas e traga animais do Brasil para morar nelas.'],
  aceiro: ['tabuleiro', 'A brigada joga junta para conter quatro frentes de queimada antes que o fogo tome o mapa do Brasil.'],
  abissal: ['baralho', 'Financie expedições ao fundo do mar: só se avança para números maiores, e toda rota começada tem custo.'],
  barracao: ['baralho', 'Monte sua escola de samba: compre cartas, melhore o baralho e leve o desfile com mais notas.'],
  encantados: ['tabuleiro', 'Criaturas do folclore rolam dados, brigam pela Clareira e compram poderes.'],
  quitutes: ['baralho', 'Pegue um quitute, passe o resto e monte a mesa mais gostosa da festa junina.'],
  arraial: ['tabuleiro', 'Colha recursos nos dados, abra trilhas, erga povoados e vilas e troque com os vizinhos.'],
  viacao: ['tabuleiro', 'Abra linhas de ônibus pelo Brasil e cumpra seus bilhetes secretos.'],
  igarape: ['baralho', 'Expedição na Amazônia: cumpram as missões juntos, vaza a vaza, quase sem conversar.'],
  varal: ['baralho', 'Cooperativo: você vê as cartas dos outros, não as suas. Montem o varal com poucas dicas.'],
  xepa: ['tabuleiro', 'Junte fichas na feira e compre bancas que dão desconto para sempre.'],
  beirario: ['tabuleiro', 'Encaixe rios, estradas e vilas e ponha seu chapéu para pontuar.'],
  pistaunica: ['festa', 'Pistas de uma palavra, escritas em segredo: as repetidas se anulam.'],
  pavio: ['festa', 'Digite uma palavra com o trecho antes de o pavio acabar.'],
  tierup: ['festa', 'Cooperativo: descubram em que nível fica cada resposta.'],
  cruzamento: ['festa', 'Cooperativo: uma palavra que liga a linha e a coluna.'],
  dizai: ['festa', 'Duas categorias na mesa: diga uma coisa para cada uma ou leve a pilha.'],
  stop: ['festa', 'Uma letra, várias categorias e a pressa de gritar Stop.'],
  elo: ['festa', 'Duas equipes: uma dica só para ligar várias palavras.'],
  rabisco: ['festa', 'Desenhe no susto e adivinhe antes dos outros.'],
  'exploding-kittens': ['caos', 'Compre cartas e torça para não explodir.'],
  unstable: ['caos', 'Versão da casa: modos próprios e pacotes em português.'],
  'unstable-oficial': ['caos', 'Cartas oficiais, com escolha de edição e expansões.'],
  'unstable-solo': ['caos', 'O estábulo contra você, sozinho na mesa.'],
  coroasal: ['tabuleiro', 'Livro-jogo solo: dados, escolhas e a maré subindo.'],
  wildventure: ['tabuleiro', 'Duelo de aventureiros: cartas, trilhas e a Taça da Vila.'],
  vitrine: ['caos', 'Sem trocar a ordem da mão: bata a jogada da mesa.'],
  viravira: ['caos', 'Cartas de duas faces: vire a mão na hora certa.'],
  truco: ['baralho', 'Manilha, grito e coragem até 12 pontos.'],
  trucomineiro: ['baralho', 'Truco de manilha fixa, com mão de dez.'],
  buraco: ['baralho', 'Canastras, morto e lixo cheio.'],
  sueca: ['baralho', 'Vazas em dupla, com trunfo.'],
  cacheta: ['baralho', 'Nove cartas para fechar em trincas e sequências.'],
  poquer: ['baralho', 'Texas Hold’em com fichas de mentira.'],
  copas: ['baralho', 'Fuja das copas e da dama de espadas.'],
  maumau: ['baralho', 'Livre-se da mão e não esqueça de avisar.'],
  blackjack: ['baralho', 'Chegue perto de 21 antes da banca.'],
  escopa: ['baralho', 'Some 15 e limpe a mesa.'],
  fodinha: ['baralho', 'Acerte quantas vazas faz ou perca vidas.'],
  pife: ['baralho', 'Três jogos de três e a mão está batida.'],
  lobisomem: ['blefe', 'A vila dorme, os lobos caçam. De dia, descubra quem mente.'],
  detetive: ['blefe', 'Quem foi, com o quê e onde? Investigue a mansão.'],
  xadrez: ['tabuleiro', 'O clássico, um contra um.'],
  dama: ['tabuleiro', 'Capture todas ou tranque o adversário.'],
  monumentos: ['tabuleiro', 'Escolha uma carta, passe a mão e erga a maior cidade em três eras.'],
  imobiliaria: ['tabuleiro', 'Compre lugares do Brasil, cobre aluguel e quebre os amigos.'],
  mochilao: ['tabuleiro', 'Rode o Brasil, compre destinos e cobre a diária.'],
  livre: ['tabuleiro', 'Mesa aberta com cartas, dados e fichas. A regra é de vocês.'],
};
