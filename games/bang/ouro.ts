// Gold Rush: pepitas, equipamentos (marrom = na hora; preto = fica) e os poderes que mexem com ouro.
// Precos e efeitos: faces oficiais das cartas + manual e FAQ (docs/bang.md).
import { tipoDe, type Carta, type Efeito } from './cartas';
import {
  alcance, aPartirDe, curar, distancia, doMonte, comprar, empilhar, ev, imune, itemValido, log, naipe, nomeCarta, resolver,
  sorte, tem, tiroEm, tirarDaMao, descartar, temCarta, viradasNaSorte, vivos, type BangState, type C, type Poder, type Uso,
} from './motor';

export interface Equip { nome: string; preco: number; cor: 'marrom' | 'preto'; qtd: number; texto: string }
export const EQUIPS: Record<string, Equip> = {
  botinas: { nome: 'Botinas', preco: 3, cor: 'preto', qtd: 1, texto: 'Cada vida perdida (menos a última): compre 1 carta.' }, // Boots
  garrafa: { nome: 'Garrafa', preco: 2, cor: 'marrom', qtd: 3, texto: 'Vale como Surrupio, Cerveja ou Tiro.' }, // Bottle
  cachimbo: { nome: 'Cachimbo da Paz', preco: 3, cor: 'preto', qtd: 1, texto: 'Cartas de ouros dos outros não afetam você.' }, // Calumet
  bateia: { nome: 'Bateia', preco: 3, cor: 'preto', qtd: 1, texto: 'Pague 1 pepita para comprar 1 carta (até 2x por turno).' }, // Gold Pan
  corrida: { nome: 'Corrida do Ouro', preco: 5, cor: 'marrom', qtd: 1, texto: 'Seu turno acaba: recupere toda a vida e jogue outro turno.' }, // Gold Rush
  cartucheira: { nome: 'Cartucheira', preco: 2, cor: 'preto', qtd: 1, texto: 'Pode guardar até 8 cartas na mão.' }, // Gun Belt
  ferradura: { nome: 'Ferradura', preco: 2, cor: 'preto', qtd: 1, texto: 'Na sorte, vire uma carta a mais e escolha.' }, // Horseshoe
  amuleto: { nome: 'Amuleto', preco: 3, cor: 'preto', qtd: 1, texto: 'Cada vida perdida (menos a última): pegue 1 pepita.' }, // Lucky Charm
  comparsa: { nome: 'Comparsa', preco: 2, cor: 'marrom', qtd: 3, texto: 'Vale como Armazém, Duelo ou Despejo.' }, // Pardner
  picareta: { nome: 'Picareta', preco: 4, cor: 'preto', qtd: 1, texto: 'Compre 1 carta a mais na fase de compra.' }, // Pickaxe
  rum: { nome: 'Rum', preco: 3, cor: 'marrom', qtd: 2, texto: 'Sorte com 4 cartas: 1 vida por naipe diferente.' }, // Rhum
  alforje: { nome: 'Alforje', preco: 3, cor: 'preto', qtd: 1, texto: 'Pague 2 pepitas para recuperar 1 vida.' }, // Rucksack
  trago: { nome: 'Trago', preco: 1, cor: 'marrom', qtd: 3, texto: 'Alguém (ou você) recupera 1 vida.' }, // Shot
  ferrovia: { nome: 'Ferrovia', preco: 4, cor: 'marrom', qtd: 1, texto: 'Compre 4 cartas.' }, // Union Pacific
  procurado: { nome: 'Procura-se', preco: 2, cor: 'preto', qtd: 3, texto: 'Ponha em alguém: quem eliminar essa pessoa compra 2 e leva 1 pepita.' }, // Wanted
};
export const tipoEq = (e: string) => e.split('.')[1];
export const todosEquips = () => Object.entries(EQUIPS).flatMap(([id, e]) => Array.from({ length: e.qtd }, (_, i) => `eq.${id}.${i}`));

export const temEq = (G: BangState, p: string, tipo: string) => !!G.jog[p].equip?.some((e) => tipoEq(e) === tipo);

export function ganhar(G: BangState, p: string, n: number) { if (G.ouro) G.ouro[p] += n; }

/** Completa a vitrine com 3; sem monte, o descarte e embaralhado. */
export function repor(C: C) {
  const { G } = C;
  while (G.mercado.length < 3) {
    if (!G.equipMonte.length) {
      if (!G.equipDescarte.length) return;
      G.equipMonte = C.random.Shuffle(G.equipDescarte);
      G.equipDescarte = [];
    }
    G.mercado.push(G.equipMonte.pop()!);
  }
}

/** Preco para `p` (Bela Luzia: 1 a menos, uma vez por turno). */
export const preco = (G: BangState, p: string, e: string) => Math.max(0, EQUIPS[tipoEq(e)].preco - (tem(G, p, 'luzia') && !G.usos.luzia ? 1 : 0));

