import type { Marco } from './marcos';
// Estado do jogo e operações comuns (governo, pontuação, cartas, colocar e remover peças).
import { CARTAS, type Carta, type Item, type Naipe } from './cartas';
import {
  GUERREIROS, IDS, MAPAS, type Faccao, type MapaId, type NaipeClareira,
} from './tabuleiro';

export type Predio = 'serraria' | 'oficina' | 'recrutador' | 'poleiro' | 'base';
export type Ficha = 'fortaleza' | 'madeira' | 'simpatia' | 'trama';
export type TipoTrama = 'bomba' | 'laco' | 'extorsao' | 'incursao';
export const TIPOS_DE_TRAMA: TipoTrama[] = ['bomba', 'laco', 'extorsao', 'incursao'];
export type Peca = Predio | Ficha;
export const DONO: Record<Peca, Faccao> = {
  serraria: 'marquesa', oficina: 'marquesa', recrutador: 'marquesa', fortaleza: 'marquesa', madeira: 'marquesa',
  poleiro: 'aguias', base: 'alianca', simpatia: 'alianca', trama: 'corvos',
};
const PREDIOS: Peca[] = ['serraria', 'oficina', 'recrutador', 'poleiro', 'base'];

export interface Clareira {
  naipe: NaipeClareira;
  vagas: number; // inclui a da ruína
  guerreiros: Partial<Record<Faccao, number>>;
  predios: Predio[];
  fortaleza: boolean;
  madeira: number;
  simpatia: boolean;
  ruina: boolean;
  trama?: { tipo: TipoTrama | '?'; aberta: boolean } | null; // '?' = escondida na visão
}

export interface Jogador {
  faccao: Faccao;
  mao: number[]; // número da carta (1..54); 0 = escondida
  area: number[]; // melhorias fabricadas
  dominio: number | null;
  coalizao: string | null; // Malandro: jogador com quem fez coalizão
  pontos: number;
  itens: Item[]; // Itens Fabricados (o Malandro usa a mochila)
  espiada: { alvo: string; cartas: number[] } | null;
}

export type Coluna = 'recrutar' | 'mover' | 'batalhar' | 'construir';
export const COLUNAS: Coluna[] = ['recrutar', 'mover', 'batalhar', 'construir'];
export type Lider = 'comandante' | 'despota' | 'construtor' | 'carismatico';

export interface ItemMochila { tipo: Item; virado: boolean; danificado: boolean; coagido?: boolean } // coagido: a carta do Carcereiro fazendo de item
export type Local = { clareira: number } | { floresta: number };

export interface Batalha {
  clareira: number;
  atacante: Faccao;
  defensor: Faccao;
  aliado: Faccao | null;
  passo: 'emboscada' | 'rolar' | 'efeitoAtaque' | 'efeitoDefesa' | 'contar' | 'baixasDefesa' | 'baixasAtaque' | 'fim';
  dadoAtaque: number;
  dadoDefesa: number;
  extraAtaque: number;
  extraDefesa: number;
  ignoraAtaque: boolean; // atacante ignora os acertos de dado recebidos
  ignoraDefesa: boolean;
  acertosNoDefensor: number;
  acertosNoAtacante: number;
  arbitro?: number; // espadas do Árbitro somadas ao limite do defensor
  instigada?: boolean; // Vagante: o que cair de construção/ficha conta para ele
}

export type Decisao = { quem: string } & (
  | { tipo: 'prepMarco'; marco: Marco }
  | { tipo: 'prepMarquesa' }
  | { tipo: 'prepAguias' }
  | { tipo: 'prepCorvos' }
  | { tipo: 'prepMalandro' }
  | { tipo: 'emboscada' }
  | { tipo: 'arbitro' }
  | { tipo: 'contraEmboscada'; carta: number }
  | { tipo: 'efeitoBatalha'; lado: 'ataque' | 'defesa' }
  | { tipo: 'baixas'; n: number; por: Faccao }
  | { tipo: 'danos'; n: number; comAliados: number }
  | { tipo: 'hospital'; clareira: number; n: number }
  | { tipo: 'indignacao'; clareira: number }
  | { tipo: 'incursao'; clareira: number }
  | { tipo: 'apoiadores'; n: number }
  | { tipo: 'descartar'; n: number }
  | { tipo: 'itensDemais'; n: number }
  | { tipo: 'novoLider' }
);

