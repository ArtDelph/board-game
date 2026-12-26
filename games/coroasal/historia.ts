// A Coroa de Sal: aventura original. Os caminhos só avançam (sem voltas), então não há beco sem saída nem efeito repetido.

export type Item = 'lanterna' | 'corda' | 'amuleto' | 'arpao' | 'sino' | 'mapa';
export const ITENS: Record<Item, string> = {
  lanterna: 'Lanterna de Iara', corda: 'Corda de cânhamo', amuleto: 'Amuleto de coral', arpao: 'Arpão (+1 Habilidade)', sino: 'Sino de bronze', mapa: 'Mapa das marés',
};

export interface Inimigo { nome: string; hab: number; ene: number; arte: string }
export interface Opcao { texto: string; para: number; precisa?: Item; ouro?: number; prov?: number }
export interface Secao {
  texto: string;
  arte: string;
  ganha?: { ene?: number; sorte?: number; ouro?: number; prov?: number; item?: Item };
  opcoes?: Opcao[];
  combate?: { inimigos: Inimigo[]; vence: number; foge?: number };
  teste?: { tipo: 'sorte' | 'hab'; ok: number; falha: number };
  fim?: 'vitoria' | 'derrota';
}

const seguir = (para: number, texto = 'Seguir em frente'): Opcao[] => [{ texto, para }];
const rei = (hab: number, ene: number): Inimigo[] => [{ nome: 'O Rei Afogado', hab, ene, arte: 'afogado' }];

