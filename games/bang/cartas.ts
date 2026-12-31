// Cartas de jogo. Naipe, valor e quantidade: base oficial bang.dvgiochi.com (ver docs/bang.md).
// Carta fisica = "tipo.valor+naipe.n" (ex.: "tiro.AS.0"); zonas ocultas viram "x" no playerView.

export type Carta = string;
export type Naipe = 'S' | 'H' | 'D' | 'C';
export type Moldura = 'marrom' | 'azul' | 'verde' | 'laranja' | 'vagao';
/** O que a carta faz (o desenho dos simbolos das originais, em dados). */
export interface Efeito {
  faz: 'tiro' | 'rajada' | 'pegar' | 'largar' | 'pancadaria' | 'comprar' | 'cerveja' | 'curar' | 'curarAlvo' | 'rodada' | 'armazem' | 'emboscada' | 'duelo' | 'errou'
    | 'reacao' | 'assombro' | 'saideira' | 'leque' | 'bandoleiros' | 'poquer' | 'ventania' | 'machado' | 'perigo' | 'trem';
  /** Armed & Dangerous: qual marrom e quantas cargas custa cada melhoria. */
  qual?: string;
  cubos?: number;
  /** Coice: o atirador vira alvo de um Tiro. */
  coice?: boolean;
  /** dist1 = distancia 1; alcance = alcance da arma; um = qualquer um. */
  alvo?: 'dist1' | 'alcance' | 'um';
  /** Vidas curadas ou cartas compradas. */
  n?: number;
  /** Compra 1 carta alem do efeito. */
  compra?: boolean;
  /** Exige descartar outra carta da mao. */
  custo?: boolean;
}
export interface DefCarta { nome: string; moldura: Moldura; texto: string; arma?: number; ef?: Efeito }

