// Palavras da grade: próprias, em português, com 3 a 8 letras (cabem na grade em tela estreita).
export const PALAVRAS = `
abacaxi abelha abraço açúcar agulha alface algodão aliança almofada amizade âncora anel anjo antena apito aposta aquário aranha areia armário arroz árvore asa astro atalho avião avó
bagagem baile balança balão baleia banana banco bandeira banho barba barco barraca batata bateria bebê beijo biblioteca bicicleta bigode bilhete bola bolha bolo bolsa bombeiro boneca borracha bosque botão braço brinquedo bruxa bússola
cabana cabelo cachorro cadeado cadeira café caixa calor cama camelo caminho camisa campo caneta canguru canoa cantor capacete caracol carnaval carro carta casa casaco castelo cavalo caverna cebola cenoura cérebro chapéu chave chefe chinelo chuva cidade cinema circo cobra coelho cofre cola colar colher cometa concha copo coração corda coroa coruja costura cozinha cristal
dado dança dedo dente deserto diamante dinheiro doce dominó dragão
elefante elevador escada escola escova espada espelho espinho esponja esqueleto estação estátua estrada estrela
fábrica fada faísca farol fazenda feijão feira feitiço ferro festa fio flauta flecha flor floresta fogão fogo fogueira folha fome fonte forno foguete formiga fumaça futebol
gaiola galo gancho garfo garrafa gato gaveta geada gelo gigante girafa goleiro gorila gota grama gravata grito guitarra
herói hotel
igreja ilha inseto inverno ioiô
jacaré janela jantar jardim jarro joelho jogo joia jornal juiz
laço ladrão lagarta lago lágrima lâmpada lança lanterna lápis laranja lareira leão leite lenha leque letra limão língua linha livro lixo lobo loja lua luva luz
maçã macaco machado madeira mágico mala mamadeira mapa máquina mar máscara medalha médico medo mel melancia menino mercado mesa metrô milho mina mochila moeda moinho mola montanha morango morcego moto motor muro museu música
nariz navio neblina ninho noite noiva nuvem
óculos oceano oficina olho onda orelha osso ouro ovelha ovo
padaria palácio palco palhaço palmeira pão papel parafuso parque passeio pássaro pasta pato pedra peixe pena pente pera perfume pergunta pião piano picolé pijama piloto pimenta pincel pinguim pipa pipoca pirata piscina planeta planta plástico polícia polvo pomar ponte porco porta praça praia prato prego presente príncipe prisão professor pudim pulseira
quadro quartel queijo quintal
rabo rádio raio raiz rainha ramo rato rede régua rei relógio remédio remo renda retrato rio riso robô rocha roda rosa roupa rua ruína
sabão sabonete saco saia sal salada sapato sapo saudade selo selva semente sereia serpente serra sino sirene sofá sol soldado sombra sonho sopa sorriso sorvete suco surpresa
tambor tapete tartaruga teatro teclado teia telefone telhado tempero templo tenda terra tesoura tesouro tigre tijolo time tinta toalha tomate torre torta touca trator trem tripé troféu trombeta trono trovão túnel
uniforme unha urso uva
vaca vagalume vale vampiro vapor varanda vaso vassoura vela veleiro veneno vento verão vidro vinho viola violino vitória vizinho voz vulcão
xadrez xale xarope xícara
zebra zíper zumbido
`.split(/\s+/).filter((p) => p.length >= 3 && p.length <= 8);