export const SECOES: Record<number, Secao> = {
  1: { arte: 'vila', texto: 'A maré subiu pela sétima noite e não desceu. Em Porto Salgado, a água já bate nas janelas. Dizem que alguém roubou a Coroa de Sal do farol velho, e sem ela o mar não obedece a ninguém. O conselho lhe entrega 8 moedas e um pedido: traga a coroa de volta antes da lua cheia.',
    opcoes: [{ texto: 'Procurar Iara, a antiga faroleira', para: 2 }, { texto: 'Passar primeiro no mercado sobre palafitas', para: 3 }] },
  2: { arte: 'vila', texto: 'Iara não se surpreende ao vê-lo. "Quem usa a coroa afoga por dentro", ela diz, e põe nas suas mãos uma lanterna de latão. "Esta chama não apaga na água. Não deixe que ela durma."', ganha: { item: 'lanterna' },
    opcoes: [{ texto: 'Visitar o mercado', para: 3 }, { texto: 'Partir pela estrada costeira', para: 4 }] },
  3: { arte: 'vila', texto: 'As barracas balançam sobre tábuas molhadas. O vendedor tem pressa: o preço é o preço, e há tempo para uma compra só.',
    opcoes: [{ texto: 'Comprar uma corda (3 moedas)', para: 31, ouro: 3 }, { texto: 'Comprar um amuleto de coral (4 moedas)', para: 32, ouro: 4 }, { texto: 'Guardar as moedas e partir', para: 4 }] },
  31: { arte: 'vila', texto: 'A corda é grossa, áspera e cheira a peixe. Serve.', ganha: { item: 'corda' }, opcoes: seguir(4, 'Partir pela estrada') },
  32: { arte: 'vila', texto: 'O coral está morno, como se ainda crescesse. Você se sente com mais sorte.', ganha: { item: 'amuleto', sorte: 1 }, opcoes: seguir(4, 'Partir pela estrada') },
  4: { arte: 'estrada', texto: 'Um marco de pedra divide a estrada. À esquerda, o mangue exala névoa. À direita, o caminho sobe para as falésias, onde as gaivotas gritam sem parar.',
    opcoes: [{ texto: 'Tomar o caminho do mangue', para: 5 }, { texto: 'Subir para as falésias', para: 20 }] },

  // Mangue
  5: { arte: 'pantano', texto: 'Uma passarela de tábuas podres atravessa o mangue. Ao lado, a lama rasa parece firme, mas algo grosso desenha sulcos nela.',
    opcoes: [{ texto: 'Arriscar a passarela', para: 6 }, { texto: 'Caminhar pela lama', para: 9 }] },
  6: { arte: 'pantano', texto: 'A terceira tábua geme. Você prende a respiração.', teste: { tipo: 'sorte', ok: 7, falha: 8 } },
  7: { arte: 'pantano', texto: 'As tábuas aguentam. No fim da passarela há um cesto esquecido com pão duro e peixe seco.', ganha: { prov: 1 }, opcoes: seguir(12) },
  8: { arte: 'pantano', texto: 'A madeira se desfaz e você cai sobre raízes afiadas. Sai do lodo sangrando.', ganha: { ene: -5 }, opcoes: seguir(12) },
  9: { arte: 'enguia', texto: 'A lama explode: uma enguia da grossura de um mastro ergue a cabeça e abre a boca cheia de agulhas.', combate: { inimigos: [{ nome: 'Enguia do Mangue', hab: 9, ene: 10, arte: 'enguia' }], vence: 10, foge: 11 } },
  10: { arte: 'pantano', texto: 'A enguia afunda. Onde ela se enrolava, brilha a bolsa de um viajante sem sorte.', ganha: { ouro: 4 }, opcoes: [{ texto: 'Seguir em frente', para: 12 }, { texto: 'Mergulhar o braço atrás de mais moedas', para: 72 }] },
  72: { arte: 'pantano', texto: 'A lama é funda e morna. Algo se enrosca no seu pulso.', teste: { tipo: 'sorte', ok: 73, falha: 74 } },
  73: { arte: 'pantano', texto: 'Você puxa o braço a tempo, com um punhado de moedas.', ganha: { ouro: 3 }, opcoes: seguir(12) },
  74: { arte: 'derrota', fim: 'derrota', texto: 'A enguia não estava sozinha. O companheiro dela o arrasta para o fundo do mangue, e a névoa se fecha.' },
  11: { arte: 'pantano', texto: 'Você corre sem olhar para trás. A mochila se abre e parte da comida fica no lodo.', ganha: { prov: -1 }, opcoes: seguir(12) },
  12: { arte: 'pantano', texto: 'Um barqueiro remenda redes na porta de uma palafita. "Sei uma coisa sobre o seu rei", diz ele, sem levantar os olhos. "Mas saber custa."',
    opcoes: [{ texto: 'Pagar 3 moedas pela informação', para: 13, ouro: 3 }, { texto: 'Agradecer e seguir', para: 14 }] },
  13: { arte: 'pantano', texto: '"Antes de virar rei de coisa nenhuma, ele era sineiro. O som de bronze o lembra de quem foi, e isso o enfraquece." De brinde, o barqueiro lhe dá um pedaço de peixe defumado.', ganha: { prov: 1 }, opcoes: seguir(15) },
  14: { arte: 'pantano', texto: 'O barqueiro dá de ombros e volta às redes.', opcoes: seguir(15) },
  15: { arte: 'saqueador', texto: 'Numa clareira, dois saqueadores de naufrágio dividem o que o mar trouxe. Ainda não viram você.',
    opcoes: [{ texto: 'Atacar de surpresa', para: 16 }, { texto: 'Passar escondido pelas raízes', para: 17 }] },
  16: { arte: 'saqueador', texto: 'Os dois agarram as armas. Um de cada vez, porque a passagem é estreita.', combate: { inimigos: [{ nome: 'Saqueador magro', hab: 8, ene: 6, arte: 'saqueador' }, { nome: 'Saqueador do arpão', hab: 9, ene: 8, arte: 'saqueador' }], vence: 18 } },
  17: { arte: 'pantano', texto: 'Você se arrasta entre as raízes, sem estalar um galho. Ou quase.', teste: { tipo: 'hab', ok: 19, falha: 16 } },
  18: { arte: 'saqueador', texto: 'Entre os despojos há um bom arpão e um saco de moedas.', ganha: { item: 'arpao', ouro: 5 }, opcoes: seguir(40, 'Seguir até o farol') },
  19: { arte: 'pantano', texto: 'As vozes ficam para trás. A névoa abre e mostra o farol ao longe.', opcoes: seguir(40, 'Seguir até o farol') },

  // Falésias
  20: { arte: 'falesia', texto: 'A escada de corda que descia à praia apodreceu pela metade. Há também uma trilha estreita que segue pelo alto, coberta de ninhos.',
    opcoes: [{ texto: 'Descer com a sua corda', para: 21, precisa: 'corda' }, { texto: 'Descer pela escada podre', para: 22 }, { texto: 'Seguir a trilha das gaivotas', para: 23 }] },
  21: { arte: 'falesia', texto: 'Amarrada a um rochedo, a corda leva você até a areia sem um arranhão.', opcoes: seguir(24) },
  22: { arte: 'falesia', texto: 'Degrau por degrau. O vento puxa sua capa.', teste: { tipo: 'hab', ok: 24, falha: 25 } },
  25: { arte: 'falesia', texto: 'A corda velha arrebenta. A areia molhada salva sua vida, mas não os seus ossos.', ganha: { ene: -6 }, opcoes: seguir(24, 'Levantar-se') },
  23: { arte: 'falesia', texto: 'As gaivotas vigiam cada passo seu.', teste: { tipo: 'sorte', ok: 26, falha: 27 } },
  26: { arte: 'falesia', texto: 'Num ninho abandonado há moedas, um anzol de prata e ovos frescos.', ganha: { ouro: 4, prov: 1 }, opcoes: seguir(28) },
  27: { arte: 'falesia', texto: 'O bando inteiro desce sobre você. Bicos, asas e muito sangue até escapar.', ganha: { ene: -4 }, opcoes: seguir(28) },
  24: { arte: 'gruta', texto: 'Na base da falésia abre-se uma gruta de maré. De dentro vem um tinido fraco, como de metal. Pela praia, uma fumaça indica que alguém mora ali.',
    opcoes: [{ texto: 'Entrar na gruta', para: 29 }, { texto: 'Ir até a fumaça', para: 28 }] },
  28: { arte: 'estrada', texto: 'Um eremita magro assa nada sobre um fogo pequeno. Ele olha para a sua mochila e não diz uma palavra.',
    opcoes: [{ texto: 'Dividir uma provisão com ele', para: 33, prov: 1 }, { texto: 'Seguir viagem', para: 34 }] },
  33: { arte: 'estrada', texto: '"Gente boa anda pouco por aqui." Ele desenha de memória as marés e os túneis sob o farol e lhe entrega o papel.', ganha: { item: 'mapa', sorte: 1 }, opcoes: seguir(40, 'Seguir até o farol') },
  34: { arte: 'estrada', texto: 'Você passa sem parar. O eremita volta a soprar o fogo.', opcoes: seguir(40, 'Seguir até o farol') },
  29: { arte: 'caranguejo', texto: 'O tinido era a carapaça. Um caranguejo do tamanho de uma carroça, coberto de ferro de naufrágios, fecha a saída.', combate: { inimigos: [{ nome: 'Caranguejo de Ferro', hab: 10, ene: 10, arte: 'caranguejo' }], vence: 36, foge: 37 } },
  36: { arte: 'gruta', texto: 'Presa à carapaça quebrada há uma peça de bronze: um sino de navio, sem uma mancha de sal.', ganha: { item: 'sino' }, opcoes: seguir(40, 'Seguir até o farol') },
  37: { arte: 'gruta', texto: 'Uma pinça ainda rasga o seu ombro enquanto você foge pela fresta.', ganha: { ene: -2 }, opcoes: seguir(40, 'Seguir até o farol') },

  // Farol
  40: { arte: 'farol', texto: 'O farol velho está oco como um dente. A escada em espiral sobe até a lente. Um alçapão desce para o porão, de onde sobe cheiro de maresia.',
    opcoes: [{ texto: 'Subir até a lente', para: 41 }, { texto: 'Abrir o alçapão', para: 42 }] },
  41: { arte: 'farol', texto: 'O pedestal da coroa está vazio e coberto de sal. A grande lente dorme, apagada. Lá embaixo, na maré baixa, aparecem as torres do palácio afundado.',
    opcoes: [{ texto: 'Acender a lente com a lanterna', para: 43, precisa: 'lanterna' }, { texto: 'Descer até a água', para: 44 }, { texto: 'Provar o sal que cobre o pedestal', para: 70 }] },
  43: { arte: 'farol', texto: 'A luz varre o mar. Por um instante a água recua, respeitosa, e você sente que o mundo está do seu lado.', ganha: { sorte: 2, ene: 2 }, opcoes: seguir(44, 'Descer até a água') },
  42: { arte: 'sentinela', texto: 'No porão, uma sentinela de coral e armadura abraça um baú. Ela ainda não se mexeu.',
    opcoes: [{ texto: 'Lutar pelo baú', para: 46 }, { texto: 'Fechar o alçapão e ir embora', para: 44 }] },
  46: { arte: 'sentinela', texto: 'O coral estala quando ela se levanta.', combate: { inimigos: [{ nome: 'Sentinela de Coral', hab: 10, ene: 10, arte: 'sentinela' }], vence: 45 } },
  45: { arte: 'farol', texto: 'No baú há um sino de bronze embrulhado em lona encerada e algumas moedas antigas.', ganha: { item: 'sino', ouro: 3 }, opcoes: seguir(44, 'Descer até a água') },
  44: { arte: 'estrada', texto: 'Entre você e o palácio há um braço de mar agitado. Um bote velho está amarrado, e o dono cobra pela travessia.',
    opcoes: [{ texto: 'Atravessar a nado', para: 47 }, { texto: 'Pagar o bote (2 moedas)', para: 48, ouro: 2 }, { texto: 'Usar o túnel marcado no mapa', para: 49, precisa: 'mapa' }] },
  47: { arte: 'palacio', texto: 'A corrente é forte e fria.', teste: { tipo: 'hab', ok: 50, falha: 51 } },
  51: { arte: 'palacio', texto: 'A corrente o joga contra as pedras antes de soltá-lo nos degraus do palácio.', ganha: { ene: -5 }, opcoes: seguir(50) },
  48: { arte: 'palacio', texto: 'O barqueiro rema calado e não espera você desembarcar direito para voltar.', opcoes: seguir(50) },
  49: { arte: 'gruta', texto: 'O túnel está exatamente onde o eremita desenhou. Você chega por dentro do palácio, atrás do guarda.', opcoes: seguir(52) },

  // Palácio
  70: { arte: 'derrota', fim: 'derrota', texto: 'O sal da coroa não se prova. Ele se espalha pela sua garganta, endurece o peito e faz de você mais uma estátua branca no farol.' },
  71: { arte: 'derrota', fim: 'derrota', texto: 'Era água do Rei Afogado. Seus pulmões se enchem de mar em pleno ar seco.' },
  50: { arte: 'sentinela', texto: 'O portão do palácio tem um guardião, meio homem, meio recife.',
    opcoes: [{ texto: 'Enfrentar o guardião', para: 53 }, { texto: 'Mostrar o amuleto de coral', para: 54, precisa: 'amuleto' }] },
  53: { arte: 'sentinela', texto: 'Não há conversa com pedra.', combate: { inimigos: [{ nome: 'Guardião do Portão', hab: 9, ene: 10, arte: 'sentinela' }], vence: 52 } },
  54: { arte: 'sentinela', texto: 'O guardião toca o amuleto, reconhece um parente e abre passagem.', opcoes: seguir(52) },
  52: { arte: 'palacio', texto: 'Numa antessala ainda cheia de ar, você torce a roupa e respira fundo. Sobre uma mesa, uma taça de prata cheia de um líquido claro parece esperar por você.', opcoes: [{ texto: 'Entrar no salão do trono', para: 55 }, { texto: 'Beber da taça de prata sobre a mesa', para: 71 }] },
  55: { arte: 'afogado', texto: 'No trono de cracas, o Rei Afogado ergue a cabeça. A Coroa de Sal pesa sobre a testa dele e a água obedece a cada gesto.',
    opcoes: [{ texto: 'Tocar o sino de bronze', para: 56, precisa: 'sino' }, { texto: 'Erguer a lanterna de Iara', para: 58, precisa: 'lanterna' }, { texto: 'Avançar de arma em punho', para: 60 }] },
  56: { arte: 'afogado', texto: 'A badalada atravessa a água. O rei leva as mãos aos ouvidos: por um momento é só um sineiro velho e cansado.', combate: { inimigos: rei(10, 14), vence: 61 } },
  58: { arte: 'afogado', texto: 'A chama arde debaixo do borrifo. O rei estreita os olhos e perde o prumo.', combate: { inimigos: rei(11, 16), vence: 61 } },
  60: { arte: 'afogado', texto: 'O rei ri, e a risada tem o peso de uma onda.', combate: { inimigos: rei(12, 18), vence: 61 } },
  61: { arte: 'palacio', texto: 'A coroa rola até os seus pés. Ela sussurra que você lutou bem, e que ninguém ficaria melhor com ela do que você.',
    opcoes: [{ texto: 'Guardá-la sem olhar e levá-la ao farol', para: 62 }, { texto: 'Experimentar a coroa, só por um instante', para: 63 }] },
  62: { arte: 'vitoria', fim: 'vitoria', texto: 'Ao amanhecer a coroa volta ao pedestal. A maré desce devagar e devolve as ruas de Porto Salgado. Vão cantar sobre você por muitos invernos.' },
  63: { arte: 'derrota', fim: 'derrota', texto: 'O sal fecha seus olhos por dentro. Quando você os abre, está no trono de cracas, esperando o próximo herói. A maré não desce nunca mais.' },
};
