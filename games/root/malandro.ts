// Malandro (Lei 9).
import { MISSOES, type Item } from './cartas';
import { AJUDAS, PERSONAGENS, PV_RELACAO, type Faccao } from './tabuleiro';
import { CARTA, comprar, construcoesETokens, enlacada, indignar, limparClareira, naipeDe, pidDe, pontuar, registrar, removerGuerreiros, removerPeca, serve, temPecas, tirarDaMao, type J, type Estado, type ItemMochila, type Local, mapaDe, florestasVizinhas, vizinhas, alcancaveis, pelaBalsa, usarBalsa } from './estado';
import { iniciarBatalha } from './combate';

export const TIPOS_DE_ITEM: Item[] = ['bota', 'tocha', 'espada', 'besta', 'martelo', 'bule', 'moedas', 'bolsa'];
const nova = (tipo: Item): ItemMochila => ({ tipo, virado: false, danificado: false });
export const clareiraDoMalandro = (G: Estado) => (G.local && 'clareira' in G.local ? G.local.clareira : null);

export function preparar({ G, rnd }: J, personagem: string, floresta: number) {
  if (!PERSONAGENS[personagem] || !mapaDe(G).florestas[floresta]) return false;
  G.personagem = personagem;
  G.local = { floresta };
  G.mochila = PERSONAGENS[personagem].map(nova);
  G.baralhoMissoes = rnd.Shuffle(MISSOES.map((m) => m.imagem));
  G.missoes = G.baralhoMissoes.splice(0, 3);
  for (const p of G.ordem) {
    const f = G.jogadores[p].faccao;
    if (f !== 'malandro') G.relacoes[f] = 0;
  }
  return true;
}

/** Itens virados para cima e inteiros que ficam na trilha (chá, moedas e bolsa; máx. 3). */
export const naTrilha = (G: Estado, tipo: 'bule' | 'moedas' | 'bolsa') =>
  Math.min(3, G.mochila.filter((i) => i.tipo === tipo && !i.virado && !i.danificado && !i.coagido).length);

const pronto = (G: Estado, tipo?: Item) => G.mochila.find((i) => (!tipo || i.tipo === tipo) && !i.virado && !i.danificado);
function esgotar(G: Estado, tipo: Item, n = 1) {
  const itens = G.mochila.filter((i) => i.tipo === tipo && !i.virado && !i.danificado).slice(0, n);
  if (itens.length < n) return false;
  itens.forEach((i) => (i.virado = true));
  return true;
}

export const quantosRenova = (G: Estado) => Math.min(G.mochila.filter((i) => i.virado).length, 3 + 2 * naTrilha(G, 'bule'));

export function renovar(G: Estado, indices: number[]) {
  if (G.turno.renovou || !Array.isArray(indices) || new Set(indices).size !== quantosRenova(G) || indices.length !== quantosRenova(G)) return false;
  if (!indices.every((i) => G.mochila[i]?.virado)) return false;
  indices.forEach((i) => (G.mochila[i].virado = false));
  G.turno.renovou = true;
  return true;
}

export const temHostil = (G: Estado, i: number) =>
  Object.entries(G.clareiras[i].guerreiros).some(([f, n]) => (n ?? 0) > 0 && G.relacoes[f as Faccao] === 'hostil');

export function destinos(G: Estado, slip: boolean): Local[] {
  // Terra Arrasada: ninguém volta à clareira queimada.
  if (G.local && 'clareira' in G.local && enlacada(G, G.local.clareira, 'malandro')) return [];
  return vizinhanca(G, slip).filter((d) => !('clareira' in d) || d.clareira !== G.queimada);
}
function vizinhanca(G: Estado, slip: boolean): Local[] {
  const l = G.local!;
  if ('floresta' in l) {
    const perto = mapaDe(G).florestas[l.floresta].map((clareira) => ({ clareira }));
    return slip ? [...perto, ...florestasVizinhas(G, l.floresta).map((floresta) => ({ floresta }))] : perto;
  }
  const perto = (slip ? vizinhas(G, l.clareira) : alcancaveis(G, 'malandro', l.clareira)).map((clareira) => ({ clareira }));
  const matas = mapaDe(G).florestas.flatMap((f, floresta) => (f.includes(l.clareira) ? [{ floresta }] : []));
  return slip ? [...perto, ...matas] : perto;
}
const igual = (a: Local, b: Local) => JSON.stringify(a) === JSON.stringify(b);