export const CARTAS: Record<string, DefCarta> = {
  tiro: { nome: 'Tiro', moldura: 'marrom', texto: 'Atire em alguém ao alcance da sua arma. Um por turno.', ef: { faz: 'tiro', alvo: 'alcance' } },
  errou: { nome: 'Errou!', moldura: 'marrom', texto: 'Desvia de um tiro.', ef: { faz: 'errou' } },
  cerveja: { nome: 'Cerveja', moldura: 'marrom', texto: 'Recupera 1 vida. Pode salvar no último instante. Sem efeito com só 2 vivos.', ef: { faz: 'cerveja' } },
  despejo: { nome: 'Despejo', moldura: 'marrom', texto: 'Alguém, a qualquer distância, descarta uma carta (da mão ou da mesa).', ef: { faz: 'largar', alvo: 'um' } },
  surrupio: { nome: 'Surrupio', moldura: 'marrom', texto: 'Pegue uma carta de alguém a distância 1 (armas não contam).', ef: { faz: 'pegar', alvo: 'dist1' } },
  diligencia: { nome: 'Diligência', moldura: 'marrom', texto: 'Compre 2 cartas.', ef: { faz: 'comprar', n: 2 } },
  carroforte: { nome: 'Carro-forte', moldura: 'marrom', texto: 'Compre 3 cartas.', ef: { faz: 'comprar', n: 3 } },
  metralhadora: { nome: 'Metralhadora', moldura: 'marrom', texto: 'Atira em todos os outros. Não conta como o seu Tiro.', ef: { faz: 'rajada' } },
  emboscada: { nome: 'Emboscada', moldura: 'marrom', texto: 'Cada um dos outros descarta um Tiro ou perde 1 vida.', ef: { faz: 'emboscada' } },
  armazem: { nome: 'Armazém', moldura: 'marrom', texto: 'Vira uma carta por jogador; cada um escolhe a sua, começando por você.', ef: { faz: 'armazem' } },
  rodada: { nome: 'Rodada da Casa', moldura: 'marrom', texto: 'Todos recuperam 1 vida. Só no seu turno.', ef: { faz: 'rodada' } },
  duelo: { nome: 'Duelo', moldura: 'marrom', texto: 'Desafie alguém: alternam descartando Tiros. Quem não tiver perde 1 vida.', ef: { faz: 'duelo', alvo: 'um' } },
  barril: { nome: 'Barril', moldura: 'azul', texto: 'Levou um tiro? Compre na sorte: copas desvia.' },
  dinamite: { nome: 'Dinamite', moldura: 'azul', texto: 'No seu próximo turno, sorte: espadas de 2 a 9 explode (perde 3). Senão passa adiante.' },
  cadeia: { nome: 'Cadeia', moldura: 'azul', texto: 'Prenda alguém (menos o Xerife). Só sai tirando copas; senão perde o turno.' },
  alazao: { nome: 'Alazão', moldura: 'azul', texto: 'Os outros veem você 1 passo mais longe.' },
  luneta: { nome: 'Luneta', moldura: 'azul', texto: 'Você vê os outros 1 passo mais perto.' },
  repetidor: { nome: 'Repetidor', moldura: 'azul', arma: 1, texto: 'Alcance 1. Quantos Tiros quiser por turno.' },
  canolongo: { nome: 'Cano Longo', moldura: 'azul', arma: 2, texto: 'Arma de alcance 2.' },
  sela: { nome: 'Carabina de Sela', moldura: 'azul', arma: 3, texto: 'Arma de alcance 3.' },
  tambor: { nome: 'Carabina de Tambor', moldura: 'azul', arma: 4, texto: 'Arma de alcance 4.' },
  alavanca: { nome: 'Rifle de Alavanca', moldura: 'azul', arma: 5, texto: 'Arma de alcance 5.' },
  // Dodge City
  binoculo: { nome: 'Binóculo', moldura: 'azul', texto: 'Você vê os outros 1 passo mais perto.' },
  toca: { nome: 'Toca', moldura: 'azul', texto: 'Os outros veem você 1 passo mais longe.' },
  pancadaria: { nome: 'Pancadaria', moldura: 'marrom', texto: 'Descarte outra carta: todos os outros perdem uma carta à sua escolha.', ef: { faz: 'pancadaria', custo: true } },
  esquiva: { nome: 'Esquiva', moldura: 'marrom', texto: 'Desvia de um tiro e compra 1 carta.', ef: { faz: 'errou', compra: true } },
  soco: { nome: 'Soco', moldura: 'marrom', texto: 'Um tiro em quem está a distância 1.', ef: { faz: 'tiro', alvo: 'dist1' } },
  pianola: { nome: 'Pianola', moldura: 'marrom', texto: 'Descarte outra carta: pegue uma carta de qualquer jogador.', ef: { faz: 'pegar', alvo: 'um', custo: true } },
  espingarda: { nome: 'Espingarda Velha', moldura: 'marrom', texto: 'Descarte outra carta: atire em qualquer jogador.', ef: { faz: 'tiro', alvo: 'um', custo: true } },
  pinga: { nome: 'Pinga', moldura: 'marrom', texto: 'Descarte outra carta: alguém (ou você) recupera 1 vida.', ef: { faz: 'curarAlvo', n: 1, custo: true } },
  conhaque: { nome: 'Conhaque', moldura: 'marrom', texto: 'Descarte outra carta: recupere 2 vidas.', ef: { faz: 'curar', n: 2, custo: true } },
  medalhao: { nome: 'Medalhão', moldura: 'verde', texto: 'Desvia de um tiro e compra 1 carta.', ef: { faz: 'errou', compra: true } },
  cacadora: { nome: 'Rifle de Caça', moldura: 'verde', texto: 'Um tiro em qualquer jogador.', ef: { faz: 'tiro', alvo: 'um' } },
  fofoca: { nome: 'Fofoca', moldura: 'verde', texto: 'Alguém, a qualquer distância, descarta uma carta.', ef: { faz: 'largar', alvo: 'um' } },
  cantil: { nome: 'Cantil', moldura: 'verde', texto: 'Recupere 1 vida.', ef: { faz: 'curar', n: 1 } },
  carrocao: { nome: 'Carroção', moldura: 'verde', texto: 'Pegue uma carta de qualquer jogador.', ef: { faz: 'pegar', alvo: 'um' } },
  bolso: { nome: 'Pistola de Bolso', moldura: 'verde', texto: 'Um tiro a distância 1 e compre 1 carta.', ef: { faz: 'tiro', alvo: 'dist1', compra: true } },
  canhao: { nome: 'Canhão', moldura: 'verde', texto: 'Um tiro em todos os outros.', ef: { faz: 'rajada' } },
  chapa: { nome: 'Chapa de Ferro', moldura: 'verde', texto: 'Desvia de um tiro.', ef: { faz: 'errou' } },
  faca: { nome: 'Faca', moldura: 'verde', texto: 'Um tiro em quem está a distância 1.', ef: { faz: 'tiro', alvo: 'dist1' } },
  pimenteira: { nome: 'Pimenteira', moldura: 'verde', texto: 'Um tiro em quem está ao alcance da sua arma.', ef: { faz: 'tiro', alvo: 'alcance' } },
  correio: { nome: 'Correio a Galope', moldura: 'verde', texto: 'Compre 3 cartas.', ef: { faz: 'comprar', n: 3 } },
  sombreiro: { nome: 'Sombreiro', moldura: 'verde', texto: 'Desvia de um tiro.', ef: { faz: 'errou' } },
  chapelao: { nome: 'Chapelão', moldura: 'verde', texto: 'Desvia de um tiro.', ef: { faz: 'errou' } },
  // The Valley of Shadows
  taglia: { nome: 'Cabeça a Prêmio', moldura: 'azul', texto: 'Em alguém: quem acertar essa pessoa com um Tiro compra 1 carta.' }, // Bounty
  assombro: { nome: 'Assombração', moldura: 'azul', texto: 'Num eliminado: volta ao jogo, sem ganhar nem perder vida.', ef: { faz: 'assombro' } }, // Ghost
  duplo: { nome: 'Revólver Duplo', moldura: 'azul', arma: 1, texto: 'Alcance 1. No seu turno, qualquer carta da mão vale como Tiro.' }, // Lemat
  serpente: { nome: 'Cascavel', moldura: 'azul', texto: 'Em alguém: no começo do turno, sorte: espadas tira 1 vida.' }, // Rattlesnake
  escopeta: { nome: 'Escopeta', moldura: 'azul', arma: 1, texto: 'Alcance 1. Quem você acertar descarta uma carta da mão.' }, // Shotgun
  mira: { nome: 'Mira', moldura: 'marrom', texto: 'Jogue junto com um Tiro: se acertar, tira 2 vidas.', ef: { faz: 'reacao' } }, // Aim
  coice: { nome: 'Coice', moldura: 'marrom', texto: 'Vale como Errou!, e quem atirou leva um Tiro.', ef: { faz: 'errou', coice: true } }, // Backfire
  bandoleiros: { nome: 'Bandoleiros', moldura: 'marrom', texto: 'Cada um descarta 2 cartas da mão (ou a única) ou perde 1 vida.', ef: { faz: 'bandoleiros' } }, // Bandidos
  fuga: { nome: 'Fuga', moldura: 'marrom', texto: 'Mesmo fora do turno, escapa de uma carta marrom (menos Tiro) que mire você.', ef: { faz: 'reacao' } }, // Escape
  leque: { nome: 'Rajada de Leque', moldura: 'marrom', texto: 'Seu Tiro do turno: atinge o alvo e alguém a distância 1 dele.', ef: { faz: 'leque', alvo: 'alcance' } }, // Fanning
  saideira: { nome: 'Saideira', moldura: 'marrom', texto: 'Recupere 1 vida (vale até com 2 vivos). Só no seu turno.', ef: { faz: 'saideira' } }, // Last Call
  poquer: { nome: 'Pôquer', moldura: 'marrom', texto: 'Os outros descartam 1 carta. Sem Ás, você pega até 2 delas.', ef: { faz: 'poquer' } },
  salvo: { nome: 'Salvo!', moldura: 'marrom', texto: 'Fora do turno: impede alguém de perder 1 vida; se sobreviver, você compra 2.', ef: { faz: 'reacao' } }, // Saved!
  machado: { nome: 'Machadinha', moldura: 'marrom', texto: 'Um tiro em quem está a distância até 2.', ef: { faz: 'machado' } }, // Tomahawk
  ventania: { nome: 'Ventania', moldura: 'marrom', texto: 'Cada um descarta 1 carta (se puder) e compra 2.', ef: { faz: 'ventania' } }, // Tornado
  // Armed & Dangerous: marrons (o numero entre parenteses e o custo em cargas da melhoria)
  gole: { nome: 'Trago Curto', moldura: 'marrom', texto: 'Recupere 1 vida; +1 a cada 3 cargas.', ef: { faz: 'perigo', qual: 'gole', cubos: 3 } }, // A Little Nip
  flecha: { nome: 'Flecha', moldura: 'marrom', texto: 'Alguém descarta um Tiro ou perde 1 vida. (1) mais um alvo.', ef: { faz: 'perigo', qual: 'flecha', cubos: 1, alvo: 'um' } }, // Arrow
  caravana: { nome: 'Caravana', moldura: 'marrom', texto: 'Compre 2; (2) mais 1.', ef: { faz: 'perigo', qual: 'caravana', cubos: 2 } }, // Caravan
  agacha: { nome: 'Abaixa!', moldura: 'marrom', texto: 'Vale como Errou!. (2) volta para a mão.', ef: { faz: 'errou' } }, // Duck!
  pederneira: { nome: 'Pederneira', moldura: 'marrom', texto: 'Um tiro que não conta no limite. Se desviado, (2) volta para a mão.', ef: { faz: 'tiro', alvo: 'alcance' } }, // Flintlock
  rapido: { nome: 'Tiro Rápido', moldura: 'marrom', texto: 'Um tiro que não conta no limite. (1) mais um alvo.', ef: { faz: 'perigo', qual: 'rapido', cubos: 1, alvo: 'alcance' } }, // Quick Shot
  recarga: { nome: 'Recarga', moldura: 'marrom', texto: 'Ponha 3 cargas nas suas cartas ou em você.', ef: { faz: 'perigo', qual: 'recarga' } }, // Reloading
  ferrugem: { nome: 'Ferrugem', moldura: 'marrom', texto: 'Pegue 1 carga de cada carta laranja e de cada personagem alheio.', ef: { faz: 'perigo', qual: 'ferrugem' } }, // Rust
  india: { nome: 'Batedora', moldura: 'marrom', texto: 'Descarte uma carta em jogo. (2) ela vem para a sua mão.', ef: { faz: 'perigo', qual: 'india', cubos: 2 } }, // Squaw
  // Armed & Dangerous: laranjas (entram com 3 cargas)
  manga: { nome: 'Ás na Manga', moldura: 'laranja', texto: '(2) compre 1 carta.' }, // Ace up the Sleeve
  bandoleira: { nome: 'Cartuchos Cruzados', moldura: 'laranja', texto: '(1) uma vez por turno, um Tiro extra.' }, // Bandolier
  barrilete: { nome: 'Barrilete de Chope', moldura: 'laranja', texto: '(3) recupere 1 vida, no seu turno.' }, // Beer keg
  torre: { nome: 'Torre do Sino', moldura: 'laranja', texto: '(1) para a próxima carta, todos estão a distância 1.' }, // Bell Tower
  cinquenta: { nome: 'Calibre Cinquenta', moldura: 'laranja', arma: 6, texto: 'Alcance 6. (1) o Tiro ignora mesa e poder do alvo.' }, // Big Fifty
  bomba: { nome: 'Bomba', moldura: 'laranja', texto: 'Em alguém. Sorte no turno: vermelho passa adiante; preto perde 2 cargas. Sem carga, explode: 2 vidas.' }, // Bomb
  especial: { nome: 'Cano Especial', moldura: 'laranja', arma: 2, texto: 'Alcance 2. (1) se o Tiro for desviado, o alvo descarta 1 carta.' }, // Buntline Special
  caixa: { nome: 'Caixote', moldura: 'laranja', texto: '(2) vale como Errou!.' }, // Crate
  cano2: { nome: 'Cano Duplo', moldura: 'laranja', arma: 1, texto: 'Alcance 1. (1) Tiro de ouros não pode ser desviado.' }, // Double Barrel
  gazua: { nome: 'Gazua', moldura: 'laranja', texto: '(3) compre 1 carta da mão de alguém.' }, // Lock Pick
  trovao: { nome: 'Trovejante', moldura: 'laranja', arma: 3, texto: 'Alcance 3. (1) a carta Tiro volta para a mão.' }, // Thunderer
  feno: { nome: 'Bola de Feno', moldura: 'laranja', texto: '(1) manda repetir qualquer sorte! (sua ou de outro), deu certo ou não.' }, // Tumbleweed
  chicote: { nome: 'Chicote', moldura: 'laranja', texto: '(3) descarte uma carta em jogo.' }, // Whip
  // The Great Train Robbery: vagoes (ficam na mesa como azul e nunca vao para a mao)
  bagagem: { nome: 'Vagão de Bagagem', moldura: 'vagao', texto: 'Descarte: vale como Errou!, Surrupio, Despejo ou um Tiro extra.' }, // Baggage Car
  freios: { nome: 'Vagão dos Freios', moldura: 'vagao', texto: 'Suas outras cartas azuis em jogo podem ser descartadas como Errou!.' }, // Caboose
  boiadeiro: { nome: 'Vagão Boiadeiro', moldura: 'vagao', texto: 'Descarte: olhe as 3 do topo do descarte e pegue 1.' }, // Cattle Truck
  circo: { nome: 'Vagão do Circo', moldura: 'vagao', texto: 'Descarte: cada um dos outros descarta 1 carta em jogo.' }, // Circus Wagon
  carvao: { nome: 'Vagão de Carvão', moldura: 'vagao', texto: 'Descarte: compre 1 e descarte um vagão de alguém.' }, // Coal Hopper
  refeitorio: { nome: 'Vagão-Restaurante', moldura: 'vagao', texto: 'No começo do turno, sorte: copas recupera 1 vida.' }, // Dining Car
  expresso: { nome: 'Vagão Expresso', moldura: 'vagao', texto: 'Descarte: o turno acaba, sua mão vai fora e você joga outro turno.' }, // Express Car
  assombrado: { nome: 'Vagão Assombrado', moldura: 'vagao', texto: 'Em alguém (menos o Xerife): se cair, continua no jogo sem vida.' }, // Ghost Car
  salao: { nome: 'Vagão-Salão', moldura: 'vagao', texto: 'Descarte: compre 2 vagões, fique com 1 e dê o outro.' }, // Lounge Car
  prancha: { nome: 'Vagão de Toras', moldura: 'vagao', texto: 'Em alguém: passa a ver os outros 1 passo mais longe.' }, // Lumber Flatcar
  malote: { nome: 'Vagão do Correio', moldura: 'vagao', texto: 'Descarte: compre 3 e dê 1 a alguém.' }, // Mail Car
  mirante: { nome: 'Vagão Mirante', moldura: 'vagao', texto: 'Você vê os outros 1 mais perto; eles veem você 1 mais longe.' }, // Observation Car
  passageiros: { nome: 'Vagão de Passageiros', moldura: 'vagao', texto: 'Descarte: pegue 1 carta (mão ou mesa) de outra pessoa.' }, // Passenger Car
  cela: { nome: 'Vagão-Cela', moldura: 'vagao', texto: 'Duelo e Emboscada dos outros não afetam você.' }, // Prisoner Car
  reservado: { nome: 'Vagão Reservado', moldura: 'vagao', texto: 'De mão vazia, você não pode ser alvo de cartas Tiro.' }, // Private Car
  leito: { nome: 'Vagão-Leito', moldura: 'vagao', texto: 'Uma vez por turno, descarte outra carta azul sua em jogo como Tiro extra.' }, // Sleeper Car
  // The Great Train Robbery: cartas do baralho
  // Cactus: nao ha texto oficial; efeito segundo listas de fas (docs/bang.md)
  cactus: { nome: 'Cacto', moldura: 'marrom', texto: 'Errou!: se o tiro desviado veio de carta de copas ou ouros, recupere 1 vida.', ef: { faz: 'errou' } },
  dragao: { nome: 'Dragão', moldura: 'azul', arma: 2, texto: 'Alcance 2. Você pode jogar 1 Tiro a mais no turno.' }, // Dragoon
  mapa: { nome: 'Mapa', moldura: 'azul', texto: 'Antes de comprar, olhe as 2 do topo e descarte 1 se quiser.' }, // Map
  reembolso: { nome: 'Reembolso', moldura: 'azul', texto: 'Quando pegam ou descartam outra carta sua, compre 1.' }, // Refund
  cofre: { nome: 'Cofre', moldura: 'azul', texto: 'No fim do seu turno, compre 1.' }, // Strongbox
  triz: { nome: 'Por um Triz!', moldura: 'marrom', texto: 'Errou!: a carta que atiraram em você vem para a sua mão.', ef: { faz: 'errou' } }, // Evaded!
  vapor: { nome: 'Todo Vapor', moldura: 'marrom', texto: 'O trem vai ao fim da linha; dobre ou anule o efeito.', ef: { faz: 'trem', qual: 'vapor' } }, // Full Steam
  navalha: { nome: 'Revólver-Faca', moldura: 'marrom', texto: 'Conta como seu Tiro do turno. Sorte: J, Q, K ou Ás devolve a carta.', ef: { faz: 'tiro', alvo: 'alcance' } }, // Knife Revolver
  saco: { nome: 'Saco de Dinheiro', moldura: 'marrom', texto: 'Copie a carta marrom do topo do descarte.', ef: { faz: 'trem', qual: 'saco' } }, // Money Bag
  procurados: { nome: 'Mais Procurados', moldura: 'marrom', texto: 'Cada um tira a sorte: espadas perde 1 vida.', ef: { faz: 'trem', qual: 'procurados' } }, // Most Wanted
  parada: { nome: 'Próxima Parada', moldura: 'marrom', texto: 'O trem avança 1 estação; compre 1.', ef: { faz: 'trem', qual: 'parada' } }, // Next Stop
  desvio: { nome: 'Desvio', moldura: 'marrom', texto: 'Troque uma carta sua em jogo por uma de outra pessoa.', ef: { faz: 'trem', qual: 'desvio' } }, // Switch
  assalto: { nome: 'Assalto ao Trem', moldura: 'marrom', texto: 'Conta como seu Tiro. Para cada carta em jogo, o alvo descarta ou leva um Tiro.', ef: { faz: 'trem', qual: 'assalto' } }, // Train Robbery
  caixadagua: { nome: 'Caixa-d\'Água', moldura: 'marrom', texto: 'Pegue de graça um vagão do trem.', ef: { faz: 'trem', qual: 'caixadagua' } }, // Water Tower
};