export type Fase = 'preparo' | 'alvorada' | 'dia' | 'noite';

export interface Turno {
  agiu: boolean; // já fez algo nesta fase (efeitos "no início de" só antes)
  acoes: number;
  marcha: number;
  recrutou: boolean;
  usadas: number[]; // clareiras com peça de fabricação já ativada
  efeitos: string[]; // melhorias já usadas neste turno
  lutou: boolean; // já fez uma ação principal no Dia (trava a fabricação)
  decretadas: number; // Águias: cartas postas no decreto
  decretoPassaro: boolean;
  coluna: number;
  pendentes: number[]; // cartas do decreto ainda por resolver na coluna atual
  espalhou: boolean;
  operacoes: number;
  deslizou: boolean;
  improvisou: boolean; // Aventureiro
  tramas: number; // Corvos: tramas postas no turno
  exerceu: boolean; // Corvos: trocou a compra por uma ação
  balsa: boolean; // já usou a balsa neste turno
  desobstruiu: boolean;
  trapaceou: boolean; // Trapaceiro
  negociou: boolean; // Mercado Negro
  coagiu: boolean; // Carcereiro
  renovou: boolean;
  ajudas: Partial<Record<Faccao, number>>;
  encerrando: boolean;
}

export const turnoNovo = (): Turno => ({
  agiu: false, acoes: 3, marcha: 0, recrutou: false, usadas: [], efeitos: [], lutou: false, decretadas: 0,
  decretoPassaro: false, coluna: -1, pendentes: [], espalhou: false, operacoes: 0, deslizou: false, renovou: false,
  improvisou: false, tramas: 0, exerceu: false, balsa: false, desobstruiu: false, trapaceou: false, coagiu: false, negociou: false,
  ajudas: {}, encerrando: false,
});

export interface Estado {
  mapa: MapaId;
  abertos: [number, number][]; // montanha: caminhos fechados já liberados
  marcos: Partial<Record<Marco, number>>; // clareira de cada marco no mapa
  mercado: number[]; // cartas viradas do Mercado Negro
  forja: Item[]; // itens guardados na Forja Lendária
  ordem: string[];
  jogadores: Record<string, Jogador>;
  clareiras: Record<number, Clareira>;
  baralho: number[];
  nBaralho: number;
  descarte: number[];
  disponiveis: number[]; // cartas de domínio que podem ser pegas
  suprimento: Partial<Record<Item, number>>;
  vez: string;
  primeiro: string;
  fase: Fase;
  turno: Turno;
  pendente: Decisao[];
  batalha: Batalha | null;
  lider: Lider | null;
  lideresUsados: Lider[];
  decreto: Record<Coluna, number[]>; // -1 e -2 = vizires (pássaro)
  apoiadores: number[];
  nApoiadores: number;
  oficiais: number;
  personagem: string | null;
  mochila: ItemMochila[];
  local: Local | null;
  relacoes: Partial<Record<Faccao, number | 'hostil'>>;
  missoes: number[]; // abertas
  baralhoMissoes: number[];
  missoesFeitas: number[];
  ruinas: Record<number, Item[]>;
  queimada: number | null; // Patife: clareira com a Terra Arrasada
  vencedor: string | null;
  log: string[];
}

export interface Rnd { Shuffle: <T>(a: T[]) => T[]; Die: (n: number) => number }
export interface J { G: Estado; rnd: Rnd }

export const CARTA: Carta[] = [];
for (const c of CARTAS) for (const n of c.imagens) CARTA[n] = c;

