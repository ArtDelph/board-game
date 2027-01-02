// The Great Train Robbery: estacoes, locomotiva, vagoes, 16 cartas e 8 personagens.
// Fonte: faces oficiais e o manual (docs/bang.md); o efeito da Cactus nao e oficial.
import { defDe, ehAzul, ehVagao, numeroDe, tipoDe, type Carta } from './cartas';
export { ehVagao };
import { lance,
  aPartirDe, comprar, curar, descartar, distancia, alcance, doMonte, empilhar, log, mesaVale, naipe, nomeCarta, sortear, tem, tiroEm,
  tirarDaMao, tirarDaMesa, vivos, type BangState, type C, type Poder, type Resposta, type Tarefa,
} from './motor';

export interface Trem { lado: 'ferro' | 'leland'; estacoes: string[]; pos: number; vagoes: Carta[]; monte: Carta[] }

/** Custo de cada estacao: quantas cartas e quais servem. */
export const ESTACOES: Record<string, { nome: string; custo: string; n: number; serve: (G: BangState, c: Carta) => boolean }> = {
  disparo: { nome: 'Vila do Disparo', custo: 'um Tiro', n: 1, serve: (_G, c) => tipoDe(c) === 'tiro' },
  gatuno: { nome: 'Passo do Gatuno', custo: 'um Surrupio ou Despejo', n: 1, serve: (_G, c) => ['surrupio', 'despejo'].includes(tipoDe(c)) },
  corrego: { nome: 'Córrego Sombrio', custo: 'uma carta de espadas', n: 1, serve: (G, c) => temNaipe(c) && naipe(G, c) === 'S' },
  madeira: { nome: 'Toco Seco', custo: 'uma carta azul', n: 1, serve: (_G, c) => ehAzul(c) },
  esquiva: { nome: 'Alto da Esquiva', custo: 'um Errou!', n: 1, serve: (_G, c) => tipoDe(c) === 'errou' },
  forte: { nome: 'Forte Bravo', custo: 'um 10, J, Q, K ou Ás', n: 1, serve: (_G, c) => temNaipe(c) && numeroDe(c) >= 10 },
  mineiro: { nome: 'Juramento do Mineiro', custo: 'uma carta de ouros', n: 1, serve: (G, c) => temNaipe(c) && naipe(G, c) === 'D' },
  santa: { nome: 'Santa Poeira', custo: 'uma carta de copas', n: 1, serve: (G, c) => temNaipe(c) && naipe(G, c) === 'H' },
  coroa: { nome: 'Poço da Coroa', custo: 'uma Cerveja', n: 1, serve: (_G, c) => tipoDe(c) === 'cerveja' },
  frade: { nome: 'São Frade', custo: 'uma carta de paus', n: 1, serve: (G, c) => temNaipe(c) && naipe(G, c) === 'C' },
  cova: { nome: 'Pedra da Cova', custo: '1 vida (não a última)', n: 0, serve: () => false },
  miudo: { nome: 'Arraial Miúdo', custo: 'um valor de 2 a 9', n: 1, serve: (_G, c) => temNaipe(c) && numeroDe(c) <= 9 },
  dupla: { nome: 'Vila Dupla', custo: 'duas cartas quaisquer', n: 2, serve: () => true },
};
const temNaipe = (c: Carta) => defDe(c).moldura !== 'vagao';

export const VAGOES = ['bagagem', 'freios', 'boiadeiro', 'circo', 'carvao', 'refeitorio', 'expresso', 'assombrado', 'salao', 'prancha', 'malote', 'mirante', 'passageiros', 'cela', 'reservado', 'leito'];
export const cartaVagao = (tipo: string) => `${tipo}.--.g`;
/** Vagoes que se descartam para usar, no proprio turno. */
export const ATIVOS = ['bagagem', 'boiadeiro', 'circo', 'carvao', 'expresso', 'salao', 'malote', 'passageiros'];
export const temVagao = (G: BangState, p: string, tipo: string) => mesaVale(G, p) && G.jog[p].mesa.some((c) => tipoDe(c) === tipo);

