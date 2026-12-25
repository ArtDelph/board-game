/** Modo "Palavra parecida": a mesa recebe uma do par e o impostor recebe a outra. */
const LISTA =
  'praia/piscina, cinema/teatro, pizza/lasanha, cachorro/lobo, gato/onça, café/chá, violão/guitarra, avião/helicóptero, futebol/futsal, hospital/farmácia, escola/faculdade, praça/parque, ' +
  'sorvete/picolé, coxinha/pastel, hambúrguer/cachorro-quente, brigadeiro/beijinho, feijoada/churrasco, açaí/vitamina, bolo/torta, pão de queijo/biscoito de polvilho, macarrão/miojo, sushi/temaki, pipoca/amendoim, suco/refrigerante, cerveja/vinho, chocolate/bala, ' +
  'banana/maçã, laranja/limão, melancia/melão, morango/cereja, uva/jabuticaba, abacaxi/coco, cenoura/beterraba, batata/mandioca, ' +
  'leão/tigre, cavalo/burro, galinha/pato, sapo/lagartixa, tubarão/baleia, abelha/vespa, borboleta/mariposa, coruja/morcego, coelho/hamster, jacaré/tartaruga, macaco/preguiça, vaca/cabra, barata/formiga, polvo/lula, ' +
  'médico/dentista, policial/bombeiro, professor/diretor, cozinheiro/garçom, palhaço/mágico, ator/cantor, juiz/advogado, piloto/motorista, pedreiro/pintor, astronauta/cientista, ' +
  'ônibus/metrô, bicicleta/patinete, moto/carro, navio/canoa, trem/bonde, caminhão/trator, táxi/ambulância, foguete/satélite, ' +
  'sofá/poltrona, cama/rede, geladeira/freezer, fogão/micro-ondas, vassoura/rodo, garfo/colher, faca/tesoura, copo/xícara, chuveiro/banheira, travesseiro/almofada, ventilador/ar-condicionado, espelho/janela, vela/lanterna, toalha/lençol, sabonete/xampu, tapete/cortina, ' +
  'celular/tablet, televisão/computador, rádio/podcast, videogame/fliperama, câmera/filmadora, relógio/calendário, livro/revista, lápis/caneta, ' +
  'chinelo/sandália, boné/chapéu, camiseta/regata, calça/bermuda, óculos/lupa, mochila/mala, anel/brinco, cachecol/gravata, biquíni/maiô, pijama/roupão, guarda-chuva/capa de chuva, ' +
  'vôlei/peteca, tênis/pingue-pongue, natação/surfe, boxe/judô, xadrez/dama, truco/pôquer, skate/patins, boliche/sinuca, pega-pega/esconde-esconde, academia/yoga, ' +
  'Natal/Páscoa, carnaval/festa junina, aniversário/casamento, samba/pagode, forró/sertanejo, novela/série, circo/parque de diversões, museu/biblioteca, ' +
  'sol/lua, chuva/neve, montanha/vulcão, rio/lago, cachoeira/mar, floresta/deserto, raio/trovão, ilha/caverna, ' +
  'vampiro/lobisomem, bruxa/fada, fantasma/zumbi, sereia/boto, saci/curupira, pirata/ninja, dragão/dinossauro, princesa/rainha, robô/alienígena, ' +
  'igreja/cemitério, padaria/confeitaria, supermercado/feira, shopping/camelô, hotel/pousada, aeroporto/rodoviária, prisão/delegacia, fazenda/sítio, elevador/escada rolante, bigode/barba, dente/língua, tatuagem/piercing';
export const PARES = LISTA.split(', ').map((x) => x.split('/') as [string, string]);