export const mapaDe = (G: Estado) => MAPAS[G.mapa];
export const naipeDe = (G: Estado, i: number): NaipeClareira => G.clareiras[i].naipe;
/** Clareiras ligadas por caminho (os fechados da montanha só contam depois de liberados). */
export const vizinhas = (G: Estado, i: number) =>
  [...mapaDe(G).caminhos, ...G.abertos].flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []));
export const fechados = (G: Estado) => mapaDe(G).fechados.filter(([a, b]) => !G.abertos.some(([x, y]) => x === a && y === b));
/** Balsa: no lago, qualquer outra costeira; nos rios, a clareira de rio ao lado. Só no próprio turno. */
export function pelaBalsa(G: Estado, f: Faccao, de: number) {
  if (G.marcos.balsa !== de || G.turno.balsa || pidDe(G, f) !== G.vez) return [];
  const { costeiras, rios } = mapaDe(G);
  return costeiras.length ? costeiras.filter((i) => i !== de) : rios.flatMap(([a, b]) => (a === de ? [b] : b === de ? [a] : []));
}
/** Onde um movimento pode chegar: por caminho ou de balsa. */
export const alcancaveis = (G: Estado, f: Faccao, i: number) => [...vizinhas(G, i), ...pelaBalsa(G, f, i)];
/** A balsa acompanha quem a usou, e o dono das peças compra uma carta. */
export function usarBalsa(j: J, f: Faccao, para: number) {
  j.G.marcos.balsa = para;
  j.G.turno.balsa = true;
  comprar(j, pidDe(j.G, f)!, 1);
}
const arestas = (f: number[]) => f.map((a, i) => [a, f[(i + 1) % f.length]].sort((x, y) => x - y).join('-'));
/** Florestas separadas por um só caminho (ou rio). No lago, as da margem também se ligam pela clareira costeira. */
export function florestasVizinhas(G: Estado, i: number) {
  const { florestas, costeiras, rios } = mapaDe(G);
  const margem = (k: number) => costeiras.length > 0 && arestas(florestas[k]).some((e) => rios.some((r) => [...r].sort((x, y) => x - y).join('-') === e));
  return florestas.flatMap((f, k) => (k !== i && (
    arestas(f).some((e) => arestas(florestas[i]).includes(e)) ||
    (margem(i) && margem(k) && f.some((c) => costeiras.includes(c) && florestas[i].includes(c)))
  ) ? [k] : []));
}
/** Pássaro é curinga; o contrário não vale. */
export const serve = (carta: number, naipe: Naipe) => carta < 0 || CARTA[carta].naipe === naipe || CARTA[carta].naipe === 'passaro';

export const registrar = (G: Estado, texto: string) => {
  G.log.push(texto);
  if (G.log.length > 80) G.log.shift();
};

export const pidDe = (G: Estado, f: Faccao) => G.ordem.find((p) => G.jogadores[p].faccao === f) ?? null;
export const jog = (G: Estado, f: Faccao) => G.jogadores[pidDe(G, f)!];

export const contar = (G: Estado, p: Peca) =>
  IDS.reduce((s, i) => {
    const c = G.clareiras[i];
    if (p === 'madeira') return s + c.madeira;
    if (p === 'simpatia') return s + (c.simpatia ? 1 : 0);
    if (p === 'fortaleza') return s + (c.fortaleza ? 1 : 0);
    if (p === 'trama') return s + (c.trama ? 1 : 0);
    return s + c.predios.filter((x) => x === p).length;
  }, 0);

export const reserva = (G: Estado, f: Faccao) =>
  GUERREIROS[f] - IDS.reduce((s, i) => s + (G.clareiras[i].guerreiros[f] ?? 0), 0) - (f === 'alianca' ? G.oficiais : 0);

export const forca = (G: Estado, i: number, f: Faccao) =>
  (G.clareiras[i].guerreiros[f] ?? 0) + G.clareiras[i].predios.filter((p) => DONO[p] === f).length;