/** Vagao Reservado: de mao vazia, nao pode ser alvo de Tiro. */
export const reservado = (G: BangState, q: string) => !G.jog[q].mao.length && temVagao(G, q, 'reservado');

export function novoTrem(C: C, lado: Trem['lado'], monte: Carta[]): Trem {
  const todos = C.random.Shuffle([...monte]);
  return { lado, estacoes: C.random.Shuffle(Object.keys(ESTACOES)).slice(0, C.G.ordem.length), pos: 0, vagoes: todos.slice(0, 3), monte: todos.slice(3) };
}

/** Estacao em frente ao vagao `i` (0 = colado na locomotiva). */
export const estacaoDe = (t: Trem, i: number): string | undefined => t.estacoes[t.pos - 1 - i];

/** Vagao nunca fica na mao nem no baralho: na mao entra em jogo; descartado vai para o fundo da pilha deles. */
export function varrerVagoes(G: BangState) {
  const t = G.trem;
  if (!t) return;
  for (const p of G.ordem) {
    const j = G.jog[p];
    for (let i = j.mao.length - 1; i >= 0; i--) {
      if (j.mao[i] === 'x' || !ehVagao(j.mao[i])) continue;
      const [c] = j.mao.splice(i, 1);
      (j.vivo ? j.mesa : t.monte).push(c);
    }
  }
  for (const pilha of [G.descarte, G.baralho]) {
    for (let i = pilha.length - 1; i >= 0; i--) if (pilha[i] !== 'x' && ehVagao(pilha[i])) t.monte.push(...pilha.splice(i, 1));
  }
  while (t.vagoes.length < 3 && t.monte.length) t.vagoes.push(t.monte.shift()!);
}

/** A locomotiva anda uma estacao; passando da ultima, fim da linha. */
export function andar(C: C, vezesNoFim = 1) {
  const { G } = C;
  const t = G.trem;
  if (!t || t.pos >= t.estacoes.length) return false;
  t.pos++;
  log(C, 'O trem avança.');
  if (t.pos >= t.estacoes.length) empilhar(G, { k: 'capolinea', p: G.vez, vezes: vezesNoFim });
  for (const q of aPartirDe(G, G.vez)) if (q !== G.vez && tem(G, q, 'sombrio') && G.jog[q].mao.length) empilhar(G, { k: 'sombrio', alvo: q });
  return true;
}

/** Vagoes que `p` pode pagar agora (indice no trem). */
export function aVenda(G: BangState, p: string, avanco = 0): number[] {
  const t = G.trem;
  if (!t) return [];
  const pos = Math.min(t.estacoes.length, t.pos + avanco);
  return t.vagoes.map((_c, i) => i).filter((i) => !!t.estacoes[pos - 1 - i]);
}
export const podeComprarVagao = (G: BangState, p: string) => tem(G, p, 'brigao') || !G.usos.vagao;

/** Entrega um vagao: quase todos vao para a frente de quem pegou; dois se jogam em alguem. */
export function entregar(C: C, p: string, c: Carta, alvo?: string): boolean {
  const { G } = C;
  const tipo = tipoDe(c);
  let dono = p;
  if (tipo === 'assombrado' || tipo === 'prancha') {
    dono = alvo ?? p;
    const j = G.jog[dono];
    if (!j || (tipo === 'prancha' && !j.vivo) || (tipo === 'assombrado' && !G.trio && j.papel === 'xerife')) return false;
    if (!j.vivo) { j.vivo = true; j.assombrado = true; j.vida = 0; }
  }
  G.jog[dono].mesa.push(c);
  log(C, `{${dono}} fica com o ${nomeCarta(c)}.`);
  return true;
}
/** `alvo` serve para este vagao? */
export const alvosVagao = (G: BangState, c: Carta) => (tipoDe(c) === 'assombrado' ? G.ordem.filter((q) => G.trio || G.jog[q].papel !== 'xerife') : tipoDe(c) === 'prancha' ? vivos(G) : null);

