// Automa (solo). As regras seguem o manual; o baralho de 10 cartas e os valores-base das metas são próprios
// (nas cartas oficiais eles são desenhos que não deu para conferir).
import { anota, encherBandeja, puxar, rolar, todasIguais, todasVagas } from './apoio';
import type { Ctx } from './apoio';
import { ave } from './cartas';
import { BONUS, bonus, ligado } from './objetivos';
import { HABS } from './tipos';
import type { Automa, Estado } from './tipos';

/** c compra · j joga ave · o:N ovos · d:faces comida · r poderes entre turnos · + põe cubo · - tira cubo. */
export interface CartaAutoma { rodadas: [string, string, string, string]; sai?: 1 | 2 | 3 }

export const CARTAS_AUTOMA: CartaAutoma[] = [
  { rodadas: ['c d:ifspr', 'j', 'j r', 'j o:2'] },
  { rodadas: ['o:2', 'c o:2', 'o:3 +', 'o:4'] },
  { rodadas: ['j', 'o:2 +', 'j d:ripsf', 'j +'] },
  { rodadas: ['d:sifrp', 'j d:fpsir', 'o:2 r', 'o:3 r'] },
  { rodadas: ['o:1 r', 'd:prisf +', 'j', 'c o:3'] },
  { rodadas: ['+', 'o:3', 'j +', 'o:3 +'] },
  { rodadas: ['c', '- o:2', '- j', '- o:4'] },
  { rodadas: ['j r', 'j', 'c o:2', 'j d:srfip'], sai: 1 },
  { rodadas: ['o:2 d:frpis', 'c r', 'o:3', 'j'], sai: 2 },
  { rodadas: ['c', '+ d:isrpf', 'c +', 'c d:pfrsi'], sai: 3 },
];

export const PONTOS_VIRADA = [3, 4, 5];
const FAIXA = [[2, 3], [3, 4], [4, 5]];

/** Quantidade mínima do Automa em cada meta, por rodada (valores próprios). */
export function baseMeta(id: string, rodada: number): number {
  if (id === 'semmeta') return 0;
  if (id.startsWith('aves-') || id.startsWith('ninho-')) return [1, 1, 2, 3][rodada];
  if (id === 'aves') return [2, 4, 6, 8][rodada];
  if (id === 'trios') return [0, 1, 1, 2][rodada];
  return [1, 2, 4, 5][rodada];
}

export function quantidadeAutoma(a: Automa, idMeta: string, rodada: number) {
  const q = idMeta === 'semmeta' ? 0 : baseMeta(idMeta, rodada) + a.cubosMeta;
  return idMeta.startsWith('aves-') ? Math.min(5, q) : q;
}

export function criarAutoma(ctx: Ctx, dificuldade: 0 | 1 | 2): Automa {
  const { r } = ctx;
  const opcoes = ['pontos', ...BONUS.filter((b) => b.serve && ligado(b, ctx.G.cfg)).map((b) => b.id)];
  return {
    dificuldade, baralho: r.Shuffle(CARTAS_AUTOMA.map((_, i) => i)), descarte: [], abertas: [], viradas: 0, ovos: 0,
    bonus: r.Shuffle(opcoes)[0], cubosMeta: 0, metas: [], cubos: 0,
    // Oceania: começa com 3/4/5 néctares gastos em cada fileira, conforme a dificuldade
    ...(ctx.G.cfg.oceania ? { gasto: { f: 3 + dificuldade, c: 3 + dificuldade, a: 3 + dificuldade } } : {}),
  };
}

export function textoBonusAutoma(a: Automa) {
  if (a.bonus === 'pontos') return `Aves de ${FAIXA[a.dificuldade].join(' ou ')} pontos`;
  return bonus(a.bonus).nome;
}

function viraDoBaralho(ctx: Ctx) {
  const c = puxar(ctx);
  if (c) { ctx.G.descarte.push(c); ctx.G.automa!.viradas++; }
}

