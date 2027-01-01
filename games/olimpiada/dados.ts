// Olimpíada Maluca. Regras de Magical Athlete (caixa 1) e Second Wind (caixa 2), com nomes, textos e arte próprios.
// O nome original de cada corredor fica no comentário, para conferir com o manual (docs/olimpiada.md).

export interface Corredor {
  id: string;
  caixa: 1 | 2;
  nome: string;
  poder: string;
  texto: string;
  /** Descrição do personagem para a arte (assets/olimpiada/<id>.webp). */
  arte: string;
}

const c = (caixa: 1 | 2, id: string, nome: string, poder: string, texto: string, arte: string): Corredor => ({ id, caixa, nome, poder, texto, arte });

export const CORREDORES: Corredor[] = [
  c(1, 'boticario', 'Boticário', 'Transmutar', 'Se eu tirar 1 ou 2 no meu movimento principal, posso andar 4.', 'alquimista magrelo de jaleco roxo com frasco borbulhante'), // Alchemist
  c(1, 'bruxa', 'Bruxa do Brejo', 'Rasteira', 'Derrubo quem parar na minha casa, ou quem já estiver onde eu parar.', 'velha bruxa numa cabana com pés de galinha'), // Baba Yaga
  c(1, 'banana', 'Banana', 'Escorregão', 'Derrubo quem me ultrapassar.', 'banana antropomórfica sorridente de tênis'), // Banana
  c(1, 'zepelim', 'Zepelim', 'Vai explodir', 'Antes da 2ª curva ganho +3 no movimento principal; dela em diante, -1.', 'dirigível rechonchudo com perninhas'), // Blimp
  c(1, 'centauro', 'Centauro', 'Coice', 'Quando ultrapasso alguém, ele volta 2.', 'centauro atlético dando coice'), // Centaur
  c(1, 'torcida', 'Animadora', 'Ra ra!', 'No começo da vez, posso fazer quem está em último andar 2; se fizer, ando 1.', 'animadora de torcida com pompons'), // Cheerleader
  c(1, 'treinador', 'Treinador', 'Garra', 'Todos na minha casa (eu incluso) ganham +1 no movimento principal.', 'treinador de bigode com apito e agasalho'), // Coach
  c(1, 'imitao', 'Gato Imitão', 'Copiei', 'Tenho o poder de quem está em primeiro (em empate, eu escolho).', 'gato com máscara de outro bicho'), // Copycat
  c(1, 'crupie', 'Crupiê', 'Lance de novo', 'Qualquer um pode rerrolar o movimento principal 1 vez por turno. Quando outro faz isso, ando 1.', 'mercador de dados com colete cheio de dados'), // Dicemonger
  c(1, 'espadachim', 'Espadachim', 'Duelo!', 'Quando alguém divide a casa comigo, posso duelar: os dois rolam e o maior anda 2 (empate é meu).', 'espadachim com florete e chapéu de pena'), // Duelist
  c(1, 'ovo', 'Ovo', 'Mexido', 'Antes da corrida, compro 3 corredores novos, escolho 1 e uso o poder dele.', 'ovo rachado com pernas de galinha'), // Egg
  c(1, 'chinelo', 'Chinelo', 'Troca-troca', 'Posso não rolar e trocar de casa com outro corredor.', 'chinelo de dedo solitário com olhos'), // Flip Flop
  c(1, 'crack', 'Crânio', 'Bem pensado', 'Posso prever o número do meu dado. Se acertar, jogo outra vez.', 'gênio de óculos com cabeça enorme'), // Genius
  c(1, 'gosma', 'Gosma', 'Meleca', 'Os outros têm -1 no movimento principal.', 'monstro de gosma verde'), // Gunk
  c(1, 'lebre', 'Lebre', 'Salto alto', '+2 no movimento principal. Se eu começar a vez sozinha na liderança, pulo o movimento.', 'lebre convencida de óculos escuros'), // Hare
  c(1, 'vaia', 'Vaiador', 'Bem feito', 'Quando alguém termina o turno a até 1 casa de onde começou, ando 2.', 'torcedor vaiando com megafone'), // Heckler
  c(1, 'bebezao', 'Bebezão', 'Enorme mesmo', 'Ninguém fica na minha casa (fora a largada): quem chegar vai para a casa de trás.', 'bebê gigante de fralda'), // Huge Baby
  c(1, 'hipnotista', 'Hipnotista', 'Olhe pra mim', 'No começo da vez, posso teleportar um corredor para a minha casa.', 'hipnotizador com pêndulo e olhos em espiral'), // Hypnotist
  c(1, 'minhoca', 'Minhoca', 'Rebolada', 'Quando outro tira 1 no movimento principal, ele perde o movimento e eu ando 1.', 'lagarta mede-palmos de faixa na testa'), // Inchworm
  c(1, 'puxasaco', 'Puxa-saco', 'Pois não', 'Quando outro tira 6 no movimento principal, ando 2 antes dele.', 'mordomo corcunda sorridente com bandeja'), // Lackey
  c(1, 'perereca', 'Perereca', 'Pula-pula', 'Ao andar, não conto as casas ocupadas por outros.', 'perereca saltadora'), // Leaptoad
  c(1, 'pernas', 'Pernas', 'Trote', 'Posso não rolar e andar 5.', 'par de pernas enormes de corredor, sem tronco'), // Legs
  c(1, 'azarado', 'Azarado', 'Coitadinho', 'No começo da vez, se estiver sozinho em último, ganho 1 ponto.', 'rapaz triste e simpático com curativo'), // Lovable Loser
  c(1, 'bocarra', 'Bocarra', 'Nhac', 'Quando paro numa casa com exatamente 1 corredor, ele é eliminado.', 'planta carnívora de boca enorme'), // M.O.U.T.H.
  c(1, 'magico', 'Mágico', 'Puf', 'Posso rerrolar meu movimento principal até 2 vezes; vale sempre o último.', 'mágico de cartola e varinha'), // Magician
  c(1, 'vidente', 'Mentor do Mal', 'Eu sabia', 'No começo do meu 1º turno, aposto quem vence. Se acertar, a corrida acaba e fico em 2º.', 'vilão em cadeira giratória acariciando um peixe'), // Mastermind
  c(1, 'festeiro', 'Bicho Festeiro', 'Magnetismo', 'No começo da vez, todos andam 1 na minha direção. Cada um na minha casa me dá +1.', 'urso de chapéu de festa e língua de sogra'), // Party Animal
  c(1, 'foguete', 'Cientista', 'Cabum', 'Depois de rolar, posso andar o dobro; se fizer, tropeço ao terminar.', 'cientista de mochila-foguete'), // Rocket Scientist
  c(1, 'romantica', 'Romântica', 'Ai, o amor', 'Quando alguém para numa casa com exatamente 1 outro, ando 2.', 'moça suspirando com flores e corações'), // Romantic
  c(1, 'xereta', 'Xereta', 'Licencinha', 'Quando o poder de outro acontece, ando 1.', 'guaxinim espiando de patinete'), // Scoocher
  c(1, 'pedra', 'Rola-Pedra', 'Sobe e desce', 'Começo a corrida com 4 pontos. Ao tirar 6, volto à largada em vez de andar e perco 1 ponto.', 'homem empurrando uma pedra redonda'), // Sisyphus
  c(1, 'marujo', 'Marujo', 'Lobo do mar', 'Quando alguém tira 1 no movimento principal, eu jogo em seguida.', 'marinheiro velho de cachimbo'), // Skipper
  c(1, 'fiscal', 'Fiscal', 'Na verdade...', 'Os outros só cruzam a chegada com o número exato.', 'fiscal chato com prancheta'), // Stickler
  c(1, 'remora', 'Rêmora', 'Grudei', 'Quando alguém começa um movimento na minha casa, posso ir junto.', 'peixe rêmora com ventosa'), // Suckerfish
  c(1, 'vela', 'Vela', 'Cheguei junto', 'No começo da vez, posso teleportar para uma casa com exatamente 2 corredores.', 'terceiro elemento segurando uma vela acesa'), // Third Wheel
  c(1, 'gemeo', 'Gêmeo', 'Em dobro', 'Antes da corrida, escolho um vencedor de corrida anterior e uso o poder dele.', 'criança com um gêmeo-sombra'), // Twin

  c(2, 'lobisboca', 'Mordido', 'Uivo', 'Se eu tirar 1 ou 2, viro o Lobisboca até o fim: elimino quem eu ultrapassar.', 'rapaz com mordida no braço virando lobo'), // Bite Mark
  c(2, 'trapalhao', 'Cão Trapalhão', 'Trapalhada', 'Em último, triplico o dado; senão, ando para trás.', 'cachorro desajeitado tropeçando'), // Blunderdog
  c(2, 'trapaceiro', 'Gatuno', 'Mão leve', 'Em vez de rolar, escolho o número em segredo. Se o jogador à direita adivinhar, não ando.', 'guepardo trapaceiro escondendo um dado'), // Cheatah
  c(2, 'critico', 'Crítico', 'Refaça', 'Posso fazer quem está à minha frente rerrolar o movimento principal, 1 vez por turno.', 'crítico de boina e monóculo'), // Critic
  c(2, 'diva', 'Diva', 'Que drama', 'No começo da vez: se estou em último, troco de casa com o líder; senão, com o último.', 'cantora de ópera dramática com boá'), // Diva
  c(2, 'sosia', 'Sósia', 'Fingiu', 'Quem chegar em 1º é eliminado no lugar, e eu ganho o poder dele.', 'fantasma metamorfo com máscara'), // Doppelgängster
  c(2, 'preguicoso', 'Gosmildo', 'Devagarinho', '-1 no movimento principal. No fim, ganho 3 pontos se não passei da 2ª curva.', 'preguiça sonolenta de pijama'), // Gloth
  c(2, 'javali', 'Cavaleiro Javali', 'Na garupa', 'Começo montado num javali (+2 no movimento principal). Quem parar onde o javali está fica com ele.', 'cavaleiro pequeno montado num javali'), // Hog Knight
  c(2, 'sapo', 'Sapo Mola', 'Boing', 'Se eu terminar a vez 1 casa atrás de alguém, jogo de novo.', 'sapo sobre uma mola'), // Hopfrog
  c(2, 'hotel', 'Hotel', 'Monopólio', 'Quem parar na minha casa me paga 1 ponto; se não puder, tropeça.', 'predinho de hotel com pernas e boné de porteiro'), // Hotel
  c(2, 'icaro', 'Ícaro', 'Voo arriscado', '+3 no movimento principal. Se eu tirar 6, sou eliminado.', 'jovem com asas de cera derretendo'), // Icarus
  c(2, 'reizinho', 'Rei Rasteiro', 'Rasteira real', 'No começo da vez, posso derrubar o líder.', 'rei baixinho esticando o cetro'), // Kingtripper
  c(2, 'lula', 'Lulão', 'Vem cá', '1 vez por corrida, no começo da vez, teleporto todos para a minha casa e derrubo.', 'polvo gigante com tentáculos esticados'), // Kraken
  c(2, 'sabotador', 'Sabotador', 'Au revoir', 'Quando outro tira 3 no movimento principal, ele anda para trás.', 'gambá sabotador de boina com chave inglesa'), // Le Saboteur
  c(2, 'arcano', 'Atleta Arcano', 'Flexomancia', '1: ando 7. 2: o último vem até mim. 3: vou até alguém e o derrubo. 4: ando 4 e jogo de novo. 5: o líder volta 5. 6: ando 6 e derrubo quem ultrapassar.', 'fisiculturista de faixa com aura mágica'), // Magical Athlete
  c(2, 'toupeira', 'Toupeira', 'Túnel', 'Sem ninguém a até 1 casa de mim, posso andar 6 em vez de rolar.', 'toupeira de capacete com lanterna'), // Mole
  c(2, 'dadao', 'Seu Dadinho', 'Mais!', 'Rolo 6 dados e escolho um número repetido (sem repetidos, não ando).', 'senhor com os bolsos cheios de dados'), // Mr. Dice Guy
  c(2, 'mingau', 'Mingau', 'Engole tudo', 'Ao tirar 1 ou 2, compro um corredor e ganho o poder dele até o fim da corrida.', 'bolha rosa que absorve objetos'), // Mush
  c(2, 'rival', 'Rival', 'Rixa', 'Quando outro rola o movimento principal, posso rolar também; se der igual, ando esse valor.', 'rival de cabelo espetado e braços cruzados'), // Nemesis
  c(2, 'herdeiro', 'Herdeiro', 'Podre de rico', 'Começo a corrida na 1ª curva.', 'playboy mimado de carrinho de luxo'), // Nepo Baby
  c(2, 'vazio', '<Vazio>', 'Anulado', 'Quem está à minha frente tem -1 no movimento principal e não tem poder.', 'silhueta vazia com estática de falha'), // <NULL>
  c(2, 'passador', 'Ultrapassador', 'Escalada', '+1 no movimento principal para cada corredor à minha frente.', 'esqueleto ciclista'), // Overtaker
  c(2, 'estraga', 'Estraga-Festa', 'Olha o barulho', 'Todo 6 tem de ser rerrolado; quando é, ando 1.', 'vizinho de roupão reclamando'), // Party Pooper
  c(2, 'pinguim', 'Pinguim', 'De barriga', 'Quando me ultrapassam, caio. Caído, em vez de perder o movimento, ando o dobro do dado.', 'pinguim deslizando de barriga'), // Penguin
  c(2, 'repetente', 'Repetente', 'De novo', 'Depois da minha primeira corrida, corro como extra em todas as outras.', 'estudante grandalhão numa carteira pequena'), // Re-Runner
  c(2, 'exibido', 'Exibido', 'Olha só!', 'Posso continuar rolando e somando; se sair igual ou menor, não ando.', 'skatista exibido fazendo manobra'), // Show-Off
  c(2, 'alma', 'Alma Gêmea', 'Chama gêmea', 'Antes da corrida, escolho um rival. No começo da vez, a até 5 casas, teleporto até ele.', 'alma-penada romântica com fio vermelho'), // Soulmate
  c(2, 'demonio', 'Diabo Veloz', 'A mil', '+1 no movimento principal por ponto meu. Se começar a vez 4+ casas à frente, sou eliminado.', 'diabinho vermelho de capacete de piloto'), // Speed Demon
  c(2, 'chorao', 'Estraga-Prazer', 'Não valeu', 'Se todos estiverem 5+ casas à frente no começo da minha vez, a corrida é anulada e ganho 3.', 'criança emburrada levando a bola embora'), // Spoilsport
  c(2, 'padrasto', 'Padrasto', 'Vai, campeão', 'Quem está à minha esquerda ganha +2. Se vencer, ganho 3 pontos.', 'padrasto animado com churrasqueira e boné'), // Stepdad
  c(2, 'pelado', 'Corredor de Toalha', 'Olha eu', 'Ao ultrapassar alguém no movimento principal, ganho 1 ponto.', 'corredor enrolado numa toalha correndo eufórico'), // Streaker
  c(2, 'galante', 'Galã', 'De cair o queixo', 'Quem está a até 1 casa de mim tira 1 em qualquer rolagem.', 'galã de topete brilhante piscando'), // Stunner
  c(2, 'rabo', 'Carrapato', 'Na cola', 'No começo da vez, posso teleportar para a casa atrás do próximo à frente.', 'esquilo agarrado numa cauda'), // Tail
  c(2, 'mangueira', 'Mangueira', 'Lava-jato', 'No fim da vez, rolo um dado e derrubo quem estiver até essa distância à frente.', 'mangueira de jardim serpenteando com olhos'), // The Hose
  c(2, 'trocador', 'Troca-Bolsa', 'Marsupial', 'Ao terminar a vez a até 1 casa de alguém, posso trocar quem controla cada corredor.', 'canguru com bolsa cheia de cartas'), // Switcharoo
  c(2, 'dubla', 'Dublê', 'Método', 'Antes da corrida, copio o poder de um corredor adversário.', 'ator com figurino genérico estudando roteiro'), // Understudy
];