/** As cartas pagam a estacao? */
function paga(G: BangState, p: string, est: string, cartas: Carta[], vagao: Carta) {
  const j = G.jog[p];
  const e = ESTACOES[est];
  if (est === 'cova') return j.vida > 1 && cartas.length === 0;
  return cartas.length === e.n && new Set(cartas).size === cartas.length && cartas.every((c) => c !== vagao && (j.mao.includes(c) || j.mesa.includes(c)) && e.serve(G, c));
}

interface Compra { item?: Carta; cartas?: Carta[]; alvo?: string; avancar?: boolean }
/** Paga e leva um vagao. `gratis` (Sancho, Caixa d'Agua) ignora a estacao. */
export function comprarVagao(C: C, p: string, x: Compra, gratis = false): boolean {
  const { G } = C;
  const t = G.trem;
  if (!t) return false;
  const i = t.vagoes.indexOf(x.item!);
  if (i < 0 || (x.avancar && (gratis || G.usos.andou || t.pos >= t.estacoes.length))) return false;
  const cartas = Array.isArray(x.cartas) ? x.cartas : [];
  const est = t.estacoes[Math.min(t.estacoes.length, t.pos + (x.avancar ? 1 : 0)) - 1 - i];
  if (!gratis && (!est || !paga(G, p, est, cartas, x.item!))) return false;
  const alvos = alvosVagao(G, x.item!);
  if (alvos && !alvos.includes(x.alvo!)) return false;
  if (!gratis) {
    if (est === 'cova') G.jog[p].vida--;
    for (const c of cartas) { if (!tirarDaMao(G, p, c)) tirarDaMesa(G, p, c); descartar(G, c); }
  }
  t.vagoes.splice(i, 1);
  if (t.monte.length) t.vagoes.push(t.monte.shift()!);
  entregar(C, p, x.item!, x.alvo);
  if (x.avancar) { G.usos.andou = 1; andar(C); }
  return true;
}

/** Devolve um vagao em jogo para a pilha. */
function gastarVagao(C: C, p: string, c: Carta) {
  tirarDaMesa(C.G, p, c);
  descartar(C.G, c);
  log(C, `{${p}} descarta o ${nomeCarta(c)}.`);
}

/** Reembolso: alguem puxou ou descartou uma carta de `dono`. */
export function reembolsar(C: C, dono: string, quem: string, carta?: Carta | null) {
  const { G } = C;
  if (dono !== quem && G.jog[dono].vivo && G.jog[dono].mesa.some((c) => tipoDe(c) === 'reembolso' && c !== carta) && mesaVale(G, dono)) comprar(C, dono, 1);
}

// ---------- poderes ----------