export function governa(G: Estado, i: number): Faccao | null {
  const lista = G.ordem.map((p) => G.jogadores[p].faccao).map((f) => [f, forca(G, i, f)] as const);
  const max = Math.max(...lista.map((x) => x[1]));
  if (max === 0) return null;
  const top = lista.filter((x) => x[1] === max).map((x) => x[0]);
  if (top.length === 1) return top[0];
  return top.includes('aguias') ? 'aguias' : null; // Senhores da Floresta
}

export const vagaLivre = (G: Estado, i: number) =>
  G.queimada !== i && G.clareiras[i].vagas - G.clareiras[i].predios.length - (G.clareiras[i].ruina ? 1 : 0) > 0;
/** Só a Marquesa coloca peças na clareira da fortaleza. */
export const podeColocar = (G: Estado, i: number, f: Faccao) =>
  G.queimada !== i && !enlacada(G, i, f) && (f === 'marquesa' || !G.clareiras[i].fortaleza);
/** Laço aberto: inimigos dos Corvos não colocam nem tiram peças da clareira. */
export const enlacada = (G: Estado, i: number, f: Faccao) =>
  f !== 'corvos' && !!G.clareiras[i].trama?.aberta && G.clareiras[i].trama!.tipo === 'laco';

export const fichasDe = (G: Estado, i: number, f: Faccao): Ficha[] => {
  const c = G.clareiras[i];
  if (f === 'marquesa') return [...(c.fortaleza ? ['fortaleza' as const] : []), ...Array<Ficha>(c.madeira).fill('madeira')];
  if (f === 'alianca') return c.simpatia ? ['simpatia'] : [];
  if (f === 'corvos') return c.trama ? ['trama'] : [];
  return [];
};
export const construcoesETokens = (G: Estado, i: number, f: Faccao): Peca[] =>
  [...G.clareiras[i].predios.filter((p) => DONO[p] === f), ...fichasDe(G, i, f)];
export const malandroEm = (G: Estado, i: number) => !!G.local && 'clareira' in G.local && G.local.clareira === i;
export const temPecas = (G: Estado, i: number, f: Faccao) =>
  f === 'malandro' ? malandroEm(G, i) : (G.clareiras[i].guerreiros[f] ?? 0) > 0 || construcoesETokens(G, i, f).length > 0;

export function pontuar(G: Estado, pid: string, n: number) {
  const p = G.jogadores[pid];
  if (p.dominio !== null || p.coalizao !== null || G.vencedor) return;
  p.pontos = Math.max(0, p.pontos + n);
  if (p.pontos >= 30) G.vencedor = pid;
}

export function comprar({ G, rnd }: J, pid: string | null, n: number): number[] {
  const novas: number[] = [];
  for (let k = 0; k < n; k++) {
    if (!G.baralho.length) {
      G.baralho = rnd.Shuffle(G.descarte);
      G.descarte = [];
    }
    const c = G.baralho.pop();
    if (c === undefined) break;
    novas.push(c);
  }
  if (pid !== null) G.jogadores[pid].mao.push(...novas);
  return novas;
}

export function descartar(G: Estado, carta: number) {
  if (carta < 0) return;
  (CARTA[carta].tipo === 'dominio' ? G.disponiveis : G.descarte).push(carta);
}

export const tirarDaMao = (G: Estado, pid: string, carta: number) => {
  const mao = G.jogadores[pid].mao;
  const i = mao.indexOf(carta);
  if (i < 0) return false;
  mao.splice(i, 1);
  return true;
};

/** Gasta uma carta da mão do naipe pedido (ou pássaro). */
export function gastar(G: Estado, pid: string, carta: number, naipe: Naipe) {
  if (!G.jogadores[pid].mao.includes(carta) || !serve(carta, naipe)) return false;
  tirarDaMao(G, pid, carta);
  descartar(G, carta);
  return true;
}