export const NAIPES: Record<Naipe, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const VALORES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const tipoDe = (c: Carta) => c.split('.')[0];
export const valorNaipe = (c: Carta) => c.split('.')[1] ?? '';
export const naipeDe = (c: Carta) => valorNaipe(c).slice(-1) as Naipe;
/** 2..14 (A = 14). */
export const numeroDe = (c: Carta) => VALORES.indexOf(valorNaipe(c).slice(0, -1)) + 2;
export const defDe = (c: Carta): DefCarta => CARTAS[tipoDe(c)];
export const rotulo = (c: Carta) => valorNaipe(c) === '--' ? '' : `${valorNaipe(c).slice(0, -1)}${NAIPES[naipeDe(c)]}`;

/** Lista "tipo: valores" no formato da base oficial; "2D-AD" e um intervalo. */
export type Lista = Record<string, string>;
export function montar(lista: Lista, prefixo = ''): Carta[] {
  const out: Carta[] = [];
  let n = 0;
  for (const [tipo, txt] of Object.entries(lista)) {
    for (const parte of txt.split(' ')) {
      const [ini, fim] = parte.split('-');
      const naipe = ini.slice(-1);
      const a = VALORES.indexOf(ini.slice(0, -1));
      const b = fim ? VALORES.indexOf(fim.slice(0, -1)) : a;
      for (let i = a; i <= b; i++) out.push(`${tipo}.${VALORES[i]}${naipe}.${prefixo}${n++}`);
    }
  }
  return out;
}