export function poderTrem(C: C, p: string, x: Poder & { avancar?: boolean }): boolean | null {
  const { G } = C;
  if (!G.trem) return null;
  const j = G.jog[p];
  const cs = x.cartas ?? [];
  if (x.nome === 'vagao') {
    if (!podeComprarVagao(G, p)) return false;
    if (!comprarVagao(C, p, x)) return false;
    G.usos.vagao = 1;
    return true;
  }
  if (x.nome === 'condutor') { // Sancho: um vagao de graca
    if (!tem(G, p, 'condutor') || G.usos.condutor || !podeComprarVagao(G, p) || !comprarVagao(C, p, { item: x.item, alvo: x.alvo }, true)) return false;
    G.usos.condutor = 1;
    G.usos.vagao = 1;
    return true;
  }
  if (x.nome === 'foguista') { // Zippy Roy
    if (!tem(G, p, 'foguista') || G.usos.foguista || !andar(C)) return false;
    G.usos.foguista = 1;
    return true;
  }
  if (x.nome === 'leito') {
    const c = cs[0];
    const q = x.alvo!;
    if (!temVagao(G, p, 'leito') || G.usos[`leito:${p}`] || cs.length !== 1 || !j.mesa.includes(c) || !ehAzul(c) && !ehVagao(c) || tipoDe(c) === 'leito') return false;
    if (q === p || !G.jog[q]?.vivo || distancia(G, p, q) > alcance(G, p) || reservado(G, q)) return false;
    G.usos[`leito:${p}`] = 1;
    tirarDaMesa(G, p, c);
    descartar(G, c);
    lance(G, { t: 'carta', de: p, alvo: q, carta: c });
    empilhar(G, { ...tiroEm(p, q, 1, 'Vagão-Leito'), fonte: c });
    return true;
  }
  if (x.nome !== 'usarVagao') return null;
  const c = cs[0];
  if (!c || !j.mesa.includes(c) || !ATIVOS.includes(tipoDe(c)) || !mesaVale(G, p)) return false;
  const q = x.alvo!;
  const outro = q !== p && !!G.jog[q]?.vivo;
  switch (tipoDe(c)) {
    case 'bagagem': {
      const alvo = outro ? G.jog[q] : null;
      const item = x.item as Carta | 'mao' | undefined;
      const valido = !!alvo && (item === 'mao' ? alvo.mao.length > 0 : !!item && alvo.mesa.includes(item));
      if (x.tipo === 'tiro') {
        if (!alvo || distancia(G, p, q) > alcance(G, p) || reservado(G, q)) return false;
        gastarVagao(C, p, c);
        empilhar(G, tiroEm(p, q, 1, 'Bagagem'));
        return true;
      }
      if ((x.tipo !== 'surrupio' && x.tipo !== 'despejo') || !valido || (x.tipo === 'surrupio' && distancia(G, p, q) > 1)) return false;
      gastarVagao(C, p, c);
      empilhar(G, { k: 'tomar', de: p, alvo: q, item, pegar: x.tipo === 'surrupio' });
      return true;
    }
    case 'boiadeiro': {
      const tres = G.descarte.slice(-3);
      if (!x.item || !tres.includes(x.item)) return false;
      G.descarte.splice(G.descarte.lastIndexOf(x.item), 1);
      j.mao.push(x.item);
      gastarVagao(C, p, c);
      return true;
    }
    case 'circo':
      gastarVagao(C, p, c);
      empilhar(G, ...aPartirDe(G, p).filter((o) => o !== p).map((o): Tarefa => ({ k: 'circo', alvo: o, de: p })));
      return true;
    case 'carvao': {
      const alvo = x.item ? G.jog[q] : null;
      if (x.item && (!alvo || !alvo.mesa.includes(x.item) || !ehVagao(x.item) || x.item === c)) return false;
      gastarVagao(C, p, c);
      if (x.item) { gastarVagao(C, q, x.item); reembolsar(C, q, p, x.item); }
      comprar(C, p, 1);
      return true;
    }
    case 'expresso': {
      if (G.semExpresso === p) return false;
      gastarVagao(C, p, c);
      for (const m of j.mao) descartar(G, m);
      j.mao = [];
      const t = G.pilha.pop()!;
      G.outroTurno = true;
      G.semExpresso = p;
      empilhar(G, { k: 'fimTurno', p, extra: t.extra });
      return true;
    }
    case 'salao': {
      if (G.trem.monte.length < 1) return false;
      gastarVagao(C, p, c);
      empilhar(G, { k: 'salao', p, cartas: G.trem.monte.splice(0, 2) });
      return true;
    }
    case 'malote':
      gastarVagao(C, p, c);
      comprar(C, p, 3);
      empilhar(G, { k: 'correio', p });
      return true;
    default: { // passageiros
      const item = x.item as Carta | 'mao' | undefined;
      if (!outro || !item || (item === 'mao' ? !G.jog[q].mao.length : !G.jog[q].mesa.includes(item))) return false;
      gastarVagao(C, p, c);
      empilhar(G, { k: 'tomar', de: p, alvo: q, item, pegar: true });
      return true;
    }
  }
}

// ---------- tarefas ----------

const sair = (C: C) => { C.G.pilha.pop(); };

