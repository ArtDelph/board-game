/** Palavras concretas por categoria: usadas pelo Impostor (com a categoria) e pelo Rabisco. */
const LISTA: Record<string, string> = {
  'Animais': 'cachorro, gato, elefante, girafa, tubarão, pinguim, jacaré, capivara, tartaruga, borboleta, coruja, macaco, cavalo, galinha, polvo, abelha, cobra, leão, sapo, tamanduá, baleia, coelho, morcego, caranguejo, onça',
  'Comidas': 'pizza, brigadeiro, coxinha, feijoada, hambúrguer, sushi, pão de queijo, churrasco, sorvete, macarrão, pastel, açaí, tapioca, ovo frito, bolo, pipoca, queijo, lasanha, batata frita, sopa, salada, cachorro-quente, torta, chocolate',
  'Frutas e plantas': 'banana, abacaxi, melancia, uva, morango, coco, caju, manga, laranja, maracujá, cacto, girassol, rosa, coqueiro, cogumelo, milho, cenoura, abóbora, pimenta, jabuticaba',
  'Lugares': 'praia, cinema, hospital, escola, aeroporto, supermercado, biblioteca, igreja, academia, circo, farmácia, estádio, museu, padaria, zoológico, cemitério, fazenda, castelo, posto de gasolina, parque, prisão, hotel, delegacia, restaurante',
  'Profissões': 'médico, bombeiro, professor, dentista, cozinheiro, palhaço, pedreiro, astronauta, cabeleireiro, policial, pescador, motorista, fotógrafo, juiz, carteiro, mágico, garçom, detetive, jardineiro, pintor, piloto, veterinário',
  'Objetos de casa': 'geladeira, sofá, televisão, vassoura, travesseiro, espelho, ventilador, panela, chuveiro, tesoura, relógio, abajur, escada, tapete, cortina, liquidificador, garfo, martelo, balde, vela, fogão, chave, cadeira, escova de dentes',
  'Transportes': 'bicicleta, avião, navio, helicóptero, moto, ônibus, trem, caminhão, patins, skate, submarino, foguete, balão, ambulância, trator, canoa, metrô, carroça, táxi, teleférico',
  'Esportes e brincadeiras': 'futebol, vôlei, basquete, natação, surfe, boxe, tênis, judô, corrida, ginástica, xadrez, boliche, pipa, bola de gude, amarelinha, esconde-esconde, pula-corda, peteca, capoeira, pingue-pongue',
  'Roupas e acessórios': 'chinelo, boné, vestido, gravata, óculos, meia, luva, biquíni, mochila, cinto, bota, cachecol, anel, brinco, guarda-chuva, pijama, camiseta, calça, capacete, coroa',
  'Natureza': 'vulcão, arco-íris, cachoeira, montanha, ilha, lua, sol, estrela, raio, neve, deserto, floresta, rio, nuvem, furacão, caverna, onda, cometa, iceberg, fogueira',
  'Festas e cultura': 'carnaval, Natal, festa junina, casamento, aniversário, Páscoa, fogos de artifício, fantasia, presente, balão de festa, árvore de Natal, samba, violão, pandeiro, bateria, sanfona, teatro, novela, palco, microfone',
  'Tecnologia': 'celular, computador, robô, fone de ouvido, controle remoto, câmera, drone, videogame, impressora, satélite, carregador, teclado, lanterna, pilha, rádio, antena, calculadora, óculos 3D',
  'Personagens e lendas': 'saci, curupira, sereia, vampiro, bruxa, fantasma, dragão, unicórnio, múmia, zumbi, lobisomem, pirata, fada, princesa, ninja, cavaleiro, gigante, duende, boto, Papai Noel',
  'Corpo e saúde': 'dente, orelha, joelho, coração, cabelo, nariz, mão, olho, barriga, osso, curativo, seringa, termômetro, muleta, bigode, umbigo, língua, cérebro, máscara, sabonete',
};
export const CATEGORIAS: Record<string, string[]> = Object.fromEntries(Object.entries(LISTA).map(([k, v]) => [k, v.split(', ')]));
export const PALAVRAS = Object.values(CATEGORIAS).flat();