function jogaAve(ctx: Ctx) {
  const { G } = ctx;
  const a = G.automa!;
  const pontos = a.bonus === 'pontos';
  const serve = (id: string) => (pontos ? FAIXA[a.dificuldade].includes(ave(id).pontos) : bonus(a.bonus).serve!(ave(id)));
  const servem = G.bandeja.filter(serve);
  if (!servem.length) return viraDoBaralho(ctx);
  // Com o bônus de pontos ele fica com até 2, a de menor valor primeiro; nos outros, só a de maior valor.
  const ficam = [...servem].sort((x, y) => (pontos ? ave(x).pontos - ave(y).pontos : ave(y).pontos - ave(x).pontos)).slice(0, pontos ? 2 : 1);
  a.abertas.push(...ficam);
  G.descarte.push(...servem.filter((c) => !ficam.includes(c)));
  G.bandeja = G.bandeja.filter((c) => !servem.includes(c));
}

export function acaoAutoma(ctx: Ctx, carta: CartaAutoma) {
  const { G } = ctx;
  const a = G.automa!;
  for (const passo of carta.rodadas[G.rodada].split(' ')) {
    const [tipo, arg] = passo.split(':');
    if (tipo === 'c') { G.descarte.push(...G.bandeja.splice(0)); viraDoBaralho(ctx); }
    else if (tipo === 'j') jogaAve(ctx);
    else if (tipo === 'o') a.ovos += +arg;
    else if (tipo === 'd') {
      if (todasIguais(G)) rolar(ctx);
      // Oceania: onde a chave mostra semente ou fruta, ele leva a face com néctar
      const chave = G.cfg.oceania ? arg.replace('s', 'x').replace('f', 'y') : arg;
      const face = chave.split('').find((f) => G.comedouro.includes(f)) ?? 'm';
      const n = G.comedouro.filter((d) => d === face).length;
      G.comedouro = G.comedouro.filter((d) => d !== face);
      G.fora.push(...Array(n).fill(face));
      if (!G.comedouro.length) rolar(ctx);
    } else if (tipo === 'r') ativarRosas(G);
    else if (tipo === '+') a.cubosMeta++;
    else if (tipo === '-') a.cubosMeta = Math.max(0, a.cubosMeta - 1);
  }
}

/** O Automa manda ativar todos os poderes "entre turnos" do jogador. */
function ativarRosas(G: Estado) {
  for (const p of G.ordem) {
    for (const v of todasVagas(G.jogadores[p])) {
      if (ave(v.ave).poder.startsWith('r:') && !G.jogadores[p].rosaUsada.includes(v.ave)) G.fila.unshift({ t: 'rosa', p, ave: v.ave });
    }
  }
}

export function turnoAutoma(ctx: Ctx) {
  const { G } = ctx;
  const a = G.automa!;
  const i = a.baralho.pop();
  if (i === undefined) return;
  a.descarte.push(i);
  a.cubos--;
  acaoAutoma(ctx, CARTAS_AUTOMA[i]);
  encherBandeja(ctx);
  anota(G, 'O Rival fez seu turno.');
}

/**
 * Oceania, fim de rodada: 2 vezes, vira uma carta; os cubos das seções 1, 2 e 3 alinham com floresta,
 * campo e alagado (+ põe 1 néctar gasto, - tira 1). A 4ª seção não conta.
 */
export function ajustarNectar(G: Ctx['G'], r: Ctx['r']) {
  const a = G.automa!;
  if (!a.gasto) return;
  for (let k = 0; k < 2; k++) {
    if (!a.baralho.length) a.baralho = r.Shuffle(a.descarte.splice(0));
    const i = a.baralho.pop();
    if (i === undefined) return;
    a.descarte.push(i);
    HABS.forEach((h, n) => {
      const passos = CARTAS_AUTOMA[i].rodadas[n].split(' ');
      if (passos.includes('+')) a.gasto![h]++;
      if (passos.includes('-')) a.gasto![h] = Math.max(0, a.gasto![h] - 1);
    });
  }
}

export function fimRodadaAutoma({ G, r }: Ctx) {
  const a = G.automa!;
  ajustarNectar(G, r);
  const resto = [...a.baralho, ...a.descarte].filter((i) => CARTAS_AUTOMA[i].sai !== G.rodada + 1);
  a.baralho = r.Shuffle(resto);
  a.descarte = [];
  a.cubosMeta = 0;
}

/** O Rival não ganha nada dos poderes alheios; no desempate tem sempre 2 alimentos (manual do Automa, p. 4). */
export function placarAutoma(a: Automa) {
  const aves = a.abertas.reduce((s, c) => s + ave(c).pontos, 0) + a.viradas * PONTOS_VIRADA[a.dificuldade];
  return { aves, ovos: a.ovos, sobra: 2 };
}