export function ganharApoiador(G: Estado, carta: number) {
  if (contar(G, 'base') === 0 && G.apoiadores.length >= 5) descartar(G, carta);
  else G.apoiadores.push(carta);
}

const temParaIndignacao = (G: Estado, pid: string, i: number) => G.jogadores[pid].mao.some((c) => serve(c, naipeDe(G, i)));

/** Sem carta: mostra a mão e a Aliança compra um apoiador. */
function semCarta(j: J, pid: string) {
  const { G } = j;
  registrar(G, `${G.jogadores[pid].faccao} não tem carta para a Indignação e mostrou a mão`);
  G.jogadores[pidDe(G, 'alianca')!].espiada = { alvo: pid, cartas: [...G.jogadores[pid].mao] };
  const [c] = comprar(j, null, 1);
  if (c !== undefined) ganharApoiador(G, c);
}

/** Indignação: quem mexe com a simpatia paga uma carta aos apoiadores. */
export function indignar(j: J, f: Faccao, i: number) {
  const { G } = j;
  if (f === 'alianca' || !pidDe(G, 'alianca')) return;
  const pid = pidDe(G, f)!;
  if (temParaIndignacao(G, pid, i)) G.pendente.push({ tipo: 'indignacao', quem: pid, clareira: i });
  else semCarta(j, pid);
}

/** A carta pode ter sido gasta antes de a Indignação chegar à vez dela. */
export function conferirIndignacao(j: J) {
  for (let d = j.G.pendente[0]; d?.tipo === 'indignacao' && !temParaIndignacao(j.G, d.quem, d.clareira); d = j.G.pendente[0]) {
    j.G.pendente.shift();
    semCarta(j, d.quem);
  }
}

function hostilizar(G: Estado, alvo: Faccao) {
  if (alvo === 'malandro' || G.relacoes[alvo] === 'hostil') return false;
  G.relacoes[alvo] = 'hostil';
  return true;
}

export interface Remocao { por: Faccao; batalha?: boolean; exposicao?: boolean; semHostilidade?: boolean }

export function removerGuerreiros(j: J, i: number, f: Faccao, n: number, { por, batalha, semHostilidade }: Remocao) {
  const { G } = j;
  const k = Math.min(n, G.clareiras[i].guerreiros[f] ?? 0);
  if (!k) return 0;
  G.clareiras[i].guerreiros[f]! -= k;
  if (por === 'malandro' && !semHostilidade) {
    const virouHostil = hostilizar(G, f);
    // Infâmia: não conta o guerreiro que criou a hostilidade.
    if (batalha && G.vez === pidDe(G, 'malandro')) pontuar(G, G.vez, virouHostil ? k - 1 : k);
  }
  if (f === 'marquesa') {
    const pid = pidDe(G, 'marquesa')!;
    const temFortaleza = IDS.some((x) => G.clareiras[x].fortaleza);
    if (temFortaleza && IDS.some((x) => G.clareiras[x].fortaleza && podeColocar(G, x, 'marquesa')) && G.jogadores[pid].mao.some((c) => serve(c, naipeDe(G, i)))) {
      G.pendente.push({ tipo: 'hospital', quem: pid, clareira: i, n: k });
    }
  }
  return k;
}