export type Como = 'tiro' | 'cerveja' | 'surrupio' | 'armazem' | 'duelo' | 'despejo';
const EFEITO: Record<Como, Efeito> = {
  tiro: { faz: 'tiro', alvo: 'alcance' }, cerveja: { faz: 'cerveja' }, surrupio: { faz: 'pegar', alvo: 'dist1' },
  armazem: { faz: 'armazem' }, duelo: { faz: 'duelo', alvo: 'um' }, despejo: { faz: 'largar', alvo: 'um' },
};
export const OPCOES_EQ: Record<string, Como[]> = { garrafa: ['surrupio', 'cerveja', 'tiro'], comparsa: ['armazem', 'duelo', 'despejo'] };

/** Alvos de um equipamento (ou do modo escolhido); null = sem alvo. */
export function alvosEq(G: BangState, p: string, tipo: string, como?: Como): string[] | null {
  const outros = vivos(G).filter((q) => q !== p);
  if (tipo === 'trago') return vivos(G).filter((q) => G.jog[q].vida < G.jog[q].max);
  if (tipo === 'procurado') return vivos(G).filter((q) => !temEq(G, q, 'procurado'));
  switch (como) {
    case 'tiro': return outros.filter((q) => distancia(G, p, q) <= alcance(G, p));
    case 'surrupio': return outros.filter((q) => temCarta(G, q) && distancia(G, p, q) <= 1);
    case 'despejo': return outros.filter((q) => temCarta(G, q));
    case 'duelo': return outros;
    default: return null;
  }
}

/** Aplica o equipamento ja pago (ou comprado do monte por Josias). Devolve false se as escolhas nao servem. */
function usarEquip(C: C, p: string, e: string, u: Uso & { como?: Como }, pagar: () => void): boolean {
  const { G } = C;
  const tipo = tipoEq(e);
  const def = EQUIPS[tipo];
  const como = u.como;
  if (OPCOES_EQ[tipo] && !OPCOES_EQ[tipo].includes(como!)) return false;
  if (como === 'cerveja' && ev(G, 'pastor')) return false;
  if (como === 'tiro' && ev(G, 'sermao')) return false;
  const alvos = alvosEq(G, p, tipo, como);
  if (alvos && !alvos.includes(u.alvo!)) return false;
  if ((como === 'surrupio' || como === 'despejo') && !itemValido(G, u.alvo!, u.item)) return false;
  if (def.cor === 'preto') {
    const dono = tipo === 'procurado' ? u.alvo! : p;
    if (temEq(G, dono, tipo)) return false;
    pagar();
    (G.jog[dono].equip ??= []).push(e);
    log(C, tipo === 'procurado' ? `{${p}} põe um Procura-se em {${dono}}.` : `{${p}} compra ${def.nome}.`);
    return true;
  }
  pagar();
  G.equipDescarte.push(e);
  log(C, `{${p}} usa ${def.nome}${alvos ? ` em {${u.alvo}}` : ''}.`);
  if (como) resolver(C, p, '', EFEITO[como], u, false, false);
  else if (tipo === 'trago') curar(G, u.alvo!, 1);
  else if (tipo === 'ferrovia') comprar(C, p, 4);
  else if (tipo === 'corrida') {
    curar(G, p, G.jog[p].max);
    const t = G.pilha.pop()!;
    G.outroTurno = true;
    empilhar(G, { k: 'fimTurno', p, extra: t.extra });
  } else if (tipo === 'rum') {
    const viradas = doMonte(C, 4 + viradasNaSorte(G, p) - 1);
    // com cartas a mais, escolhe as 4 de naipes mais variados
    const n = Math.min(4, new Set(viradas.map((c) => naipe(G, c))).size);
    log(C, `{${p}} vira ${viradas.map(nomeCarta).join(', ')}: ${n} de vida.`);
    for (const c of viradas) descartar(G, c);
    curar(G, p, n);
  }
  return true;
}

