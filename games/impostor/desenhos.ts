/** Coisas para desenhar no modo 'desenho' com o tema 'todos': variadas, mas com nome curto para o chute. */
export const CATEGORIAS_DESENHO: Record<string, string[]> = Object.fromEntries(Object.entries({
  'Bichos': 'dinossauro, ornitorrinco, flamingo, água-viva, cavalo-marinho, camaleão, porco-espinho, pavão, canguru, bicho-preguiça, escorpião, caracol, avestruz, morsa, lhama, vaga-lume',
  'Situações': 'piquenique, mudança, engarrafamento, apagão, assalto a banco, guerra de travesseiros, pescaria, acampamento, formatura, dor de dente, banho no cachorro, fila do banco, festa do pijama, cabo de guerra, caça ao tesouro, queda de braço',
  'Lugares': 'montanha-russa, roda-gigante, farol, iglu, pirâmide, moinho de vento, casa na árvore, navio pirata, ilha deserta, lava-jato, salão de beleza, feira livre, parque aquático, estação espacial, casa mal-assombrada, poço dos desejos',
  'Personagens': 'alienígena, disco voador, centauro, ciclope, mula sem cabeça, super-herói, gênio da lâmpada, monstro do lago, cientista maluco, espantalho, boneco de neve, samurai, viking, faraó, mergulhador, equilibrista',
  'Objetos': 'ampulheta, bússola, telescópio, microscópio, catapulta, guilhotina, ratoeira, regador, cortador de grama, máquina de lavar, cadeira de praia, cofrinho, bola de cristal, baú, âncora, paraquedas',
  'Comidas e brinquedos': 'algodão-doce, maçã do amor, espetinho, panqueca, melão, caldo de cana, milk-shake, biscoito da sorte, castelo de areia, bolha de sabão, cama elástica, tobogã, boneca russa, marionete, ioiô, catavento',
  'Natureza': 'tornado, eclipse, areia movediça, planta carnívora, teia de aranha, ninho, formigueiro, colmeia, fóssil, avalanche, maremoto, oásis, pegadas, aurora boreal, meteoro, buraco negro',
}).map(([c, l]) => [c, l.split(', ')]));
export const DESENHOS = Object.values(CATEGORIAS_DESENHO).flat();

/** Modo extremo: a cena é um personagem + uma ação (no gerúndio, sem concordância de gênero). */
export const QUEM = 'ninja, pirata, astronauta, dinossauro, vampiro, sereia, robô, bruxa, palhaço, zumbi, dragão, unicórnio, pinguim, elefante, girafa, tubarão, macaco, gato, cachorro, galinha, polvo, jacaré, capivara, sapo, fantasma, múmia, cavaleiro, alienígena, boneco de neve, Papai Noel, faraó, viking, bombeiro, cozinheiro, vaca, coruja'.split(', ');
export const FAZ = 'comendo pizza, andando de skate, tocando violão, pescando, tomando banho, jogando futebol, andando de bicicleta, soltando pipa, tomando sorvete, lendo jornal, surfando, dormindo na rede, levantando peso, pintando um quadro, falando no celular, pulando corda, fazendo churrasco, dirigindo um trator, voando de balão, tocando bateria, lavando louça, jogando videogame, comendo melancia, varrendo o chão, plantando uma árvore, andando de patins, fazendo mágica, tirando uma foto, jogando boliche, escovando os dentes, comendo macarrão, cortando o cabelo, regando flores, montando um cavalo, segurando um guarda-chuva, soprando velas'.split(', ');