export function removerPeca(j: J, i: number, p: Peca, { por, batalha, exposicao }: Remocao) {
  const { G } = j;
  const c = G.clareiras[i];
  if (p === 'madeira') {
    if (!c.madeira) return;
    c.madeira--;
  } else if (p === 'simpatia') {
    if (!c.simpatia) return;
    c.simpatia = false;
  } else if (p === 'fortaleza') {
    if (!c.fortaleza) return;
    c.fortaleza = false;
  } else if (p === 'trama') {
    if (!c.trama) return;
    const incursao = c.trama.tipo === 'incursao';
    c.trama = null;
    // Incursão: ao sair (menos por Exposição), um corvo em cada vizinha. Fica na fila para valer depois que
    // todas as peças do mesmo efeito saírem (Lei 1.5.4).
    if (incursao && !exposicao) G.pendente.push({ tipo: 'incursao', quem: G.vez, clareira: i });
  } else {
    const k = c.predios.indexOf(p);
    if (k < 0) return;
    // Copa Anciã: com a clareira cheia, a construção que sai é a da vaga extra.
    if (G.marcos.copa === i && DONO[p] !== por && c.predios.length + +c.ruina >= c.vagas) pontuar(G, pidDe(G, por)!, 1);
    c.predios.splice(k, 1);
  }
  const dono = DONO[p];
  const autor = pidDe(G, por)!;
  if (dono !== por) {
    let pv = 1;
    if (batalha && por === 'malandro' && G.relacoes[dono] === 'hostil' && G.vez === autor) pv++;
    pontuar(G, autor, pv);
  }
  if (p === 'base') perderBase(G, i);
  if (p === 'simpatia') indignar(j, por, i);
}

function perderBase(G: Estado, i: number) {
  const naipe = naipeDe(G, i);
  const ficam: number[] = [];
  for (const c of G.apoiadores) {
    if (serve(c, naipe)) descartar(G, c);
    else ficam.push(c);
  }
  G.apoiadores = ficam;
  G.oficiais -= Math.ceil(G.oficiais / 2);
  if (contar(G, 'base') === 0 && G.apoiadores.length > 5) {
    G.pendente.push({ tipo: 'apoiadores', quem: pidDe(G, 'alianca')!, n: G.apoiadores.length - 5 });
  }
}

/** Remove todas as peças inimigas de uma clareira (revolta e favores). */
export function limparClareira(j: J, i: number, por: Faccao) {
  const { G } = j;
  for (const f of G.ordem.map((p) => G.jogadores[p].faccao)) {
    if (f === por) continue;
    if (f === 'malandro') {
      // Andarilho solitário: não sai do mapa, danifica três itens.
      if (malandroEm(G, i)) G.pendente.push({ tipo: 'danos', quem: pidDe(G, f)!, n: 3, comAliados: 0 });
      continue;
    }
    removerGuerreiros(j, i, f, G.clareiras[i].guerreiros[f] ?? 0, { por });
    for (const peca of construcoesETokens(G, i, f)) removerPeca(j, i, peca, { por });
  }
}

export const ehPredio = (p: Peca) => PREDIOS.includes(p);

export function podeMover(G: Estado, f: Faccao, de: number, para: number, n: number) {
  return (
    Number.isInteger(n) && n > 0 && G.queimada !== para && !!G.clareiras[de] && !enlacada(G, de, f) && !!G.clareiras[para] && alcancaveis(G, f, de).includes(para) &&
    (G.clareiras[de].guerreiros[f] ?? 0) >= n && (f === 'corvos' || governa(G, de) === f || governa(G, para) === f)
  );
}
export function moverGuerreiros(j: J, f: Faccao, de: number, para: number, n: number) {
  const { G } = j;
  if (!podeMover(G, f, de, para, n)) return false;
  if (!vizinhas(G, de).includes(para)) usarBalsa(j, f, para);
  G.clareiras[de].guerreiros[f]! -= n;
  G.clareiras[para].guerreiros[f] = (G.clareiras[para].guerreiros[f] ?? 0) + n;
  registrar(G, `${f} moveu ${n} de ${de} para ${para}`);
  if (G.clareiras[para].simpatia) indignar(j, f, para);
  return true;
}

export function colocarGuerreiros(G: Estado, i: number, f: Faccao, n: number) {
  const k = podeColocar(G, i, f) ? Math.min(n, reserva(G, f)) : 0;
  if (k > 0) G.clareiras[i].guerreiros[f] = (G.clareiras[i].guerreiros[f] ?? 0) + k;
  return Math.max(0, k);
}