/** Jogadas do ouro. `naVez` = turno de `p`, na fase de jogar. */
export function poderOuro(C: C, p: string, x: Poder, naVez: boolean): boolean {
  const { G } = C;
  if (!G.ouro) return false;
  const j = G.jog[p];
  const ouro = G.ouro[p];
  const u = { alvo: x.alvo, item: x.item, como: x.tipo as Como };
  if (x.nome === 'alforje') {
    const t = G.pilha[G.pilha.length - 1];
    const morrendo = t?.k === 'morrendo' && t.p === p;
    if (!temEq(G, p, 'alforje') || ouro < 2 || j.vida >= j.max || j.sombra || !(naVez || morrendo)) return false;
    G.ouro[p] -= 2;
    curar(G, p, 1);
    log(C, `{${p}} usa o Alforje.`);
    if (morrendo) t.espera = undefined;
    return true;
  }
  if (!naVez) return false;
  if (x.nome === 'comprarEq') {
    const e = x.equip!;
    if (!G.mercado.includes(e)) return false;
    const custo = preco(G, p, e);
    if (ouro < custo) return false;
    const i = G.mercado.indexOf(e);
    const ok = usarEquip(C, p, e, u, () => {
      if (custo < EQUIPS[tipoEq(e)].preco) G.usos.luzia = 1;
      G.ouro![p] -= custo;
      G.mercado.splice(i, 1);
    });
    if (ok) repor(C);
    return ok;
  }
  if (x.nome === 'tirarEq') {
    const q = x.alvo!;
    const e = x.equip!;
    if (q === p || !G.jog[q]?.vivo || !G.jog[q].equip?.includes(e)) return false;
    const custo = EQUIPS[tipoEq(e)].preco + 1;
    if (ouro < custo) return false;
    G.ouro[p] -= custo;
    G.jog[q].equip = G.jog[q].equip!.filter((y) => y !== e);
    G.equipDescarte.push(e);
    log(C, `{${p}} paga para tirar ${EQUIPS[tipoEq(e)].nome} de {${q}}.`);
    return true;
  }
  if (x.nome === 'cervejaOuro') {
    const c = x.cartas?.[0];
    if (!c || x.cartas!.length !== 1 || !j.mao.includes(c) || tipoDe(c) !== 'cerveja' || ev(G, 'pastor')) return false;
    tirarDaMao(G, p, c);
    descartar(G, c);
    G.jogadas++;
    ganhar(G, p, 1);
    log(C, `{${p}} troca uma Cerveja por 1 pepita.`);
    cervejaJogada(C);
    return true;
  }
  if (x.nome === 'josias') {
    if (!tem(G, p, 'josias') || ouro < 2) return false;
    if (!G.equipMonte.length) { if (!G.equipDescarte.length) return false; G.equipMonte = C.random.Shuffle(G.equipDescarte); G.equipDescarte = []; }
    const e = G.equipMonte[G.equipMonte.length - 1];
    const tipo = tipoEq(e);
    G.ouro[p] -= 2;
    G.equipMonte.pop();
    log(C, `{${p}} paga 2 e puxa ${EQUIPS[tipo].nome} do monte.`);
    if (EQUIPS[tipo].cor === 'preto' && tipo !== 'procurado' && temEq(G, p, tipo)) { G.equipDescarte.push(e); return true; }
    // equipamento com escolha: fica para resolver em seguida
    empilhar(G, { k: 'josias', p, equip: e });
    return true;
  }
  if (x.nome === 'pepita') {
    // Jaqueline: 2 pepitas por um tiro extra, sem carta
    const q = x.alvo!;
    if (!tem(G, p, 'pepita') || ouro < 2 || q === p || !G.jog[q]?.vivo || distancia(G, p, q) > alcance(G, p) || ev(G, 'sermao')) return false;
    G.ouro[p] -= 2;
    log(C, `{${p}} paga 2 pepitas e atira em {${q}}.`);
    empilhar(G, tiroEm(p, q, 1, 'Pepitas'));
    return true;
  }
  if (x.nome === 'cascavel' || x.nome === 'bateia') {
    const pode = x.nome === 'cascavel' ? tem(G, p, 'cascavel') : temEq(G, p, 'bateia');
    if (!pode || ouro < 1 || (G.usos[x.nome] ?? 0) >= 2) return false;
    G.usos[x.nome] = (G.usos[x.nome] ?? 0) + 1;
    G.ouro[p] -= 1;
    comprar(C, p, 1);
    log(C, `{${p}} paga 1 pepita por 1 carta.`);
    return true;
  }
  return false;
}

/** Resposta do equipamento puxado por Josias. */
export function resolverJosias(C: C, p: string, e: string, r: { op?: string; alvo?: string; item?: Carta | 'mao' }): boolean {
  const { G } = C;
  if (r.op === 'nao') { G.equipDescarte.push(e); G.pilha.pop(); return true; }
  const tarefa = G.pilha.pop()!;
  const ok = usarEquip(C, p, e, { alvo: r.alvo, item: r.item, como: r.op as Como }, () => {});
  if (!ok) G.pilha.push(tarefa);
  return ok;
}

/** Madame Yara compra 1 a cada Cerveja jogada. */
export function cervejaJogada(C: C) {
  for (const q of vivos(C.G)) if (tem(C.G, q, 'yara')) comprar(C, q, 1);
}

/** Premio por eliminar quem estava com Procura-se. */
export function recompensaProcurado(C: C, morto: string, quem: string | null) {
  const { G } = C;
  if (!quem || !temEq(G, morto, 'procurado')) return;
  comprar(C, quem, 2);
  ganhar(G, quem, 1);
  log(C, `{${quem}} leva a recompensa do Procura-se.`);
}

/** Perdeu vida e continua vivo. `ultima` = uma das vidas era a derradeira. */
export function ouroAoFerir(C: C, p: string, n: number, ultima: boolean) {
  const { G } = C;
  if (!G.ouro) return;
  const conta = ultima ? n - 1 : n;
  if (conta > 0 && temEq(G, p, 'botinas')) comprar(C, p, conta);
  if (conta > 0 && temEq(G, p, 'amuleto')) ganhar(G, p, conta);
  if (tem(G, p, 'simao')) ganhar(G, p, n);
}

export { aPartirDe, imune, sorte };