export const porId: Record<string, Corredor> = Object.fromEntries(CORREDORES.map((x) => [x.id, x]));

export interface Reviravolta { id: string; nome: string; texto: string }
const r = (id: string, nome: string, texto: string): Reviravolta => ({ id, nome, texto });

export const REVIRAVOLTAS: Reviravolta[] = [
  r('laboratorio', 'Vazou do laboratório!', 'O Lobisboca entra na largada e anda depois de cada turno. Quem ele ultrapassar é eliminado.'),
  r('caos', 'A torcida quer caos!', 'Compre 2 reviravoltas e faça as duas, em ordem.'),
  r('insetos', 'Praga na chegada!', 'Quem parar numa das 2 últimas casas volta 5.'),
  r('espelho', 'Mundo espelhado!', 'A corrida inverte o sentido.'),
  r('esteira', 'Esteira ligada!', 'Todos vão para 1 casa depois da largada e ganham +3 no movimento principal.'),
  r('fonte', 'Proibido correr na fonte!', 'Quem andar 6+ no movimento principal é eliminado em vez de andar.'),
  r('varinhas', 'Varinhas amaldiçoadas!', 'Depois de cada turno, quem jogou rola um dado e pula essa quantidade de jogadores.'),
  r('pinhata', 'A pinhata furou!', 'Um ponto em cada casa vazia depois da 1ª curva. Quem parar, pega.'),
  r('sorte', 'O acaso acabou!', 'Cada um rola um dado: é isso que tira em tudo até o fim da corrida.'),
  r('diabrete', 'Pisou no diabrete!', 'Quem ativou é eliminado, mas corre como extra na próxima corrida.'),
  r('frango', 'Frango assado na pista!', 'Quem está em último anda 7.'),
  r('final', 'Final de temporada!', '1º e 2º disputam um contra um, da 2ª curva, valendo os dois troféus.'),
  r('feira', 'Feira de trocas!', 'Todos compram um corredor novo e podem trocar pelo atual.'),
];