export function deslizar(G: Estado, para: Local) {
  if (G.turno.deslizou || !destinos(G, true).some((d) => igual(d, para))) return false;
  G.local = para;
  G.turno.deslizou = true;
  return true;
}

/** `gratis`: movimento concedido por carta (ainda paga a bota extra em clareira hostil). */
export function mover(j: J, para: number, aliado?: { faccao: Faccao; n: number }, gratis = false) {
  const { G } = j;
  if (!destinos(G, false).some((d) => 'clareira' in d && d.clareira === para)) return false;
  const de = clareiraDoMalandro(G);
  if (aliado) {
    const ok = de !== null && G.relacoes[aliado.faccao] === 3 && Number.isInteger(aliado.n) && aliado.n > 0 &&
      (G.clareiras[de].guerreiros[aliado.faccao] ?? 0) >= aliado.n;
    if (!ok) return false;
  }
  const hostil = temHostil(G, para) || (!!aliado && G.relacoes[aliado.faccao] === 'hostil');
  const botas = (gratis ? 0 : 1) + (hostil ? 1 : 0);
  if (botas && !esgotar(G, 'bota', botas)) return false;
  if (de !== null && !vizinhas(G, de).includes(para) && pelaBalsa(G, 'malandro', de).includes(para)) {
    usarBalsa(j, 'malandro', para);
    if (aliado) comprar(j, pidDe(G, aliado.faccao)!, 1);
  }
  G.local = { clareira: para };
  registrar(G, `Malandro foi para ${para}`);
  if (aliado) {
    G.clareiras[de!].guerreiros[aliado.faccao]! -= aliado.n;
    G.clareiras[para].guerreiros[aliado.faccao] = (G.clareiras[para].guerreiros[aliado.faccao] ?? 0) + aliado.n;
    // Quem move os guerreiros para a simpatia paga a Indignação.
    if (G.clareiras[para].simpatia && aliado.faccao !== 'alianca') indignar(j, 'malandro', para);
  }
  return true;
}

export const pagarBatalha = (G: Estado) => esgotar(G, 'espada');

export function explorar({ G }: J, pid: string) {
  const i = clareiraDoMalandro(G);
  if (i === null || !G.ruinas[i]?.length || !esgotar(G, 'tocha')) return false;
  G.mochila.push(nova(G.ruinas[i].pop()!));
  pontuar(G, pid, 1);
  if (!G.ruinas[i].length) G.clareiras[i].ruina = false;
  return true;
}

export function ajudar(j: J, pid: string, alvo: string, item: number, carta: number, tomar?: Item) {
  const { G } = j;
  const i = clareiraDoMalandro(G);
  const outro = G.jogadores[alvo];
  const usado = G.mochila[item];
  if (i === null || !outro || alvo === pid || !usado || usado.virado || usado.danificado) return false;
  const f = outro.faccao;
  if (!temPecas(G, i, f) || !G.jogadores[pid].mao.includes(carta) || !serve(carta, naipeDe(G, i))) return false;
  if (tomar !== undefined && !outro.itens.includes(tomar)) return false;
  usado.virado = true;
  tirarDaMao(G, pid, carta);
  outro.mao.push(carta);
  if (tomar !== undefined) {
    outro.itens.splice(outro.itens.indexOf(tomar), 1);
    G.mochila.push(nova(tomar));
  }
  const nivel = G.relacoes[f];
  if (nivel === 3) pontuar(G, pid, 2);
  else if (typeof nivel === 'number') {
    const feitas = (G.turno.ajudas[f] ?? 0) + 1;
    if (feitas >= AJUDAS[nivel]) {
      G.relacoes[f] = nivel + 1;
      G.turno.ajudas[f] = 0;
      pontuar(G, pid, PV_RELACAO[nivel]);
    } else G.turno.ajudas[f] = feitas;
  }
  registrar(G, `Malandro ajudou ${f}`);
  return true;
}