export const EXEC_TREM: Record<string, (C: C, t: Tarefa) => void> = {
  /** Fim da linha: a pessoa da vez ainda pode pagar um vagao; depois vem o efeito da locomotiva. */
  capolinea(C, t) {
    const { G } = C;
    const trem = G.trem!;
    if (!t.visto && G.jog[t.p].vivo && podeComprarVagao(G, t.p) && aVenda(G, t.p).length) { t.espera = t.p; return; }
    sair(C);
    for (const q of aPartirDe(G, G.vez)) if (tem(G, q, 'maquinista')) comprar(C, q, 2);
    const efeitos: Tarefa[] = [];
    for (let i = 0; i < t.vezes; i++) {
      if (trem.lado === 'ferro') efeitos.push(...aPartirDe(G, G.vez).map((q) => tiroEm(null, q, 1, 'Locomotiva')));
      else efeitos.push({ k: 'emporio' });
    }
    empilhar(G, ...efeitos, { k: 'novotrem' });
  },
  emporio(C) {
    const { G } = C;
    sair(C);
    const ordem = aPartirDe(G, G.vez);
    empilhar(G, { k: 'loja', ordem, cartas: doMonte(C, ordem.length) });
  },
  novotrem(C) {
    const { G } = C;
    const trem = G.trem!;
    sair(C);
    G.trem = novoTrem(C, trem.lado === 'ferro' ? 'leland' : 'ferro', [...trem.monte, ...trem.vagoes]);
    log(C, 'Um novo trem chega à primeira estação.');
  },
  sombrio(C, t) { if (C.G.jog[t.alvo].vivo && C.G.jog[t.alvo].mao.length) t.espera = t.alvo; else sair(C); },
  mapa(C, t) {
    const { G } = C;
    if (!G.jog[t.p].vivo || !temVagao(G, t.p, 'mapa')) return sair(C);
    if (!t.cartas) t.cartas = doMonte(C, 2);
    if (!t.cartas.length) return sair(C);
    t.espera = t.p;
  },
  assalto(C, t) {
    const { G } = C;
    t.itens = t.itens.filter((c: Carta) => G.jog[t.alvo].mesa.includes(c));
    if (!G.jog[t.alvo].vivo || !t.itens.length) return sair(C);
    t.espera = t.alvo;
  },
  circo(C, t) { if (C.G.jog[t.alvo].vivo && C.G.jog[t.alvo].mesa.length) t.espera = t.alvo; else sair(C); },
  salao(C, t) { if (C.G.jog[t.p].vivo) t.espera = t.p; else { C.G.trem!.monte.push(...t.cartas); sair(C); } },
  correio(C, t) { if (C.G.jog[t.p].vivo && C.G.jog[t.p].mao.length && vivos(C.G).length > 1) t.espera = t.p; else sair(C); },
  procurado(C, t) {
    const { G } = C;
    if (!G.jog[t.alvo].vivo) return sair(C);
    if (t.r === undefined) return sortear(G, t.alvo, 'procurados');
    sair(C);
    if (!t.r) empilhar(G, { k: 'dano', p: t.alvo, n: 1, de: t.de });
  },
  refeitorio(C, t) {
    const { G } = C;
    if (!temVagao(G, t.p, 'refeitorio') || G.jog[t.p].vida >= G.jog[t.p].max) return sair(C);
    if (t.r === undefined) return sortear(G, t.p, 'refeitorio');
    sair(C);
    if (t.r) curar(G, t.p, 1);
  },
};

