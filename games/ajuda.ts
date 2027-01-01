/** Resumo de "como jogar" de cada jogo (mostrado antes de comecar). Chave = meta.id. */
export interface Ajuda { objetivo: string; passos: string[]; dicas: string[] }
import { ajuda as ajudaTruco } from './truco/ajuda';
import { ajudaBuraco } from './buraco/ajuda';
import { ajudaSueca } from './sueca/ajuda';
import { ajudaCacheta } from './cacheta/ajuda';
import { ajudaPoquer } from './poquer/ajuda';
import { ajudaCopas } from './copas/ajuda';
import { ajudaMauMau } from './maumau/ajuda';
import { ajudaLivre } from './livre/ajuda';
import { ajudaBlackjack } from './blackjack/ajuda';
import { ajudaEscopa } from './escopa/ajuda';
import { ajudaFodinha } from './fodinha/ajuda';
import { ajudaPife } from './pife/ajuda';
import { ajudaTrucoMineiro } from './trucomineiro/ajuda';
import { ajudaLoveLetter } from './loveletter/ajuda';
import { ajudaVitrine } from './vitrine/ajuda';
import { ajudaViraVira } from './viravira/ajuda';
import { ajudaMonumentos } from './monumentos/ajuda';
import { ajudaImobiliaria } from './imobiliaria/ajuda';
import { ajudaMochilao } from './mochilao/ajuda';
import { ajudaImpostor } from './impostor/ajuda';
import { ajudaResistance } from './resistance/ajuda';
import { ajudaMasmorra } from './masmorra/ajuda';
import { ajudaStop } from './stop/ajuda';
import { ajudaDizAi } from './dizai/ajuda';
import { ajudaBalaio } from './balaio/ajuda';
import { ajudaFlip7 } from './flip7/ajuda';
import { ajudaNimmt } from './nimmt/ajuda';
import { ajudaQuatro } from './quatro/ajuda';
import { ajudaUltima } from './ultima/ajuda';
import { ajudaGrampo } from './grampo/ajuda';
import { ajudaTermometro } from './termometro/ajuda';
import { ajudaLetreiro } from './letreiro/ajuda';
import { ajudaNaMedida } from './namedida/ajuda';
import { ajudaXepa } from './xepa/ajuda';
import { ajudaBeiraRio } from './beirario/ajuda';
import { ajudaVaral } from './varal/ajuda';
import { ajudaPistaUnica } from './pistaunica/ajuda';
import { ajudaFileira } from './fileira/ajuda';
import { ajudaPavio } from './pavio/ajuda';
import { ajudaPasso } from './passo/ajuda';
import { ajudaZiquizira } from './ziquizira/ajuda';
import { ajudaMeio } from './meio/ajuda';
import { ajudaTierUp } from './tierup/ajuda';
import { ajudaCruzamento } from './cruzamento/ajuda';
import { ajudaQuemSera as ajudaQuem } from './quemsera/ajuda';
import { ajudaQuintal as ajudaQuintal } from './quintal/ajuda';
import { ajudaDuvido as ajudaDuvido } from './duvido/ajuda';
import { ajudaElo } from './elo/ajuda';
import { ajudaRabisco } from './rabisco/ajuda';
import { ajudaDetetive } from './detetive/ajuda';
import { ajudaLobisomem } from './lobisomem/ajuda';
import { ajudaIgarape } from './igarape/ajuda';
import { ajudaViacao } from './viacao/ajuda';
import { ajudaArraial } from './arraial/ajuda';
import { ajudaQuitutes } from './quitutes/ajuda';
import { ajudaEncantados } from './encantados/ajuda';
import { ajudaBarracao } from './barracao/ajuda';
import { ajudaAbissal } from './abissal/ajuda';
import { ajudaAceiro } from './aceiro/ajuda';
import { ajudaLadrilheiro } from './ladrilheiro/ajuda';
import { ajudaAzulDuelo } from './azulduelo/ajuda';
import { ajudaNovecaudas } from './novecaudas/ajuda';
import { ajudaDuelo } from './duelo/ajuda';
import { ajudaDracula } from './dracula/ajuda';
import { ajudaJaipur } from './jaipur/ajuda';
import { ajudaBangDuel } from './bangduel/ajuda';
import { ajudaOlimpiada } from './olimpiada/ajuda';
import { ajudaCripta } from './cripta/ajuda';
import { ajudaSkyteam } from './skyteam/ajuda';
import { ajudaHarmonies } from './harmonies/ajuda';
import { ajudaCoroaSal } from './coroasal/ajuda';
import { ajudaWildVenture } from './wildventure/ajuda';
import { ajudaBang } from './bang/ajuda';
import { ajudaSesmaria } from './catan/ajuda';
import { ajudaWingspan } from './wingspan/ajuda';
import { ajudaFlamecraft } from './flamecraft/ajuda';
import { ajudaBombbusters } from './bombbusters/ajuda';
import { ajudaRoot } from './root/ajuda';
import { ajudaFlamecraftduals } from './flamecraftduals/ajuda';