export type PistaId = 'reta' | 'selvagem' | 'giro' | 'redemoinho';
export interface Casa { estrela?: boolean; tropeco?: boolean; seta?: number; redemoinho?: number }
export interface Pista {
  id: PistaId;
  nome: string;
  /** Índice da chegada: a largada é 0; quem alcança `fim` cruzou. */
  fim: number;
  curva1: number;
  curva2: number;
  /** Passar desta casa para a seguinte compra a reviravolta. */
  reviravolta?: number;
  casas: Record<number, Casa>;
}

const par = (a: number, b: number): Record<number, Casa> => ({ [a]: { redemoinho: b }, [b]: { redemoinho: a } });

// Fontes e o que é suposto: docs/olimpiada.md.
export const PISTAS: Record<PistaId, Pista> = {
  reta: { id: 'reta', nome: 'Volta Mansa', fim: 30, curva1: 12, curva2: 15, casas: {} },
  selvagem: {
    id: 'selvagem', nome: 'Mato Bravo', fim: 30, curva1: 12, curva2: 15,
    casas: {
      1: { estrela: true }, 5: { tropeco: true }, 7: { seta: 3 }, 11: { seta: 1 }, 13: { estrela: true },
      16: { seta: -4 }, 17: { tropeco: true }, 23: { seta: 2 }, 24: { seta: -2 }, 26: { tropeco: true },
    },
  },
  giro: { id: 'giro', nome: 'Rodopio', fim: 30, curva1: 12, curva2: 15, reviravolta: 13, casas: { ...par(5, 9), ...par(18, 21), ...par(25, 27) } },
  redemoinho: {
    id: 'redemoinho', nome: 'Redemoinho', fim: 30, curva1: 12, curva2: 15,
    casas: { ...par(4, 6), ...par(8, 12), ...par(11, 15), ...par(17, 22), ...par(20, 23), ...par(24, 28) },
  },
};

/** Fichas de 1º e 2º de cada corrida. O manual só dá a 1ª (3 e 1); as demais são supostas. */
export const TROFEUS: [number, number][] = [[3, 1], [4, 2], [5, 2], [6, 3]];
