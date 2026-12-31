// Personagens (nomes e textos proprios; poderes fieis aos originais indicados no comentario).
export type Conjunto = 'base' | 'dodge' | 'ouro' | 'vale' | 'wws' | 'trem' | 'promo' | 'perigo';
export interface Pessoa { nome: string; vida: number; texto: string; de: Conjunto }

export const PESSOAS: Record<string, Pessoa> = {
  tiao: { de: 'base', vida: 4, nome: 'Tião Casca-Grossa', texto: 'Cada vida perdida: compra 1 carta.' }, // Bart Cassidy
  rubi: { de: 'base', vida: 4, nome: 'Rubi Valete', texto: 'Mostra a 2ª carta comprada: copas ou ouros, compra mais uma.' }, // Black Jack
  joana: { de: 'base', vida: 4, nome: 'Joana Avessa', texto: 'Usa Tiro como Errou! e Errou! como Tiro.' }, // Calamity Janet
  cobrador: { de: 'base', vida: 3, nome: 'O Cobrador', texto: 'Cada vida que alguém lhe tira: pega 1 carta da mão dessa pessoa.' }, // El Gringo
  maoleve: { de: 'base', vida: 4, nome: 'Zé Mão-Leve', texto: 'Na compra, a 1ª carta pode vir da mão de outro.' }, // Jesse Jones
  barnabe: { de: 'base', vida: 4, nome: 'Barnabé Tonel', texto: 'Tem sempre um Barril.' }, // Jourdonnais
  dita: { de: 'base', vida: 4, nome: 'Dita Olho-Vivo', texto: 'Na compra, olha 3 cartas e fica com 2.' }, // Kit Carlson
  trevo: { de: 'base', vida: 4, nome: 'Nico Trevo', texto: 'Na sorte, vira 2 cartas e escolhe qual usar.' }, // Lucky Duke
  paulina: { de: 'base', vida: 3, nome: 'Paulina Distante', texto: 'Tem sempre um Alazão.' }, // Paul Regret
  sucata: { de: 'base', vida: 4, nome: 'Pedro Sucata', texto: 'Na compra, a 1ª carta pode vir do topo do descarte.' }, // Pedro Ramirez
  rosa: { de: 'base', vida: 4, nome: 'Rosa da Mira', texto: 'Tem sempre uma Luneta.' }, // Rose Doolan
  raiz: { de: 'base', vida: 4, nome: 'Doutor Raiz', texto: 'A qualquer momento, descarta 2 cartas e recupera 1 vida.' }, // Sid Ketchum
  caveira: { de: 'base', vida: 4, nome: 'Caveira', texto: 'Para escapar do seu Tiro são precisos 2 Errou!.' }, // Slab the Killer
  suzana: { de: 'base', vida: 4, nome: 'Suzana do Baralho', texto: 'Ficou sem cartas na mão: compra 1.' }, // Suzy Lafayette
  abutre: { de: 'base', vida: 4, nome: 'Abutre Amâncio', texto: 'Fica com as cartas de quem é eliminado.' }, // Vulture Sam
  juca: { de: 'base', vida: 4, nome: 'Juca Pólvora', texto: 'Quantos Tiros quiser por turno.' }, // Willy the Kid
  diamante: { de: 'dodge', vida: 3, nome: 'Nando Diamante', texto: 'Cartas de ouros dos outros não afetam você (menos no Duelo).' }, // Apache Kid
  estela: { de: 'dodge', vida: 4, nome: 'Estela Sombra', texto: 'No seu turno, as cartas na mesa dos outros não valem.' }, // Belle Star
  bento: { de: 'dodge', vida: 4, nome: 'Bento Sem Rosto', texto: 'Compra 1 carta, mais 1 por vida perdida.' }, // Bill Noface
  sangue: { de: 'dodge', vida: 4, nome: 'Chico Sangue-Frio', texto: 'No seu turno, troque 1 vida (nunca a última) por 2 cartas.' }, // Chuck Wengam
  gatilho: { de: 'dodge', vida: 4, nome: 'Dr. Gatilho', texto: 'Uma vez por turno, descarte 2 cartas para dar um tiro extra.' }, // Doc Holyday
  lena: { de: 'dodge', vida: 3, nome: 'Lena Ligeira', texto: 'Qualquer carta da mão vale como Errou!.' }, // Elena Fuente
  coveiro: { de: 'dodge', vida: 4, nome: 'Gregório Coveiro', texto: 'Quando alguém é eliminado, recupera 2 vidas.' }, // Greg Digger
  achador: { de: 'dodge', vida: 4, nome: 'Hermes Achador', texto: 'Quando alguém é eliminado, compra 2 cartas.' }, // Herb Hunter
  ferreiro: { de: 'dodge', vida: 4, nome: 'Zeca Ferreiro', texto: 'Até 2x por turno, descarte uma carta azul da mão e compre 2.' }, // José Delgado
  moira: { de: 'dodge', vida: 4, nome: 'Moira do Troco', texto: 'Fora do seu turno, ao usar Errou!, Cerveja ou Tiro, compra 1.' }, // Molly Stark
  rapa: { de: 'dodge', vida: 4, nome: 'Patrício Rapa', texto: 'Na compra, pode pegar 1 carta de qualquer mesa em vez de comprar.' }, // Pat Brennan
  pingo: { de: 'dodge', vida: 3, nome: 'Pingo Três', texto: 'Compra 3 cartas em vez de 2.' }, // Pixie Pete
  bolsao: { de: 'dodge', vida: 3, nome: 'Sancho Bolsão', texto: 'Pode guardar até 10 cartas na mão.' }, // Sean Mallory
  caneco: { de: 'dodge', vida: 4, nome: 'Joca Caneco', texto: 'Cada Cerveja vale 2 vidas.' }, // Tequila Joe
  vera: { de: 'dodge', vida: 3, nome: 'Vera Máscara', texto: 'No começo do turno, copia o poder de outro até o seu próximo turno.' }, // Vera Custer
  grandao: { de: 'wws', vida: 9, nome: 'Grandão Vicente', texto: 'Começa com 5 cartas. Não pode usar a carta Errou!.' }, // Big Spencer
  flint: { de: 'wws', vida: 4, nome: 'Firmino Pederneira', texto: 'No seu turno, troque 1 carta por 2 ao acaso da mão de outro.' }, // Flint Westwood
  recolhe: { de: 'wws', vida: 5, nome: 'Gil Recolhe', texto: 'Fica com as cartas que os outros descartam por excesso.' }, // Gary Looter
  baralho: { de: 'wws', vida: 4, nome: 'Máximo Baralho', texto: 'No começo do turno, tem os poderes de 2 personagens sorteados.' }, // Greygory Deck
  tenorio: { de: 'wws', vida: 4, nome: 'Tenório Dor', texto: 'Com menos de 6 cartas, guarda as cartas viradas na sorte.' }, // John Pain
  repique: { de: 'wws', vida: 4, nome: 'Lino Repique', texto: 'Descarte um Tiro para repetir a carta marrom que acabou de jogar.' }, // Lee Van Kliff
  terencio: { de: 'wws', vida: 3, nome: 'Terêncio Teimoso', texto: 'Ao ser eliminado, sorte: fora de espadas, fica com 1 vida e compra 1.' }, // Teren Kill
  iolanda: { de: 'wws', vida: 4, nome: 'Iolanda Sorriso', texto: 'Antes da compra, quem tem mais cartas lhe dá uma.' }, // Youl Grinner
  dom: { de: 'ouro', vida: 4, nome: 'Dom Relógio', texto: 'Ao fim do turno, sorte: copas ou ouros dá um turno extra.' }, // Don Bell
  poupanca: { de: 'ouro', vida: 4, nome: 'Guilherme Poupança', texto: 'Compra, descarta 1 das compradas e ganha 1 pepita.' }, // Dutch Will
  pepita: { de: 'ouro', vida: 4, nome: 'Jaqueline Pepita', texto: 'No seu turno, 2 pepitas valem um tiro extra.' }, // Jacky Murieta
  josias: { de: 'ouro', vida: 4, nome: 'Josias Nuvem', texto: 'Pague 2 pepitas para puxar o topo do monte de equipamentos.' }, // Josh McCloud
  yara: { de: 'ouro', vida: 4, nome: 'Madame Yara', texto: 'Cada vez que jogam uma Cerveja, compra 1 carta.' }, // Madam Yto
  luzia: { de: 'ouro', vida: 4, nome: 'Bela Luzia', texto: 'Uma vez por turno, um equipamento sai 1 pepita mais barato.' }, // Pretty Luzena
  cascavel: { de: 'ouro', vida: 4, nome: 'Rato Cascavel', texto: 'No seu turno, 1 pepita por 1 carta (até 2x).' }, // Raddie Snake
  simao: { de: 'ouro', vida: 4, nome: 'Simão Picareta', texto: 'Cada vida perdida: ganha 1 pepita.' }, // Simeon Picos
  flora: { de: 'vale', vida: 4, nome: 'Flora Negra', texto: 'Uma vez por turno, use uma carta de paus como um Tiro extra.' }, // Black Flower
  certeiro: { de: 'vale', vida: 4, nome: 'Cido Certeiro', texto: 'Ao jogar um Tiro, sorte: espadas não dá para desviar.' }, // Colorado Bill
  rajada: { de: 'vale', vida: 4, nome: 'Zé Rajada', texto: 'Uma vez por turno, um Tiro vale como Metralhadora.' }, // Der Spot
  evelina: { de: 'vale', vida: 4, nome: 'Evelina Chumbo', texto: 'Troque cartas da compra por tiros, um alvo diferente por carta.' }, // Evelyn Shebang
  muralha: { de: 'vale', vida: 4, nome: 'Honório Muralha', texto: 'Quem pega ou descarta uma carta sua leva um Tiro.' }, // Henry Block
  limonada: { de: 'vale', vida: 4, nome: 'Quim Limonada', texto: 'Quando outro joga Cerveja, descarte 1 carta e recupere 1 vida.' }, // Lemonade Jim
  defesa: { de: 'vale', vida: 4, nome: 'Miguel Defesa', texto: 'Errou! também livra você de outras cartas marrons.' }, // Mick Defender
  nestor: { de: 'vale', vida: 5, nome: 'Nestor Barbudo', texto: 'Sem carta azul na mesa, compra 2 a mais.' }, // Tuco Franziskaner
  pregador: { de: 'perigo', vida: 4, nome: 'Padre Alvorada', texto: 'Quando outro joga carta azul ou laranja, pague 2 cargas e compre 1.' }, // Al Preacher
  tonho: { de: 'perigo', vida: 4, nome: 'Tonho Paiol', texto: 'Uma vez por turno, descarte 1 carta e ponha 2 cargas numa carta ou em você.' }, // Bass Greeves
  sangria: { de: 'perigo', vida: 4, nome: 'Maria Sangria', texto: 'Quando desviam seu Tiro, compre 1.' }, // Bloody Mary
  chico: { de: 'perigo', vida: 4, nome: 'Chico Cantão', texto: 'Uma vez por turno, puxe 1 carga de qualquer carta ou pessoa para você.' }, // Frankie Canton
  julia: { de: 'perigo', vida: 4, nome: 'Júlia Talho', texto: 'Feriram você? Sorte: vermelho, quem feriu leva um Tiro.' }, // Julie Cutter
  mexica: { de: 'perigo', vida: 4, nome: 'Guri do Norte', texto: 'Uma vez por turno, pague 2 cargas para um Tiro extra sem carta.' }, // Mexicali Kid
  abigail: { de: 'perigo', vida: 4, nome: 'Dona Abigail', texto: 'Sendo o único alvo, pode ignorar cartas marrons J, Q, K e Ás.' }, // Ms. Abigail
  ringo: { de: 'perigo', vida: 5, nome: 'Rubro Ringo', texto: 'Começa com 4 cargas; uma vez por turno passa até 2 para as cartas.' }, // Red Ringo
  brigao: { de: 'trem', vida: 4, nome: 'Bento Brigão', texto: 'Pode pegar quantos vagões puder pagar no seu turno.' }, // Benny Brawler
  desviador: { de: 'trem', vida: 4, nome: 'Ivo Ricochete', texto: 'Alvo de um Tiro: descarte carta do mesmo naipe e passe o tiro a quem está a distância 1.' }, // Evan Babbit
  texano: { de: 'trem', vida: 4, nome: 'Juca Texano', texto: 'No fim do seu turno, compre 1.' }, // Jimmy Texas
  maquinista: { de: 'trem', vida: 4, nome: 'Manuela Trilho', texto: 'Quando o trem chega ao fim da linha, compre 2.' }, // Manuelita
  condutor: { de: 'trem', vida: 3, nome: 'Sancho Condutor', texto: 'Uma vez por turno, pegue de graça um vagão.' }, // Sancho
  sargento: { de: 'trem', vida: 5, nome: 'Sargento Brasa', texto: 'Ao atingir vários com uma carta, pode poupar uma pessoa.' }, // Sgt. Blaze
  sombrio: { de: 'trem', vida: 4, nome: 'Sombra Ramos', texto: 'O trem andou fora do seu turno? Troque 1 carta da mão.' }, // Shade O'Connor
  foguista: { de: 'trem', vida: 5, nome: 'Zeca Foguista', texto: 'Uma vez por turno, faça o trem avançar 1 estação.' }, // Zippy Roy
  aniversaria: { de: 'promo', vida: 4, nome: 'Ana Festeira', texto: 'Qualquer carta sua vale como Tiro.' }, // Annie Versary
  claus: { de: 'promo', vida: 3, nome: 'Klaus do Saco', texto: 'Na compra, vira 1 carta a mais que o número de jogadores, fica com 2 e dá 1 a cada um.' }, // Claus "The Saint"
  bumerangue: { de: 'promo', vida: 4, nome: 'Mílio Volta-Volta', texto: 'Erraram seu Tiro? Pegue o Errou!. Você errou um Tiro? Pegue o Tiro.' }, // Emiliano
  exclusivo: { de: 'promo', vida: 4, nome: 'João Exclusivo', texto: 'Ao pôr uma carta em jogo, as outras com o mesmo nome são descartadas.' }, // Johnny Kisch
  tio: { de: 'promo', vida: 4, nome: 'Tio Valdo', texto: 'Uma vez por turno, jogue qualquer carta da mão como um Armazém.' }, // Uncle Will
};