/** Carcereiro: depois da ação que usou a coação, o "item" some e custa 1 PV. */
export function cobrarCoacao(G: Estado, pid: string) {
  const k = G.mochila.findIndex((i) => i.coagido && i.virado);
  if (k < 0) return;
  G.mochila.splice(k, 1);
  pontuar(G, pid, -1);
  registrar(G, 'Carcereiro perdeu 1 ponto pela coação');
}

export function cumprirMissao(j: J, pid: string, imagem: number, premio: 'pontos' | 'cartas', coringa?: number, improviso?: number[]) {
  const { G } = j;
  const i = clareiraDoMalandro(G);
  const k = G.missoes.indexOf(imagem);
  const m = MISSOES.find((x) => x.imagem === imagem);
  if (i === null || k < 0 || !m || m.naipe !== naipeDe(G, i) || (premio !== 'pontos' && premio !== 'cartas')) return false;
  const [a, b] = m.itens;
  const livres = (t: Item) => G.mochila.filter((x) => x.tipo === t && !x.virado && !x.danificado).length;
  const trapaca = improviso?.length === 2;
  if (trapaca) {
    // Trapaceiro: dois itens quaisquer, uma vez por turno.
    const dois = improviso.map((x) => G.mochila[x]);
    if (G.personagem !== 'trapaceiro' || G.turno.trapaceou || improviso[0] === improviso[1] || dois.some((x) => !x || x.virado || x.danificado)) return false;
    dois.forEach((x) => (x.virado = true));
    G.turno.trapaceou = true;
  } else if (coringa === undefined) {
    if (a === b ? livres(a) < 2 : !livres(a) || !livres(b)) return false;
    esgotar(G, a);
    esgotar(G, b);
  } else {
    // Improviso do Aventureiro: o coringa faz o papel de um dos dois e fica danificado.
    const x = G.mochila[coringa];
    if (G.personagem !== 'aventureiro' || G.turno.improvisou || !x || x.virado || x.danificado) return false;
    const outro = (t: Item) => G.mochila.find((y) => y !== x && y.tipo === t && !y.virado && !y.danificado);
    const resto = outro(a) ?? outro(b);
    if (!resto) return false;
    resto.virado = true;
    x.virado = x.danificado = true;
    G.turno.improvisou = true;
  }
  G.missoes.splice(k, 1);
  G.missoesFeitas.push(imagem);
  if (premio === 'cartas') comprar(j, pid, 2);
  else pontuar(G, pid, G.missoesFeitas.filter((n) => MISSOES.find((x) => x.imagem === n)!.naipe === m.naipe).length);
  // A missão da trapaça pontua desta vez, mas não fica: volta ao baralho depois da nova missão.
  if (trapaca) G.missoesFeitas.pop();
  const nova3 = G.baralhoMissoes.pop();
  if (nova3 !== undefined) G.missoes.push(nova3);
  if (trapaca) G.baralhoMissoes = j.rnd.Shuffle([...G.baralhoMissoes, imagem]);
  registrar(G, `Missão cumprida: ${m.nome}`);
  return true;
}

export function golpe(j: J, alvo: string, peca?: string) {
  const { G } = j;
  const i = clareiraDoMalandro(G);
  const f = G.jogadores[alvo]?.faccao;
  if (i === null || !f || f === 'malandro' || !temPecas(G, i, f) || !pronto(G, 'besta')) return false;
  const temGuerreiro = (G.clareiras[i].guerreiros[f] ?? 0) > 0;
  const escolhida = construcoesETokens(G, i, f).find((p) => p === peca);
  if (!temGuerreiro && !escolhida) return false;
  esgotar(G, 'besta');
  if (temGuerreiro) removerGuerreiros(j, i, f, 1, { por: 'malandro' });
  else removerPeca(j, i, escolhida!, { por: 'malandro' });
  return true;
}

export function consertar(G: Estado, item: number) {
  const alvo = G.mochila[item];
  if (!alvo?.danificado || !esgotar(G, 'martelo')) return false;
  alvo.danificado = false;
  return true;
}

