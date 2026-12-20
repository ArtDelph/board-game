/** Resumo de "como jogar" de cada jogo (mostrado antes de comecar). Chave = meta.id. */
export interface Ajuda { objetivo: string; passos: string[]; dicas: string[] }

export const ajuda: Record<string, Ajuda> = {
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
};
