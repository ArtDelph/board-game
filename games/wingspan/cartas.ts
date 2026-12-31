// Catálogo: aves de todos os pacotes ligados e textos (próprios) dos poderes.
import { AVES_BASE } from './aves';
import { AVES_AMERICAS } from './aves-americas';
import { AVES_ASIA } from './aves-asia';
import { AVES_EUROPA } from './aves-europa';
import { AVES_OCEANIA } from './aves-oceania';
import { NOME_COMIDA, NOME_HAB, NOME_NINHO } from './tipos';
import type { Ave, Comida, Hab, Ninho, Opcoes } from './tipos';

export const TODAS: Ave[] = [...AVES_BASE, ...AVES_EUROPA, ...AVES_OCEANIA, ...AVES_ASIA, ...AVES_AMERICAS];
const INDICE = new Map(TODAS.map((a) => [a.id, a]));
export const ave = (id: string): Ave => INDICE.get(id)!;

export const baralhoDe = (cfg: Opcoes) => TODAS.filter((a) => a.pacote === 'base' || cfg[a.pacote]).map((a) => a.id);

export const partesPoder = (poder: string) => {
  const [quando, tipo, ...args] = poder.split(':');
  return { quando, tipo, args };
};

export const ehCacador = (a: Ave) => /:caca(Dado|Todos)?:/.test(a.poder);
export const ehBando = (a: Ave) => /:(tuck|descTuck|compraJunta)/i.test(a.poder);

const c = (x: string) => NOME_COMIDA[x as Comida];
const h = (x: string) => NOME_HAB[x as Hab];
const n = (x: string) => NOME_NINHO[x as Ninho];
const ninhoDe = (x: string) => (x === 'e' ? 'ninho estrela' : `ninho ${n(x)} (ou estrela)`);