export function especial(j: J, pid: string, args: { alvo?: string; carta?: number; itens?: number[]; local?: Local; item?: number; tomar?: Item }) {
  const { G } = j;
  const i = clareiraDoMalandro(G);
  if (G.personagem === 'gladiador') {
    // Duelo: não pede tocha e não gera hostilidade.
    const item = G.mochila[args.item!];
    const f = args.alvo ? G.jogadores[args.alvo]?.faccao : undefined;
    if (i === null || !item || item.virado || item.danificado || item.coagido || !f || f === 'malandro' || !(G.clareiras[i].guerreiros[f] ?? 0)) return false;
    item.virado = item.danificado = true;
    removerGuerreiros(j, i, f, 1, { por: 'malandro', semHostilidade: true });
    comprar(j, pid, 1);
  } else if (G.personagem === 'carcereiro') {
    const tipo = args.tomar;
    if (i === null || G.turno.coagiu || !tipo || !TIPOS_DE_ITEM.includes(tipo) ||
      !G.jogadores[pid].mao.includes(args.carta!) || !serve(args.carta!, naipeDe(G, i))) return false;
    tirarDaMao(G, pid, args.carta!);
    G.descarte.push(args.carta!);
    G.mochila.push({ ...nova(tipo), coagido: true });
    G.turno.coagiu = true;
  } else if (!pronto(G, 'tocha')) return false;
  else if (G.personagem === 'ladrao') {
    const outro = args.alvo && args.alvo !== pid ? G.jogadores[args.alvo] : null;
    if (i === null || !outro?.mao.length || !temPecas(G, i, outro.faccao)) return false;
    esgotar(G, 'tocha');
    const [c] = outro.mao.splice(j.rnd.Die(outro.mao.length) - 1, 1);
    G.jogadores[pid].mao.push(c);
  } else if (G.personagem === 'funileiro') {
    const k = G.descarte.indexOf(args.carta!);
    if (i === null || k < 0 || !serve(args.carta!, naipeDe(G, i)) || CARTA[args.carta!].tipo === 'dominio') return false;
    esgotar(G, 'tocha');
    G.descarte.splice(k, 1);
    G.jogadores[pid].mao.push(args.carta!);
  } else if (G.personagem === 'gaviao') {
    const para = args.local && 'clareira' in args.local ? args.local.clareira : null;
    if (para === null || !G.clareiras[para] || para === i || para === G.queimada || (i !== null && enlacada(G, i, 'malandro'))) return false;
    esgotar(G, 'tocha');
    G.local = { clareira: para };
  } else if (G.personagem === 'patife') {
    if (i === null || G.queimada !== null) return false;
    // A tocha fica na clareira: sai da mochila de vez.
    G.mochila.splice(G.mochila.indexOf(pronto(G, 'tocha')!), 1);
    limparClareira(j, i, 'malandro');
    G.queimada = i;
  } else if (G.personagem === 'andarilho') {
    const itens = args.itens ?? [];
    if (!itens.length || itens.length > 3 || new Set(itens).size !== itens.length || !itens.every((x) => G.mochila[x]?.danificado)) return false;
    esgotar(G, 'tocha');
    itens.forEach((x) => (G.mochila[x].danificado = false));
    G.fase = 'noite';
    G.turno.agiu = false;
  } else return false;
  registrar(G, 'Malandro usou a ação especial');
  return true;
}

/** Vagante: força uma batalha na clareira dele (pode incluir a si mesmo). */
export function instigar(j: J, atacante: string, defensor: string) {
  const { G } = j;
  const i = clareiraDoMalandro(G);
  const a = G.jogadores[atacante]?.faccao;
  const d = G.jogadores[defensor]?.faccao;
  if (i === null || !a || !d || !pronto(G, 'tocha') || !iniciarBatalha(j, a, d, i)) return false;
  G.batalha!.instigada = true;
  esgotar(G, 'tocha');
  registrar(G, `Malandro instigou ${a} contra ${d}`);
  return true;
}

export const limiteDeItens = (G: Estado) => 6 + 2 * naTrilha(G, 'bolsa');
/** Itens da mochila e da caixa de danificados (os das trilhas não contam). */
export const carregados = (G: Estado) => G.mochila.filter((i) => !i.coagido).length - naTrilha(G, 'bule') - naTrilha(G, 'moedas') - naTrilha(G, 'bolsa');

export function descansar(G: Estado) {
  if (G.local && 'floresta' in G.local) {
    for (const i of G.mochila) if (i.danificado) { i.danificado = false; i.virado = false; }
  }
}