/** 80 cartas do jogo base. */
export const BASE: Lista = {
  tiro: 'AS 2D-AD 2C-9C QH-AH',
  errou: '10C-AC 2S-8S',
  cerveja: '6H-JH',
  despejo: 'KH 9D-JD',
  surrupio: 'JH-QH AH 8D',
  duelo: 'QD JS 8C',
  metralhadora: '10H',
  armazem: '9C QS',
  emboscada: 'KD AD',
  rodada: '5H',
  diligencia: '9S 9S',
  carroforte: '3H',
  barril: 'QS KS',
  dinamite: '2H',
  cadeia: 'JS 4H 10S',
  alazao: '8H 9H',
  luneta: 'AS',
  canolongo: 'JC QC KS',
  sela: 'KC',
  tambor: 'AC',
  alavanca: '8S',
  repetidor: '10S 10C',
};

/** 40 cartas de Dodge City. */
export const DODGE: Lista = {
  barril: 'AC', binoculo: '10D', dinamite: '10C', toca: 'KD', alazao: '5H', sela: '6D', tambor: '5S',
  tiro: '8S 5C 6C KC', cerveja: '6H 6S', pancadaria: 'JS', despejo: '8C', esquiva: '7D KH', armazem: 'AS', emboscada: '5D',
  errou: '8D', surrupio: 'JH', soco: '10S', pianola: '9H', espingarda: 'KS', pinga: '9C', conhaque: 'QD',
  medalhao: '10H', cacadora: 'QC', fofoca: 'JC', cantil: '7H', carrocao: '9D', bolso: '7S', canhao: '9S', chapa: 'AD QS',
  faca: '8H', pimenteira: 'AH', correio: 'QD', sombreiro: '7C', chapelao: 'JD',
};

