/** O que cada carta do Saboteur faz: usado na mesa (ao tocar na carta) e no "Como jogar". Sem regra nenhuma aqui. */
export interface Texto { t: string; dica: string }

export const PAPEL_TXT: Record<string, Texto> = {
  o: { t: 'Minerador', dica: 'Quer abrir um caminho do início até o ouro.' },
  s: { t: 'Saboteiro', dica: 'Ganha se as cartas acabarem sem ninguém chegar ao ouro. Atrapalhe sem dar na vista.' },
  az: { t: 'Minerador azul', dica: 'Quer chegar ao ouro por um caminho sem porta verde.' },
  vd: { t: 'Minerador verde', dica: 'Quer chegar ao ouro por um caminho sem porta azul.' },
  chefe: { t: 'Chefe', dica: 'Ganha sempre que o ouro é alcançado, por qualquer equipe, mas leva 1 pepita a menos.' },
  aprov: { t: 'Especulador', dica: 'Ganha com quem vencer, mineradores ou saboteiros, mas leva 2 pepitas a menos.' },
  geo: { t: 'Geólogo', dica: 'Não liga para o ouro: ganha 1 pepita por cristal no mapa. Com 2 geólogos, eles dividem.' },
};

export const CAMINHO_TXT: Record<string, Texto> = {
  aberto: { t: 'Túnel aberto', dica: 'Todas as saídas da carta se ligam. Dá para continuar o caminho por qualquer uma.' },
  beco: { t: 'Sem saída', dica: 'O caminho termina aqui: as saídas não se ligam no meio da carta. Bom para saboteiros.' },
  separado: { t: 'Túneis separados', dica: 'Há mais de um túnel na carta e eles não se encontram: quem entra por um não passa para o outro.' },
  az: { t: 'Porta azul', dica: 'Só a equipe azul passa. Para a equipe verde, o caminho fica bloqueado aqui.' },
  vd: { t: 'Porta verde', dica: 'Só a equipe verde passa. Para a equipe azul, o caminho fica bloqueado aqui.' },
  escada: { t: 'Escada', dica: 'Está sempre ligada ao início e às outras escadas. Encosta em qualquer carta do mapa em que encaixe, menos ao lado das cartas de destino.' },
};
export const CRISTAL_TXT: Texto = { t: 'Cristal', dica: 'Tem cristal: vale 1 pepita para os geólogos se estiver no mapa no fim da rodada.' };

export const ACAO_TXT: Record<string, Texto> = {
  quebrar: { t: 'Quebrar ferramenta', dica: 'Quebra a picareta, a lanterna ou o carrinho de outro jogador. Com algo quebrado, ele não coloca caminhos.' },
  consertar: { t: 'Consertar ferramenta', dica: 'Conserta a ferramenta do desenho, sua ou de outro jogador. Se a carta mostra duas, conserta só uma delas.' },
  desaba: { t: 'Desabamento', dica: 'Tira do mapa uma carta de caminho à sua escolha, menos o início e os destinos.' },
  mapa: { t: 'Mapa', dica: 'Espie uma das 3 cartas de destino. Só você vê se é ouro ou carvão.' },
  preso: { t: 'Preso!', dica: 'Prende outro jogador: enquanto estiver preso, ele não coloca caminhos. Se a rodada acabar assim, não ganha pepitas nem rouba.' },
  livre: { t: 'Livre!', dica: 'Solta um jogador preso, você ou outro.' },
  roubo: { t: 'Roubo', dica: 'Fica na sua frente. No fim da rodada, você rouba 1 pepita de alguém, se não estiver preso.' },
  maosfora: { t: 'Mãos fora', dica: 'Tira a carta de Roubo da frente de um jogador.' },
  trocar: { t: 'Trocar mão', dica: 'Troca todas as suas cartas com as de outro jogador. Ele ainda compra 1 carta.' },
  inspecao: { t: 'Inspeção', dica: 'Olhe em segredo o papel de outro jogador.' },
  chapeus: { t: 'Trocar chapéus', dica: 'Um jogador, você ou outro, troca de papel por um que sobrou. Ninguém mais vê o papel novo.' },
};