export const RESP_TREM: Record<string, (C: C, t: Tarefa, r: Resposta & { avancar?: boolean }) => boolean> = {
  capolinea(C, t, r) {
    if (r.op !== 'nao') {
      if (!comprarVagao(C, t.p, { item: r.cartas?.[0], cartas: r.pagar, alvo: r.alvo })) return false;
      C.G.usos.vagao = 1;
    }
    t.visto = true;
    t.espera = undefined;
    return true;
  },
  sombrio(C, t, r) {
    const { G } = C;
    if (r.op === 'nao') { sair(C); return true; }
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !G.jog[t.alvo].mao.includes(c)) return false;
    sair(C);
    tirarDaMao(G, t.alvo, c);
    descartar(G, c);
    comprar(C, t.alvo, 1);
    return true;
  },
  mapa(C, t, r) {
    const { G } = C;
    const c = r.cartas?.[0];
    if (r.op !== 'nao' && (!c || r.cartas!.length !== 1 || !t.cartas.includes(c))) return false;
    sair(C);
    // o que sobra volta para o topo na mesma ordem
    if (r.op !== 'nao') descartar(G, c!);
    G.baralho.push(...(t.cartas as Carta[]).filter((x) => r.op === 'nao' || x !== c).reverse());
    return true;
  },
  assalto(C, t, r) {
    const { G } = C;
    if (r.op !== 'largar' && r.op !== 'tiro') return false;
    const c = t.itens.shift() as Carta;
    t.espera = undefined;
    if (r.op === 'largar') {
      tirarDaMesa(G, t.alvo, c);
      descartar(G, c);
      log(C, `{${t.alvo}} entrega ${nomeCarta(c)}.`);
    } else empilhar(G, tiroEm(t.de, t.alvo, 1, 'Assalto ao Trem'));
    return true;
  },
  circo(C, t, r) {
    const { G } = C;
    const c = r.cartas?.[0];
    if (!c || r.cartas!.length !== 1 || !G.jog[t.alvo].mesa.includes(c)) return false;
    sair(C);
    tirarDaMesa(G, t.alvo, c);
    descartar(G, c);
    log(C, `{${t.alvo}} descarta ${nomeCarta(c)}.`);
    reembolsar(C, t.alvo, t.de, c);
    return true;
  },
  salao(C, t, r) {
    const { G } = C;
    const cartas = t.cartas as Carta[];
    const meu = r.cartas?.[0];
    if (!meu || !cartas.includes(meu)) return false;
    const resto = cartas.find((c) => c !== meu);
    const alvosMeu = alvosVagao(G, meu);
    // vagao que se joga em alguem usa `alvo`; o outro vai para `alvo2`
    if (alvosMeu && !alvosMeu.includes(r.alvo!)) return false;
    const q = (r as { alvo2?: string }).alvo2!;
    if (resto && (q === t.p || !G.jog[q] || !(alvosVagao(G, resto) ?? vivos(G)).includes(q))) return false;
    sair(C);
    entregar(C, t.p, meu, r.alvo);
    if (resto) entregar(C, q, resto, q);
    return true;
  },
  correio(C, t, r) {
    const { G } = C;
    const c = r.cartas?.[0];
    const q = r.alvo!;
    if (!c || r.cartas!.length !== 1 || !G.jog[t.p].mao.includes(c) || q === t.p || !G.jog[q]?.vivo) return false;
    sair(C);
    tirarDaMao(G, t.p, c);
    G.jog[q].mao.push(c);
    return true;
  },
};

// ---------- cartas da expansao ----------

/** O alvo aceita trocar `meu` por `dele`? (Desvio) */
export function podeDesviar(G: BangState, p: string, q: string, meu: Carta, dele: Carta) {
  const j = G.jog[p], a = G.jog[q];
  if (q === p || !a?.vivo || !j.mesa.includes(meu) || !a.mesa.includes(dele)) return false;
  if (!G.trio && j.papel === 'xerife' && [meu, dele].some((c) => ['cadeia', 'assombrado'].includes(tipoDe(c)))) return false;
  if (!G.trio && a.papel === 'xerife' && tipoDe(meu) === 'cadeia') return false;
  const repete = (mesa: Carta[], entra: Carta, sai: Carta) => !defDe(entra).arma && mesa.some((c) => c !== sai && tipoDe(c) === tipoDe(entra));
  return !repete(j.mesa, dele, meu) && !repete(a.mesa, meu, dele);
}
export function desviar(C: C, p: string, q: string, meu: Carta, dele: Carta) {
  const { G } = C;
  tirarDaMesa(G, p, meu);
  tirarDaMesa(G, q, dele);
  for (const [dono, c] of [[p, dele], [q, meu]] as const) {
    if (defDe(c).arma) for (const velha of G.jog[dono].mesa.filter((x) => defDe(x).arma)) { tirarDaMesa(G, dono, velha); descartar(G, velha); }
    G.jog[dono].mesa.push(c);
  }
  log(C, `{${p}} troca ${nomeCarta(meu)} por ${nomeCarta(dele)} de {${q}}.`);
  reembolsar(C, q, p, dele);
}