/** 16 cartas de The Valley of Shadows. */
export const VALE: Lista = {
  taglia: '9C', assombro: '9S 10S', duplo: '4D', serpente: '7H', escopeta: 'KS', mira: '6C', coice: 'QC', bandoleiros: 'QD',
  fuga: '3H', leque: '2S', saideira: '8D', poquer: 'JH', salvo: '5H', machado: 'AD', ventania: 'AC',
};

/** Fica na mesa como azul (o manual de Armed & Dangerous trata a laranja como azul em tudo). */
export const ehAzul = (c: Carta) => ['azul', 'laranja', 'vagao'].includes(defDe(c).moldura);
export const ehVagao = (c: Carta) => defDe(c).moldura === 'vagao';

/** 28 cartas de Armed & Dangerous. */
export const PERIGO: Lista = {
  tiro: '6H 2C 2D 3D', errou: 'KS', despejo: '3H',
  gole: '5H', flecha: '5D', caravana: '2S', agacha: '3D', pederneira: 'AS', rapido: '3S', recarga: '4D', ferrugem: '9S', india: '3D',
  manga: 'AH', bandoleira: '2H', barrilete: '4H', torre: '7C', cinquenta: 'QS', bomba: '7D', especial: 'JS', caixa: '3H', cano2: '6C', gazua: '2C', trovao: '3C', feno: '4C', chicote: '5C',
};

/** As 16 cartas de jogo de The Great Train Robbery. */
export const TREM: Lista = {
  dragao: 'JS', mapa: '3D', reembolso: '3S', cofre: '9H', triz: 'QC', vapor: '2S', navalha: '5D', saco: 'QC', procurados: 'KS',
  parada: '2D KC', desvio: '6H', assalto: '4D JC', caixadagua: '8H', cactus: '7H',
};