export const ajuda: Record<string, Ajuda> = {
  truco: ajudaTruco,
  loveletter: ajudaLoveLetter,
  vitrine: ajudaVitrine,
  viravira: ajudaViraVira,
  monumentos: ajudaMonumentos,
  imobiliaria: ajudaImobiliaria,
  mochilao: ajudaMochilao,
  impostor: ajudaImpostor,
  resistance: ajudaResistance,
  masmorra: ajudaMasmorra,
  stop: ajudaStop,
  dizai: ajudaDizAi,
  balaio: ajudaBalaio,
  flip7: ajudaFlip7,
  nimmt: ajudaNimmt,
  quatro: ajudaQuatro,
  ultima: ajudaUltima,
  grampo: ajudaGrampo,
  termometro: ajudaTermometro,
  letreiro: ajudaLetreiro,
  namedida: ajudaNaMedida,
  xepa: ajudaXepa,
  beirario: ajudaBeiraRio,
  varal: ajudaVaral,
  pistaunica: ajudaPistaUnica,
  fileira: ajudaFileira,
  pavio: ajudaPavio,
  passo: ajudaPasso,
  ziquizira: ajudaZiquizira,
  meio: ajudaMeio,
  cruzamento: ajudaCruzamento,
  tierup: ajudaTierUp,
  quemsera: ajudaQuem,
  quintal: ajudaQuintal,
  duvido: ajudaDuvido,
  elo: ajudaElo,
  rabisco: ajudaRabisco,
  detetive: ajudaDetetive,
  lobisomem: ajudaLobisomem,
  buraco: ajudaBuraco,
  sueca: ajudaSueca,
  poquer: ajudaPoquer,
  copas: ajudaCopas,
  maumau: ajudaMauMau,
  livre: ajudaLivre,
  escopa: ajudaEscopa,
  fodinha: ajudaFodinha,
  pife: ajudaPife,
  trucomineiro: ajudaTrucoMineiro,
  blackjack: ajudaBlackjack,
  cacheta: ajudaCacheta,
  igarape: ajudaIgarape,
  viacao: ajudaViacao,
  arraial: ajudaArraial,
  quitutes: ajudaQuitutes,
  encantados: ajudaEncantados,
  barracao: ajudaBarracao,
  abissal: ajudaAbissal,
  aceiro: ajudaAceiro,
  ladrilheiro: ajudaLadrilheiro,
  azulduelo: ajudaAzulDuelo,
  novecaudas: ajudaNovecaudas,
  duelo: ajudaDuelo,
  dracula: ajudaDracula,
  jaipur: ajudaJaipur,
  bangduel: ajudaBangDuel,
  olimpiada: ajudaOlimpiada,
  cripta: ajudaCripta,
  skyteam: ajudaSkyteam,
  harmonies: ajudaHarmonies,
  coroasal: ajudaCoroaSal,
  wildventure: ajudaWildVenture,
  'bang': ajudaBang,
  'catan': ajudaSesmaria,
  'wingspan': ajudaWingspan,
  'flamecraft': ajudaFlamecraft,
  'bombbusters': ajudaBombbusters,
  'root': ajudaRoot,
  'flamecraftduals': ajudaFlamecraftduals,
  coup: {
    objetivo: 'Seja o último jogador com influência (cartas viradas para baixo). Blefar é permitido!',
    passos: [
      'Cada jogador começa com 2 cartas de personagem ocultas e 2 moedas.',
      'No seu turno, faça UMA ação: Renda (+1), Ajuda externa (+2), Golpe (7 moedas, alvo perde uma carta) ou a ação de um personagem.',
      'Duque: pega 3 moedas e bloqueia Ajuda externa. Assassino: paga 3 para eliminar uma carta. Capitão: rouba 2 moedas. Embaixador: troca cartas. Condessa: bloqueia o Assassino.',
      'Você pode declarar qualquer personagem, tendo a carta ou não. Qualquer jogador pode contestar.',
      'Contestação: se quem agiu mostra a carta, o contestador perde uma influência; se não tem, quem agiu a perde.',
      'Com 10 ou mais moedas, o Golpe é obrigatório.',
      'Opcional: ao criar a sala, dá para jogar com o Inquisidor, o Bufão ou o Benfeitor no lugar do Embaixador, e com o Burocrata ou o Burguês no lugar do Duque (tema Funbox). Variantes: A Reforma (religiões, Asilo, Conversão e Corrupção), A Inquisição (marcador e Subverter) e Desordem Ineficaz.',
    ],
    dicas: ['Blefar com moderação: ser pego custa uma carta.', 'Acompanhe quais personagens os outros já revelaram.'],
  },
  xadrez: {
    objetivo: 'Dar xeque-mate: atacar o rei adversário de modo que ele não tenha como escapar.',
    passos: [
      'Brancas começam e as jogadas alternam, uma peça por vez.',
      'Peão avança 1 casa (2 na primeira vez) e captura na diagonal. Torre anda em linha reta, bispo na diagonal, dama nos dois, cavalo em L, rei 1 casa.',
      'Roque: rei e torre movem juntos, se nenhum dos dois se moveu e não há peças nem xeque no caminho.',
      'Peão que chega à última fileira é promovido (dama, torre, bispo ou cavalo). Também vale a captura en passant.',
      'Você não pode deixar o próprio rei em xeque. Empate por afogamento, repetição ou falta de material.',
    ],
    dicas: ['Controle o centro e desenvolva as peças cedo.', 'Proteja o rei com o roque.'],
  },
  dama: {
    objetivo: 'Capturar todas as peças do adversário ou deixá-lo sem jogadas.',
    passos: [
      'Peças andam 1 casa na diagonal, só nas casas escuras. Brancas começam e sobem; pretas descem.',
      'Captura é obrigatória, para frente e para trás, pulando a peça adversária para a casa vazia logo atrás.',
      'Lei da maioria: se houver várias capturas possíveis, você deve escolher a sequência que captura mais peças.',
      'Peça que chega à última fileira vira dama. A dama é voadora: anda quantas casas quiser na diagonal e captura de longe.',
      'Empate se passarem muitas jogadas sem captura nem avanço.',
    ],
    dicas: ['Mantenha as peças unidas para não serem capturadas.', 'Force o adversário a capturar para abrir uma sequência sua.'],
  },
  dixit: {
    objetivo: 'Marcar mais pontos. Todos serão narrador duas vezes; vence quem somar mais ao final.',
    passos: [
      'Cada um recebe 6 cartas ilustradas. O narrador escolhe uma e diz uma pista (palavra, frase, som…).',
      'Os outros escolhem, de suas mãos, a carta que melhor combina com a pista. Todas são embaralhadas e reveladas.',
      'Cada um (menos o narrador) vota na carta que acha ser a do narrador. Não dá para votar na própria.',
      'Se todos ou ninguém acertarem, o narrador faz 0 e os demais ganham 2. Senão, narrador e quem acertou ganham 3.',
      'Cada voto recebido na sua carta (sem ser narrador) vale +1 ponto.',
    ],
    dicas: ['Pistas nem óbvias demais, nem obscuras demais.', 'Dá para jogar com 3 a 6 pessoas.'],
  },
  skull: {
    objetivo: 'Ser o primeiro a vencer 2 desafios, ou o último jogador com discos.',
    passos: [
      'Cada um tem 4 discos: 3 rosas e 1 caveira. Todos começam colocando 1 disco virado para baixo.',
      'Na sua vez, coloque mais um disco na sua pilha ou faça uma aposta: quantas rosas você consegue revelar (no total das pilhas).',
      'Os outros podem aumentar a aposta ou passar. Quem fica por último é o desafiante.',
      'O desafiante revela primeiro todos os seus próprios discos, depois os do topo das pilhas que escolher.',
      'Achou só rosas até a aposta: ganha 1 ponto. Achou uma caveira: perde um disco (aleatório se for de outro; à escolha se for a sua).',
    ],
    dicas: ['Blefe: ponha a caveira por baixo ou por cima conforme o adversário.', 'Quem fica sem discos é eliminado.'],
  },
  saboteur: {
    objetivo: 'Mineradores: abrir um caminho até o ouro. Saboteiros: impedir. 3 rodadas; vence quem juntar mais ouro.',
    passos: [
      'No início da rodada você recebe em segredo um papel: minerador ou saboteiro.',
      'Na sua vez, jogue UMA carta (ou descarte uma) e compre outra.',
      'Caminho: coloque no mapa ligado ao início, com as passagens combinando com as vizinhas. Pode girar 180°.',
      'Ferramenta quebrada (picareta, lanterna, carrinho) em alguém: essa pessoa não pode colocar caminho até consertar.',
      'Desabamento remove um caminho (menos o início). Mapa mostra uma das 3 cartas de destino em segredo.',
      'Se o ouro for alcançado, os mineradores dividem as pepitas. Se acabarem as cartas, os saboteiros ganham.',
      'Opcional: Saboteur 2 (até 12 jogadores). Papéis: mineradores azul e verde (cada equipe quer o ouro por um caminho sem porta da outra cor), Chefe (vence com qualquer equipe, 1 pepita a menos), Especulador (vence com as equipes ou com os saboteiros, 2 a menos), Geólogo (1 pepita por cristal no mapa) e saboteiros.',
      'Caminhos novos: portas azul/verde, escadas (sempre ligadas ao início), ponte e curva dupla (dois caminhos separados na mesma carta) e túneis com cristais. Cartas novas: Preso!, Livre!, Roubo, Mãos fora, Trocar mão, Inspeção e Trocar chapéus. Pode passar descartando 1 a 3 cartas, ou descartar 2 para remover um efeito sobre você.',
    ],
    dicas: ['Não revele seu papel: blefe e acuse.', 'Um saboteiro pode ajudar de vez em quando para ganhar confiança.'],
  },
  unstable: {
    objetivo: 'Unstable Unicorns: ter 7 Criaturas no seu estábulo (6 com 6 a 8 jogadores). Se o baralho acabar, vence quem tiver mais.',
    passos: [
      'Cada um escolhe um Filhote do Berçário para o estábulo e recebe 5 cartas.',
      'Turno: efeitos de início (cartas do estábulo), compre 1 carta e faça UMA ação: jogar uma carta ou comprar mais 1.',
      'Criaturas (Comuns e Mágicas) entram no seu estábulo; Magias têm efeito único; Melhorias e Maldições vão para qualquer estábulo.',
      'Quando alguém joga uma carta, os outros podem responder com Contravento para cancelá-la (e um Contravento pode ser respondido por outro). A Tempestade não pode ser respondida.',
      'No fim do turno, descarte até ficar com 7 cartas na mão.',
      'Opcional: pacotes Eclipse (catástrofes), Dragões (Criaturas Dragão e filhotes extras), Ofícios (profissões) e Festa Proibida (humor adulto de bar) se misturam ao baralho.',
      'Modos: Clássico (normal); Controle (mão de 7, limite 6, 6 Contraventos a mais, meta +1); Caos (compra 2, 2 ações por turno, meta -1 e um Evento do Bosque novo a cada rodada, mostrado no topo da mesa).',
    ],
    dicas: ['Guarde Contraventos para a Criatura que daria a vitória a alguém.', 'Filhotes destruídos voltam ao Berçário.'],
  },
  'exploding-kittens': {
    objetivo: 'Ser o último jogador vivo: quem compra um Exploding Kitten sem Defuse explode.',
    passos: [
      'Cada um começa com 1 Defuse e 7 cartas. O baralho leva (jogadores - 1) Exploding Kittens.',
      'Na sua vez, jogue quantas cartas quiser e termine comprando 1 carta do baralho.',
      'Exploding Kitten: com Defuse você descarta e recoloca o Kitten, em segredo, onde quiser no baralho. Sem Defuse, está fora.',
      'Attack: termine sem comprar e o próximo faz 2 turnos (acumula). Skip: termina o turno sem comprar. See the Future: veja as 3 do topo.',
      'Nope cancela a ação de outro jogador a qualquer momento (e pode ser anulado por outro Nope).',
      'Par de gatos iguais rouba uma carta aleatória; trinca nomeia uma carta. Feral Cat vale como qualquer gato.',
      'Na criação da sala escolha o baralho (Original, NSFW, Cat Burglar, Party Pack, Recipes, Good vs Evil, Zombie, 2-Player) e as expansões (Imploding, Streaking, Barking). Tower of Power, Armageddon, Godcat e Devilcat ficam de fora.',
    ],
    dicas: ['Guarde o Defuse e o Nope para o fim.', 'Sinta o baralho: See the Future diz quando é seguro comprar.'],
  },
  ito: {
    objetivo: 'Cooperativo: todos juntos colocam as cartas numéricas (1 a 100) em ordem crescente, sem dizer os números.',
    passos: [
      'Cada jogador recebe em segredo um número de 1 a 100. Vira-se a carta do topo: o número dela indica a área da folha de temas, e o grupo escolhe 1 dos 5 temas.',
      'O tema tem uma escala (1 = pouco, 100 = muito). Dê uma dica relacionada ao tema que represente o seu número. Não vale falar números, valores ou quantidades.',
      'Posicionem as cartas na linha, do menor para o maior, conversando entre vocês. Cada um só move as próprias cartas. Quando todos marcarem Pronto, as cartas são reveladas.',
      'Virem uma a uma, da menor posição para a maior. Se todas estiverem em ordem crescente, vitória; se alguma for menor que a anterior, derrota.',
      'Modo desafiador: a cada vitória seguida, mais um jogador recebe duas cartas (precisa de duas dicas). A derrota zera a sequência. Quando todos têm 2 cartas, começa o Modo Extremo: entra uma carta nova por vitória e ninguém vê de quem é cada carta na linha (nem as dicas escritas), então digam as dicas em voz alta e lembrem quem jogou o quê.',
    ],
    dicas: ['Combinem a escala do tema antes: o que seria 1, 50 e 100.', 'A dica vale pela comparação, não pelo exato.'],
  },
  'unstable-oficial': {
    objetivo: 'Unstable Unicorns (cartas oficiais, em inglês): ter 7 Unicórnios no seu estábulo (6 com 6 a 8 jogadores). Se o baralho acabar, vence quem tiver mais.',
    passos: [
      'Cada um escolhe um Baby Unicorn do Berçário (Nursery) e recebe 5 cartas.',
      'Início do turno: use os efeitos de início das cartas do seu estábulo.',
      'Compra: compre 1 carta. Ação: jogue UMA carta ou compre mais 1.',
      'Unicórnios entram no seu estábulo; Magic tem efeito único; Upgrade e Downgrade vão para qualquer estábulo.',
      'Quando alguém joga uma carta, os outros podem responder com Neigh para cancelá-la; Super Neigh não pode ser respondido.',
      'Fim do turno: descarte até ficar com 7 cartas na mão.',
      'Na criação da sala escolha os pacotes de expansão (o Base sempre entra).',
    ],
    dicas: ['Passe o mouse ou toque numa carta para ver o texto grande.', 'Guarde um Neigh para o Unicórnio que daria a vitória a alguém.'],
  },
  'unstable-solo': {
    objetivo: 'Modo solo: DESTRUA os Unicórnios Básicos do Campo de Caça e evite destruir os 8 Nitridos escondidos. Vence com 24+ pontos.',
    passos: [
      'O Campo de Caça tem 30 cartas viradas para baixo (22 Básicos e 8 Nitridos) em 5 fileiras de 6.',
      'Turno: efeitos de início da Câmara, depois REVELE (olhe uma carta) ou DESTRUA uma carta, depois compre 1 Unicórnio Mágico.',
      'Instantâneas valem na hora e vão ao Descarte; Câmaras ficam na Câmara de Efeito (só uma por vez).',
      'O jogo acaba quando o baralho acaba. Cemitério: +1 por Básico, -2 por Nitrido. Campo: -1 por Básico, +2 por Nitrido.',
      'Regra opcional: devolva 4 Básicos do Cemitério ao Campo para descartar a Câmara atual.',
    ],
    dicas: ['Destrua cedo: no começo a chance de acertar um Nitrido é menor.', 'Não jogue conservador demais; o baralho acaba em 30 compras.'],
  },
};