export function textoPoder(a: Ave): string {
  if (!a.poder) return '';
  const { quando, tipo, args: [x, y] } = partesPoder(a.poder);
  const prefixo = { m: 'Ativada', b: 'Ao entrar', p: 'Ao pagar', r: 'Entre turnos', f: 'Fim de rodada', j: 'Fim de jogo' }[quando];
  const corpo: Record<string, () => string> = {
    sup: () => `pegue ${y} ${c(x)} da reserva.`,
    com: () => `pegue 1 ${c(x)} do comedouro, se houver.`,
    cacheSup: () => `guarde nesta ave 1 ${c(x)} da reserva.`,
    cacheCom: () => `pegue 1 ${c(x)} do comedouro, se houver; você pode guardá-lo nesta ave.`,
    todosSup: () => `cada jogador pega 1 ${c(x)} da reserva.`,
    todosCom: () => 'cada jogador pega 1 dado do comedouro, começando por quem você escolher.',
    menosFlor: () => 'quem tiver menos aves na floresta pega 1 dado do comedouro.',
    menosAgua: () => 'quem tiver menos aves no alagado compra 1 carta.',
    ovoComida: () => `descarte 1 ovo de outra ave sua para pegar ${x} alimentos quaisquer da reserva.`,
    ovoCartas: () => 'descarte 1 ovo de outra ave sua para comprar 2 cartas.',
    troca: () => 'troque 1 alimento seu por outro da reserva.',
    ovo: () => 'ponha 1 ovo em qualquer ave sua.',
    ovoAqui: () => 'ponha 1 ovo nesta ave.',
    ovoNinho: () => `cada jogador põe 1 ovo em uma ave de ${ninhoDe(x)}; você pode pôr 1 a mais em outra.`,
    compra: () => 'compre 1 carta.',
    compraDesc: () => 'compre 2 cartas; no fim do turno descarte 1 da mão.',
    todosCompram: () => 'cada jogador compra 1 carta do baralho.',
    distribui: () => 'abra uma carta por jogador e mais uma; cada um escolhe na ordem e a que sobrar é sua.',
    tuckMao: () => `junte 1 carta da mão sob esta ave e então ${x === 'compra' ? 'compre 1 carta' : x === 'ovo' ? 'ponha 1 ovo nesta ave' : `pegue 1 ${c(y)} da reserva`}.`,
    tuckPaga: () => `pague 1 ${c(x)} para juntar 2 cartas do baralho sob esta ave.`,
    caca: () => `revele uma carta: se a envergadura for menor que ${x} cm, junte-a sob esta ave.`,
    cacaDado: () => `role os dados fora do comedouro: se sair ${c(x)}, guarde 1 nesta ave.`,
    repete: () => 'repita o poder ativado de outra ave desta fileira.',
    muda: () => 'se for a ave mais à direita da fileira, pode mudar de habitat.',
    ganha: () => `pegue ${y} ${c(x)} da reserva.`,
    tudo: () => `pegue todo ${c(x)} que estiver no comedouro.`,
    ovoCada: () => `ponha 1 ovo em cada ave sua de ${ninhoDe(x)}.`,
    bonus: () => 'compre 2 cartas de bônus e fique com 1.',
    compra3: () => 'olhe 3 cartas do baralho e fique com 1.',
    outra: () => `jogue mais uma ave no(a) ${h(x)}, pagando o custo.`,
    bandeja: () => `compre as ${x} cartas abertas.`,
    joga: () => `quando outro jogador puser uma ave no(a) ${h(x)}, pegue 1 ${c(y)} da reserva.`,
    ovos: () => `quando outro jogador pôr ovos (ação), ponha 1 ovo em outra ave sua de ${ninhoDe(x)}.`,
    predador: () => 'quando o caçador de outro jogador tiver sucesso, pegue 1 dado do comedouro.',
    comida: () => `quando outro jogador pegar ${c(x)} na ação de alimento, guarde 1 ${c(x)} da reserva nesta ave.`,
  };
  Object.assign(corpo, {
    descTuck: () => `descarte até ${x} alimentos; para cada um, junte 1 carta do baralho sob esta ave.`,
    tuckVarios: () => `junte 1 carta da mão sob até ${x} aves desta fileira; se juntar, compre 1.`,
    tuckAte: () => `junte até ${x} cartas da mão sob esta ave e compre a mesma quantidade.`,
    acoes: () => `escolha um jogador; para cada ação dele em "${h(x)}" na rodada, ${x === 'c' ? 'ponha 1 ovo nesta ave' : 'junte 1 carta do baralho sob esta ave'}.`,
    roubar: () => `tire 1 ${c(x)} de outro jogador; essa pessoa pega 1 dado do comedouro.`,
    reiniciaCom: () => `role o comedouro todo e pegue 1 ${c(x)}, se sair.`,
    reiniciaTudo: () => `role o comedouro todo e pegue todo ${c(x)} que sair.`,
    cacaTodos: () => `role os dados de fora: guarde nesta ave 1 ${c(x)} para cada um que sair.`,
    compraVazias: () => 'compre 1 carta por vaga livre desta fileira e fique com 1.',
    compraJunta: () => 'compre 2 cartas: uma vai sob esta ave, a outra para a mão.',
    bonusDado: () => 'compre 2 bônus, fique com 1 e pegue 1 dado.',
    bonusOvo: () => 'compre 2 bônus, fique com 1 e ponha 1 ovo.',
    maisAve: () => 'se você fez as 4 ações nesta rodada, jogue mais uma ave pagando o custo.',
    ovoFileira: () => 'ponha 1 ovo em cada ave desta fileira.',
    ovoPorPar: () => `ponha 1 ovo nesta ave para cada 2 ovos no(a) ${h(x)}.`,
    tuckFileira: () => 'para cada ave desta fileira, junte 1 carta do baralho sob esta.',
    guardaAte: () => `guarde nesta ave até ${y} ${c(x)} da sua reserva.`,
    bonus4: () => 'compre 4 bônus e fique com 1.',
    ovoColuna: () => 'ponha 1 ovo em cada outra ave desta coluna.',
    grupoNinho: () => `no maior grupo de aves vizinhas de ${ninhoDe(x)}, ponha 1 ovo em cada uma.`,
    cartas: () => `cada ${c(x)} do custo pode ser pago com 1 carta da mão, que vai para baixo desta ave.`,
    sobre: () => 'pode entrar por cima de outra ave sua, sem pagar nada; a coberta vira carta sob ela.',
    dupla: () => 'ocupa 2 vagas da fileira e paga o menor custo de ovos.',
    dobro: () => 'conta por duas nas metas de rodada que contam aves.',
    tuck: () => `quando outro jogador juntar carta sob uma ave, junte 1 ${x === 'mao' ? 'da mão' : 'do baralho'} sob esta.`,
  });
  return `${prefixo}: ${corpo[tipo]()}`;
}
